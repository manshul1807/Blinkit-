from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.models.cycle import OrderCycle
from app.models.history import OrderHistory
from app.models.item import Item
from app.services.cycles import add_or_update_line_item


def get_due_items(db: Session, as_of: datetime | None = None) -> list[Item]:
    """Active items whose learned cadence says they're due for reorder.

    An item only becomes eligible once it has been ordered at least twice
    (so `cadence_days` has been derived from a real gap) - this is the
    "starts from scratch" behaviour: nothing is predicted until the system
    has actually observed a pattern.
    """
    as_of = as_of or datetime.utcnow()
    lookahead = timedelta(days=settings.cadence_lookahead_days)

    candidates = db.scalars(
        select(Item).where(
            Item.is_active.is_(True),
            Item.cadence_days.is_not(None),
            Item.last_ordered_at.is_not(None),
        )
    ).all()

    return [
        item
        for item in candidates
        if item.last_ordered_at + timedelta(days=item.cadence_days) - lookahead <= as_of
    ]


def refresh_predicted_items(db: Session, cycle: OrderCycle) -> None:
    """Add any newly-due items to `cycle` as "predicted" line items.

    Existing "requested" rows for the same item are left untouched.
    """
    for item in get_due_items(db):
        add_or_update_line_item(db, cycle, item, source="predicted")
    db.commit()


def record_cycle_ordered(db: Session, cycle: OrderCycle) -> None:
    """Record what was actually ordered and update learned cadence per item.

    For each confirmed line item:
    - append an OrderHistory row
    - if the item has a previous `last_ordered_at`, compute the gap in days
      and fold it into `cadence_days` via a rolling average
    - update `last_ordered_at` / `last_price`
    """
    ordered_at = cycle.ordered_at or datetime.utcnow()

    for line_item in cycle.line_items:
        if not line_item.confirmed:
            continue

        item = line_item.item
        quantity = (
            line_item.actual_quantity
            if line_item.actual_quantity is not None
            else line_item.suggested_quantity
        )
        price = (
            line_item.actual_price
            if line_item.actual_price is not None
            else line_item.suggested_price
        )

        gap_days = None
        if item.last_ordered_at is not None:
            gap_days = (ordered_at - item.last_ordered_at).total_seconds() / 86400
            if item.cadence_days is None:
                item.cadence_days = gap_days
            else:
                n = item.cadence_sample_count
                item.cadence_days = (item.cadence_days * n + gap_days) / (n + 1)
            item.cadence_sample_count += 1

        db.add(
            OrderHistory(
                item_id=item.id,
                cycle_id=cycle.id,
                ordered_at=ordered_at,
                quantity=quantity,
                price=price,
                gap_days=gap_days,
            )
        )

        item.last_ordered_at = ordered_at
        if price is not None:
            item.last_price = price
            item.last_price_updated_at = ordered_at

    db.commit()
