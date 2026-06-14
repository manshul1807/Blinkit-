from app.models.cycle import OrderCycle
from app.models.item import Item, ItemAlias


def test_login_page_renders(client):
    resp = client.get("/login")
    assert resp.status_code == 200
    assert "Passphrase" in resp.text


def test_unauthenticated_request_redirects_to_login(client):
    resp = client.get("/", follow_redirects=False)
    assert resp.status_code == 303
    assert resp.headers["location"] == "/login"


def test_login_wrong_passphrase_rejected(client):
    resp = client.post("/login", data={"passphrase": "wrong"})
    assert resp.status_code == 401


def test_login_correct_passphrase_grants_access(client):
    resp = client.post("/login", data={"passphrase": "test-pass"}, follow_redirects=False)
    assert resp.status_code == 303
    assert resp.headers["location"] == "/"

    resp = client.get("/")
    assert resp.status_code == 200
    assert "Draft Shopping List" in resp.text


def test_full_cycle_flow_via_dashboard(auth_client, db_session):
    item = Item(canonical_name="Milk", unit="L", default_quantity=1.0)
    db_session.add(item)
    db_session.commit()

    # Visiting the dashboard creates the initial draft cycle.
    resp = auth_client.get("/")
    assert resp.status_code == 200

    cycle = db_session.query(OrderCycle).filter_by(status="draft").first()
    assert cycle is not None

    # Add the item to the draft list.
    resp = auth_client.post(
        f"/cycles/{cycle.id}/items",
        data={"item_id": item.id, "quantity": 2},
        follow_redirects=False,
    )
    assert resp.status_code == 303

    resp = auth_client.get("/")
    assert "Milk" in resp.text

    # Set a price via the update form.
    db_session.expire_all()
    line_item = db_session.query(OrderCycle).filter_by(status="draft").first().line_items[0]
    resp = auth_client.post(
        f"/cycles/{cycle.id}/line-items/{line_item.id}/update",
        data={"quantity": 2, "price": "60"},
        follow_redirects=False,
    )
    assert resp.status_code == 303

    # Mark the cycle as ordered.
    resp = auth_client.post(f"/cycles/{cycle.id}/mark-ordered", follow_redirects=False)
    assert resp.status_code == 303

    db_session.expire_all()
    archived = db_session.get(OrderCycle, cycle.id)
    assert archived.status == "archived"
    assert archived.ordered_at is not None

    db_session.refresh(item)
    assert item.last_ordered_at is not None
    assert item.last_price == 60.0
    assert item.cadence_days is None  # only one order so far

    # A fresh draft cycle should now exist.
    new_draft = db_session.query(OrderCycle).filter_by(status="draft").first()
    assert new_draft is not None
    assert new_draft.id != cycle.id

    # The completed order shows up in history.
    resp = auth_client.get("/history")
    assert resp.status_code == 200
    assert "Milk" in resp.text


def test_catalog_create_and_update_item(auth_client, db_session):
    resp = auth_client.post(
        "/catalog/new",
        data={
            "canonical_name": "Yogurt",
            "category": "Dairy",
            "unit": "pack",
            "default_quantity": 1,
            "aliases": "yogurt, dahi",
        },
        follow_redirects=False,
    )
    assert resp.status_code == 303

    item = db_session.query(Item).filter_by(canonical_name="Yogurt").first()
    assert item is not None
    aliases = {a.alias for a in db_session.query(ItemAlias).filter_by(item_id=item.id)}
    assert aliases == {"yogurt", "dahi"}

    resp = auth_client.post(
        f"/catalog/{item.id}",
        data={
            "canonical_name": "Yogurt",
            "category": "Dairy",
            "unit": "pack",
            "default_quantity": 2,
            "cadence_days": "5",
            "is_active": "on",
        },
        follow_redirects=False,
    )
    assert resp.status_code == 303

    db_session.refresh(item)
    assert item.default_quantity == 2
    assert item.cadence_days == 5
    assert item.is_active is True
    assert item.needs_review is False
