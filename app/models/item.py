from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class Item(Base):
    __tablename__ = "items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    canonical_name: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    category: Mapped[str | None] = mapped_column(String, nullable=True)
    unit: Mapped[str] = mapped_column(String, nullable=False, default="pc")
    default_quantity: Mapped[float] = mapped_column(Float, nullable=False, default=1.0)

    last_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    last_price_updated_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    last_ordered_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # Learned rolling-average gap (days) between orders. NULL until at least
    # one gap has been observed (i.e. the item has been ordered twice).
    cadence_days: Mapped[float | None] = mapped_column(Float, nullable=True)
    cadence_sample_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    needs_review: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    aliases: Mapped[list["ItemAlias"]] = relationship(back_populates="item", cascade="all, delete-orphan")


class ItemAlias(Base):
    __tablename__ = "item_aliases"
    __table_args__ = (UniqueConstraint("alias", name="uq_item_alias_alias"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    item_id: Mapped[int] = mapped_column(ForeignKey("items.id"), nullable=False)
    alias: Mapped[str] = mapped_column(String, nullable=False)
    language_hint: Mapped[str | None] = mapped_column(String, nullable=True)

    item: Mapped["Item"] = relationship(back_populates="aliases")
