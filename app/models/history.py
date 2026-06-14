from datetime import datetime

from sqlalchemy import DateTime, Float, ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class OrderHistory(Base):
    """Append-only record of what was actually ordered, per item per cycle.

    This is the source of truth for cadence learning - `Item.cadence_days`
    is a denormalized cache recomputed from these rows as new entries arrive.
    """

    __tablename__ = "order_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    item_id: Mapped[int] = mapped_column(ForeignKey("items.id"), nullable=False)
    cycle_id: Mapped[int] = mapped_column(ForeignKey("order_cycles.id"), nullable=False)

    ordered_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    quantity: Mapped[float | None] = mapped_column(Float, nullable=True)
    price: Mapped[float | None] = mapped_column(Float, nullable=True)
    gap_days: Mapped[float | None] = mapped_column(Float, nullable=True)
