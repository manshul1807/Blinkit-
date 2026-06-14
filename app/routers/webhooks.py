import json

from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_db
from app.models.cycle import OrderCycle
from app.models.message import IncomingMessage
from app.services import cadence, cycles, parser, whatsapp_client

router = APIRouter()


def _build_summary(cycle: OrderCycle) -> str:
    if not cycle.line_items:
        return "Your list is currently empty."

    lines = ["Here's the current list:"]
    for line_item in sorted(cycle.line_items, key=lambda li: li.item.canonical_name):
        qty = line_item.suggested_quantity
        qty_str = str(int(qty)) if qty == int(qty) else str(qty)
        tag = " (due again)" if line_item.source == "predicted" else ""
        price = f" ~Rs {line_item.suggested_price:.0f}" if line_item.suggested_price else ""
        lines.append(f"- {line_item.item.canonical_name}: {qty_str} {line_item.item.unit}{price}{tag}")

    return "\n".join(lines)


@router.post("/webhooks/whatsapp")
async def whatsapp_webhook(request: Request, db: Session = Depends(get_db)):
    form = await request.form()
    from_raw = str(form.get("From", ""))
    body = str(form.get("Body", ""))
    profile_name = form.get("ProfileName")

    from_number = from_raw.removeprefix("whatsapp:")
    sender_label = settings.sender_label_map().get(from_number) or (
        str(profile_name) if profile_name else from_number
    )

    cycle = cycles.get_or_create_draft_cycle(db)
    parsed = parser.parse_message(db, body)
    db.flush()

    matched_summary = []
    for match in parsed.matches:
        cycles.add_or_update_line_item(db, cycle, match.item, source="requested", quantity=match.quantity)
        matched_summary.append(
            {
                "item_id": match.item.id,
                "canonical_name": match.item.canonical_name,
                "quantity": match.quantity,
                "is_new": match.is_new,
            }
        )

    cadence.refresh_predicted_items(db, cycle)
    db.refresh(cycle)

    db.add(
        IncomingMessage(
            source="whatsapp",
            from_number=from_number,
            sender_label=sender_label,
            raw_body=body,
            parsed_json=json.dumps({"matched": matched_summary, "unmatched": parsed.unmatched_phrases}),
            parser_used="naive",
            cycle_id=cycle.id,
        )
    )
    db.commit()

    whatsapp_client.send_message(from_number, _build_summary(cycle))

    return Response(content="<Response></Response>", media_type="application/xml")
