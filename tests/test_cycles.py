from app.models.item import Item
from app.services import cycles


def test_get_or_create_draft_cycle_is_idempotent(db_session):
    cycle1 = cycles.get_or_create_draft_cycle(db_session)
    cycle2 = cycles.get_or_create_draft_cycle(db_session)

    assert cycle1.id == cycle2.id
    assert cycle1.status == "draft"


def test_add_requested_item_then_mark_ordered(db_session):
    item = Item(canonical_name="Milk", unit="L", default_quantity=1.0)
    db_session.add(item)
    db_session.commit()

    cycle = cycles.get_or_create_draft_cycle(db_session)
    cycles.add_or_update_line_item(db_session, cycle, item, source="requested", quantity=2)
    db_session.commit()

    assert len(cycle.line_items) == 1
    line_item = cycle.line_items[0]
    assert line_item.source == "requested"
    assert line_item.suggested_quantity == 2

    cycles.mark_ordered(db_session, cycle)
    assert cycle.status == "ordered"
    assert cycle.ordered_at is not None


def test_requested_addition_upgrades_existing_predicted_line_item(db_session):
    item = Item(canonical_name="Rice", unit="kg", default_quantity=5.0)
    db_session.add(item)
    db_session.commit()

    cycle = cycles.get_or_create_draft_cycle(db_session)
    cycles.add_or_update_line_item(db_session, cycle, item, source="predicted")
    db_session.commit()

    assert cycle.line_items[0].source == "predicted"

    cycles.add_or_update_line_item(db_session, cycle, item, source="requested", quantity=10)
    db_session.commit()

    assert len(cycle.line_items) == 1
    assert cycle.line_items[0].source == "requested"
    assert cycle.line_items[0].suggested_quantity == 10
