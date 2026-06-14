from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.cycle import CycleLineItem, OrderCycle
from app.models.item import Item


def get_or_create_draft_cycle(db: Session) -> OrderCycle:
    cycle = db.scalars(select(OrderCycle).where(OrderCycle.status == "draft")).first()
    if cycle is None:
        cycle = OrderCycle(status="draft")
        db.add(cycle)
        db.commit()
        db.refresh(cycle)
    return cycle


def add_or_update_line_item(
    db: Session,
    cycle: OrderCycle,
    item: Item,
    *,
    source: str,
    quantity: float | None = None,
) -> CycleLineItem:
    """Add `item` to `cycle`, merging with an existing line item if present.

    An explicit "requested" addition always wins over a "predicted" one for
    the same item - it updates the quantity/source in place rather than
    creating a duplicate row (enforced by the (cycle_id, item_id) unique
    constraint).
    """
    existing = db.scalars(
        select(CycleLineItem).where(
            CycleLineItem.cycle_id == cycle.id,
            CycleLineItem.item_id == item.id,
        )
    ).first()

    suggested_quantity = quantity if quantity is not None else item.default_quantity

    if existing is not None:
        if source == "requested":
            existing.source = "requested"
            existing.requested_quantity = quantity
            existing.suggested_quantity = suggested_quantity
        return existing

    line_item = CycleLineItem(
        cycle_id=cycle.id,
        item_id=item.id,
        source=source,
        requested_quantity=quantity if source == "requested" else None,
        suggested_quantity=suggested_quantity,
        suggested_price=item.last_price,
        confirmed=True,
    )
    db.add(line_item)
    db.flush()
    return line_item


def mark_ordered(db: Session, cycle: OrderCycle, ordered_at: datetime | None = None) -> OrderCycle:
    cycle.status = "ordered"
    cycle.ordered_at = ordered_at or datetime.utcnow()
    db.commit()
    return cycle


def archive_cycle(db: Session, cycle: OrderCycle) -> OrderCycle:
    cycle.status = "archived"
    cycle.archived_at = datetime.utcnow()
    db.commit()
    return cycle
