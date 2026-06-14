from app.models.item import Item, ItemAlias
from app.services import parser


def _seed_items(db_session):
    milk = Item(canonical_name="Milk", unit="L", default_quantity=1.0)
    bread = Item(canonical_name="Bread", unit="pack", default_quantity=1.0)
    atta = Item(canonical_name="Atta", unit="kg", default_quantity=5.0)
    db_session.add_all([milk, bread, atta])
    db_session.flush()
    db_session.add_all(
        [
            ItemAlias(item_id=milk.id, alias="doodh"),
            ItemAlias(item_id=milk.id, alias="dudh"),
        ]
    )
    db_session.commit()
    return milk, bread, atta


def test_parses_hinglish_message_with_alias_and_restock_signal(db_session):
    milk, bread, atta = _seed_items(db_session)

    parsed = parser.parse_message(db_session, "Mummy ko doodh aur bread chahiye, atta bhi kam hai")

    matched = {m.item.id: m for m in parsed.matches}
    assert matched[milk.id].quantity == 1.0
    assert matched[bread.id].quantity == 1.0
    assert matched[atta.id].quantity == 5.0  # restock -> falls back to default quantity
    assert parsed.unmatched_phrases == []


def test_explicit_quantity_overrides_default(db_session):
    milk, _, _ = _seed_items(db_session)

    parsed = parser.parse_message(db_session, "2 milk")

    assert len(parsed.matches) == 1
    assert parsed.matches[0].item.id == milk.id
    assert parsed.matches[0].quantity == 2.0


def test_hindi_number_word_quantity(db_session):
    milk, _, _ = _seed_items(db_session)

    parsed = parser.parse_message(db_session, "do milk")

    assert parsed.matches[0].item.id == milk.id
    assert parsed.matches[0].quantity == 2.0


def test_unmatched_item_creates_needs_review_entry(db_session):
    _seed_items(db_session)

    parsed = parser.parse_message(db_session, "maggi noodles")

    assert len(parsed.matches) == 1
    match = parsed.matches[0]
    assert match.is_new is True
    assert match.item.canonical_name == "Maggi Noodles"
    assert match.item.needs_review is True
    assert {a.alias for a in match.item.aliases} == {"maggi noodles"}


def test_pure_filler_segment_is_unmatched(db_session):
    _seed_items(db_session)

    parsed = parser.parse_message(db_session, "milk, bhi chahiye")

    assert len(parsed.matches) == 1
    assert parsed.unmatched_phrases == ["bhi chahiye"]
