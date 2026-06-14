from pathlib import Path

from fastapi import APIRouter, Depends, Form, Request
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import require_auth
from app.config import settings
from app.db import get_db
from app.models.cycle import CycleLineItem, OrderCycle
from app.models.item import Item, ItemAlias
from app.services import cadence, cycles

router = APIRouter()

TEMPLATES_DIR = Path(__file__).resolve().parent.parent / "templates"
templates = Jinja2Templates(directory=str(TEMPLATES_DIR))


# --- Auth -------------------------------------------------------------

@router.get("/login", response_class=HTMLResponse)
def login_form(request: Request):
    return templates.TemplateResponse(request, "login.html", {"error": None})


@router.post("/login")
def login_submit(request: Request, passphrase: str = Form(...)):
    if passphrase == settings.dashboard_passphrase:
        request.session["authenticated"] = True
        return RedirectResponse("/", status_code=303)
    return templates.TemplateResponse(
        request,
        "login.html",
        {"error": "Incorrect passphrase"},
        status_code=401,
    )


@router.get("/logout")
def logout(request: Request):
    request.session.clear()
    return RedirectResponse("/login", status_code=303)


# --- Draft shopping list -----------------------------------------------

@router.get("/", response_class=HTMLResponse)
def draft_list(request: Request, db: Session = Depends(get_db), _: bool = Depends(require_auth)):
    cycle = cycles.get_or_create_draft_cycle(db)
    cadence.refresh_predicted_items(db, cycle)
    db.refresh(cycle)

    line_items = sorted(
        cycle.line_items,
        key=lambda li: (li.item.category or "", li.item.canonical_name),
    )
    total = sum(
        (li.suggested_price or 0) * li.suggested_quantity for li in line_items if li.confirmed
    )

    items_for_select = db.scalars(
        select(Item).where(Item.is_active.is_(True)).order_by(Item.canonical_name)
    ).all()

    return templates.TemplateResponse(
        request,
        "draft_list.html",
        {
            "cycle": cycle,
            "line_items": line_items,
            "items_for_select": items_for_select,
            "total": total,
        },
    )


@router.post("/cycles/{cycle_id}/items")
def add_item_to_cycle(
    cycle_id: int,
    item_id: int = Form(...),
    quantity: float = Form(...),
    db: Session = Depends(get_db),
    _: bool = Depends(require_auth),
):
    cycle = db.get(OrderCycle, cycle_id)
    item = db.get(Item, item_id)
    cycles.add_or_update_line_item(db, cycle, item, source="requested", quantity=quantity)
    db.commit()
    return RedirectResponse("/", status_code=303)


@router.post("/cycles/{cycle_id}/line-items/{line_item_id}/update")
def update_line_item(
    cycle_id: int,
    line_item_id: int,
    quantity: float = Form(...),
    price: str = Form(""),
    db: Session = Depends(get_db),
    _: bool = Depends(require_auth),
):
    line_item = db.get(CycleLineItem, line_item_id)
    line_item.suggested_quantity = quantity
    line_item.suggested_price = float(price) if price else None
    db.commit()
    return RedirectResponse("/", status_code=303)


@router.post("/cycles/{cycle_id}/line-items/{line_item_id}/toggle")
def toggle_line_item(
    cycle_id: int,
    line_item_id: int,
    db: Session = Depends(get_db),
    _: bool = Depends(require_auth),
):
    line_item = db.get(CycleLineItem, line_item_id)
    line_item.confirmed = not line_item.confirmed
    db.commit()
    return RedirectResponse("/", status_code=303)


@router.post("/cycles/{cycle_id}/line-items/{line_item_id}/delete")
def delete_line_item(
    cycle_id: int,
    line_item_id: int,
    db: Session = Depends(get_db),
    _: bool = Depends(require_auth),
):
    line_item = db.get(CycleLineItem, line_item_id)
    db.delete(line_item)
    db.commit()
    return RedirectResponse("/", status_code=303)


@router.post("/cycles/{cycle_id}/mark-ordered")
def mark_ordered_route(
    cycle_id: int,
    db: Session = Depends(get_db),
    _: bool = Depends(require_auth),
):
    cycle = db.get(OrderCycle, cycle_id)
    cycles.mark_ordered(db, cycle)
    cadence.record_cycle_ordered(db, cycle)
    cycles.archive_cycle(db, cycle)
    cycles.get_or_create_draft_cycle(db)
    return RedirectResponse("/", status_code=303)


# --- Item catalog --------------------------------------------------------

@router.get("/catalog", response_class=HTMLResponse)
def catalog_view(request: Request, db: Session = Depends(get_db), _: bool = Depends(require_auth)):
    items = db.scalars(
        select(Item).order_by(Item.needs_review.desc(), Item.canonical_name)
    ).all()
    return templates.TemplateResponse(request, "catalog.html", {"items": items})


@router.post("/catalog/new")
def create_item(
    canonical_name: str = Form(...),
    category: str = Form(""),
    unit: str = Form("pc"),
    default_quantity: float = Form(1.0),
    aliases: str = Form(""),
    db: Session = Depends(get_db),
    _: bool = Depends(require_auth),
):
    item = Item(
        canonical_name=canonical_name,
        category=category or None,
        unit=unit or "pc",
        default_quantity=default_quantity,
    )
    db.add(item)
    db.flush()

    for alias in {a.strip().lower() for a in aliases.split(",") if a.strip()}:
        db.add(ItemAlias(item_id=item.id, alias=alias))

    db.commit()
    return RedirectResponse("/catalog", status_code=303)


@router.post("/catalog/{item_id}")
def update_item(
    item_id: int,
    canonical_name: str = Form(...),
    category: str = Form(""),
    unit: str = Form("pc"),
    default_quantity: float = Form(1.0),
    cadence_days: str = Form(""),
    is_active: str | None = Form(None),
    needs_review: str | None = Form(None),
    db: Session = Depends(get_db),
    _: bool = Depends(require_auth),
):
    item = db.get(Item, item_id)
    item.canonical_name = canonical_name
    item.category = category or None
    item.unit = unit or "pc"
    item.default_quantity = default_quantity
    item.cadence_days = float(cadence_days) if cadence_days else None
    item.is_active = is_active is not None
    item.needs_review = needs_review is not None
    db.commit()
    return RedirectResponse("/catalog", status_code=303)


# --- History --------------------------------------------------------------

@router.get("/history", response_class=HTMLResponse)
def history_view(request: Request, db: Session = Depends(get_db), _: bool = Depends(require_auth)):
    past_cycles = db.scalars(
        select(OrderCycle)
        .where(OrderCycle.status != "draft")
        .order_by(OrderCycle.ordered_at.desc())
    ).all()
    return templates.TemplateResponse(request, "history.html", {"cycles": past_cycles})
