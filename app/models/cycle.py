from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class OrderCycle(Base):
    __tablename__ = "order_cycles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    # "draft" -> "ordered" -> "archived". Only one "draft" cycle may exist
    # at a time (enforced by a partial unique index, see migration 0001).
    status: Mapped[str] = mapped_column(String, nullable=False, default="draft")

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    ordered_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    archived_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    line_items: Mapped[list["CycleLineItem"]] = relationship(
        back_populates="cycle", cascade="all, delete-orphan"
    )


class CycleLineItem(Base):
    __tablename__ = "cycle_line_items"
    __table_args__ = (UniqueConstraint("cycle_id", "item_id", name="uq_cycle_item"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    cycle_id: Mapped[int] = mapped_column(ForeignKey("order_cycles.id"), nullable=False)
    item_id: Mapped[int] = mapped_column(ForeignKey("items.id"), nullable=False)

    # "requested" (explicitly asked for) or "predicted" (cadence-due)
    source: Mapped[str] = mapped_column(String, nullable=False)

    requested_quantity: Mapped[float | None] = mapped_column(Float, nullable=True)
    suggested_quantity: Mapped[float] = mapped_column(Float, nullable=False)
    suggested_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    confirmed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    actual_quantity: Mapped[float | None] = mapped_column(Float, nullable=True)
    actual_price: Mapped[float | None] = mapped_column(Float, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    cycle: Mapped["OrderCycle"] = relationship(back_populates="line_items")
    item: Mapped["Item"] = relationship()
