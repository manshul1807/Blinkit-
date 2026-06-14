from datetime import datetime, timedelta

from app.models.item import Item
from app.services import cadence, cycles


def _order_cycle(db, item, quantity, ordered_at):
    cycle = cycles.get_or_create_draft_cycle(db)
    cycles.add_or_update_line_item(db, cycle, item, source="requested", quantity=quantity)
    db.commit()
    cycles.mark_ordered(db, cycle, ordered_at=ordered_at)
    cadence.record_cycle_ordered(db, cycle)
    cycles.archive_cycle(db, cycle)
    return cycle


def test_first_order_does_not_set_cadence(db_session):
    item = Item(canonical_name="Milk", unit="L", default_quantity=1.0)
    db_session.add(item)
    db_session.commit()

    _order_cycle(db_session, item, 1, datetime(2026, 1, 1))

    db_session.refresh(item)
    assert item.cadence_days is None
    assert item.cadence_sample_count == 0
    assert item.last_ordered_at == datetime(2026, 1, 1)


def test_second_order_establishes_cadence_from_gap(db_session):
    item = Item(canonical_name="Milk", unit="L", default_quantity=1.0)
    db_session.add(item)
    db_session.commit()

    _order_cycle(db_session, item, 1, datetime(2026, 1, 1))
    _order_cycle(db_session, item, 1, datetime(2026, 1, 8))

    db_session.refresh(item)
    assert item.cadence_days == 7
    assert item.cadence_sample_count == 1


def test_cadence_is_rolling_average_across_orders(db_session):
    item = Item(canonical_name="Milk", unit="L", default_quantity=1.0)
    db_session.add(item)
    db_session.commit()

    _order_cycle(db_session, item, 1, datetime(2026, 1, 1))
    _order_cycle(db_session, item, 1, datetime(2026, 1, 8))  # gap = 7
    _order_cycle(db_session, item, 1, datetime(2026, 1, 17))  # gap = 9

    db_session.refresh(item)
    assert item.cadence_days == 8  # (7 + 9) / 2
    assert item.cadence_sample_count == 2


def test_get_due_items_returns_items_past_cadence(db_session):
    due_item = Item(
        canonical_name="Milk",
        unit="L",
        default_quantity=1.0,
        cadence_days=7,
        cadence_sample_count=1,
        last_ordered_at=datetime.utcnow() - timedelta(days=8),
    )
    not_due_item = Item(
        canonical_name="Rice",
        unit="kg",
        default_quantity=5.0,
        cadence_days=30,
        cadence_sample_count=1,
        last_ordered_at=datetime.utcnow() - timedelta(days=2),
    )
    never_ordered = Item(canonical_name="Soap", unit="pc", default_quantity=1.0)

    db_session.add_all([due_item, not_due_item, never_ordered])
    db_session.commit()

    due = cadence.get_due_items(db_session)

    assert due_item in due
    assert not_due_item not in due
    assert never_ordered not in due


def test_refresh_predicted_items_adds_due_items_to_draft(db_session):
    due_item = Item(
        canonical_name="Milk",
        unit="L",
        default_quantity=1.0,
        cadence_days=7,
        cadence_sample_count=1,
        last_ordered_at=datetime.utcnow() - timedelta(days=8),
    )
    db_session.add(due_item)
    db_session.commit()

    cycle = cycles.get_or_create_draft_cycle(db_session)
    cadence.refresh_predicted_items(db_session, cycle)

    db_session.refresh(cycle)
    assert len(cycle.line_items) == 1
    assert cycle.line_items[0].source == "predicted"
    assert cycle.line_items[0].item_id == due_item.id


def test_refresh_predicted_items_does_not_override_requested(db_session):
    due_item = Item(
        canonical_name="Milk",
        unit="L",
        default_quantity=1.0,
        cadence_days=7,
        cadence_sample_count=1,
        last_ordered_at=datetime.utcnow() - timedelta(days=8),
    )
    db_session.add(due_item)
    db_session.commit()

    cycle = cycles.get_or_create_draft_cycle(db_session)
    cycles.add_or_update_line_item(db_session, cycle, due_item, source="requested", quantity=3)
    db_session.commit()

    cadence.refresh_predicted_items(db_session, cycle)
    db_session.refresh(cycle)

    assert len(cycle.line_items) == 1
    assert cycle.line_items[0].source == "requested"
    assert cycle.line_items[0].suggested_quantity == 3
