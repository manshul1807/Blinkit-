import json

from app.models.cycle import OrderCycle
from app.models.item import Item, ItemAlias
from app.models.message import IncomingMessage
from app.services import whatsapp_client


def _seed_items(db_session):
    milk = Item(canonical_name="Milk", unit="L", default_quantity=1.0)
    bread = Item(canonical_name="Bread", unit="pack", default_quantity=1.0)
    db_session.add_all([milk, bread])
    db_session.flush()
    db_session.add(ItemAlias(item_id=milk.id, alias="doodh"))
    db_session.commit()
    return milk, bread


def test_webhook_parses_message_and_adds_to_draft(client, db_session, monkeypatch):
    milk, bread = _seed_items(db_session)

    sent = []
    monkeypatch.setattr(whatsapp_client, "send_message", lambda to, body: sent.append((to, body)))

    resp = client.post(
        "/webhooks/whatsapp",
        data={"From": "whatsapp:+919876543210", "Body": "doodh aur bread, 2 milk", "ProfileName": "Mom"},
    )

    assert resp.status_code == 200
    assert "<Response></Response>" in resp.text

    cycle = db_session.query(OrderCycle).filter_by(status="draft").first()
    assert cycle is not None
    by_item = {li.item_id: li for li in cycle.line_items}
    assert by_item[milk.id].suggested_quantity == 2.0  # "2 milk" overrides "doodh"
    assert by_item[bread.id].suggested_quantity == 1.0

    message = db_session.query(IncomingMessage).order_by(IncomingMessage.id.desc()).first()
    assert message.from_number == "+919876543210"
    assert message.sender_label == "Mom"
    assert message.cycle_id == cycle.id
    parsed = json.loads(message.parsed_json)
    assert {m["item_id"] for m in parsed["matched"]} == {milk.id, bread.id}

    assert len(sent) == 1
    to, body = sent[0]
    assert to == "+919876543210"
    assert "Milk" in body and "Bread" in body


def test_webhook_uses_configured_sender_label(client, db_session, monkeypatch):
    _seed_items(db_session)
    monkeypatch.setattr(whatsapp_client, "send_message", lambda to, body: None)

    from app.routers.webhooks import settings

    monkeypatch.setattr(settings, "whatsapp_sender_labels", "+919876543210:mom")

    client.post(
        "/webhooks/whatsapp",
        data={"From": "whatsapp:+919876543210", "Body": "milk"},
    )

    message = db_session.query(IncomingMessage).order_by(IncomingMessage.id.desc()).first()
    assert message.sender_label == "mom"


def test_webhook_creates_needs_review_item_for_unknown_word(client, db_session, monkeypatch):
    _seed_items(db_session)
    monkeypatch.setattr(whatsapp_client, "send_message", lambda to, body: None)

    client.post(
        "/webhooks/whatsapp",
        data={"From": "whatsapp:+919876543210", "Body": "maggi noodles"},
    )

    item = db_session.query(Item).filter_by(canonical_name="Maggi Noodles").first()
    assert item is not None
    assert item.needs_review is True

    cycle = db_session.query(OrderCycle).filter_by(status="draft").first()
    assert any(li.item_id == item.id for li in cycle.line_items)


def test_webhook_with_empty_draft_replies_with_empty_message(client, db_session, monkeypatch):
    _seed_items(db_session)
    sent = []
    monkeypatch.setattr(whatsapp_client, "send_message", lambda to, body: sent.append(body))

    client.post(
        "/webhooks/whatsapp",
        data={"From": "whatsapp:+919876543210", "Body": "bhi chahiye"},
    )

    assert sent == ["Your list is currently empty."]
