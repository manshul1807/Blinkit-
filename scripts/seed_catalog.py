"""Seed the item catalog with common Indian household grocery items.

Run once after `alembic upgrade head`:

    python -m scripts.seed_catalog

Existing items (matched by canonical_name) are left untouched, so this is
safe to re-run.

Note: cadence_days / last_ordered_at are deliberately left unset - cadence
is learned from scratch as real order cycles are recorded.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.db import Base, SessionLocal, engine  # noqa: E402
import app.models  # noqa: E402,F401
from app.models.item import Item, ItemAlias  # noqa: E402

SEED_ITEMS = [
    {"name": "Milk", "category": "Dairy", "unit": "L", "qty": 1,
     "aliases": ["milk", "doodh", "dudh"]},
    {"name": "Bread", "category": "Bakery", "unit": "pack", "qty": 1,
     "aliases": ["bread", "double roti", "pav"]},
    {"name": "Eggs", "category": "Dairy", "unit": "dozen", "qty": 1,
     "aliases": ["eggs", "egg", "ande", "anda"]},
    {"name": "Atta", "category": "Staples", "unit": "kg", "qty": 5,
     "aliases": ["atta", "aata", "wheat flour"]},
    {"name": "Rice", "category": "Staples", "unit": "kg", "qty": 5,
     "aliases": ["rice", "chawal", "chaval"]},
    {"name": "Toor Dal", "category": "Staples", "unit": "kg", "qty": 1,
     "aliases": ["dal", "daal", "toor dal", "arhar dal"]},
    {"name": "Sugar", "category": "Staples", "unit": "kg", "qty": 1,
     "aliases": ["sugar", "cheeni", "shakkar"]},
    {"name": "Tea", "category": "Beverages", "unit": "pack", "qty": 1,
     "aliases": ["tea", "chai", "chai patti", "tea leaves"]},
    {"name": "Cooking Oil", "category": "Staples", "unit": "L", "qty": 1,
     "aliases": ["oil", "tel", "cooking oil", "sarso ka tel", "refined oil"]},
    {"name": "Salt", "category": "Staples", "unit": "kg", "qty": 1,
     "aliases": ["salt", "namak"]},
    {"name": "Onion", "category": "Vegetables", "unit": "kg", "qty": 1,
     "aliases": ["onion", "onions", "pyaaz", "pyaj"]},
    {"name": "Potato", "category": "Vegetables", "unit": "kg", "qty": 1,
     "aliases": ["potato", "potatoes", "aloo", "alu"]},
    {"name": "Tomato", "category": "Vegetables", "unit": "kg", "qty": 1,
     "aliases": ["tomato", "tomatoes", "tamatar"]},
    {"name": "Curd", "category": "Dairy", "unit": "pack", "qty": 1,
     "aliases": ["curd", "dahi", "yogurt"]},
    {"name": "Paneer", "category": "Dairy", "unit": "pack", "qty": 1,
     "aliases": ["paneer", "cottage cheese"]},
    {"name": "Ghee", "category": "Dairy", "unit": "pack", "qty": 1,
     "aliases": ["ghee", "clarified butter"]},
    {"name": "Biscuits", "category": "Snacks", "unit": "pack", "qty": 2,
     "aliases": ["biscuit", "biscuits", "cookies"]},
    {"name": "Soap", "category": "Personal Care", "unit": "pc", "qty": 3,
     "aliases": ["soap", "nahane ka soap", "bathing soap"]},
    {"name": "Shampoo", "category": "Personal Care", "unit": "bottle", "qty": 1,
     "aliases": ["shampoo"]},
    {"name": "Detergent", "category": "Household", "unit": "kg", "qty": 1,
     "aliases": ["detergent", "surf", "washing powder"]},
]


def seed() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        for entry in SEED_ITEMS:
            if db.query(Item).filter_by(canonical_name=entry["name"]).first():
                continue

            item = Item(
                canonical_name=entry["name"],
                category=entry["category"],
                unit=entry["unit"],
                default_quantity=entry["qty"],
            )
            db.add(item)
            db.flush()

            for alias in entry["aliases"]:
                if not db.query(ItemAlias).filter_by(alias=alias).first():
                    db.add(ItemAlias(item_id=item.id, alias=alias))

        db.commit()
        print(f"Seeded {len(SEED_ITEMS)} items (skipping any that already existed).")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
