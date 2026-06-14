"""initial schema: items, item_aliases, order_cycles, cycle_line_items, order_history

Revision ID: 0001
Revises:
Create Date: 2026-06-12

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "items",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("canonical_name", sa.String(), nullable=False, unique=True),
        sa.Column("category", sa.String(), nullable=True),
        sa.Column("unit", sa.String(), nullable=False, server_default="pc"),
        sa.Column("default_quantity", sa.Float(), nullable=False, server_default="1"),
        sa.Column("last_price", sa.Float(), nullable=True),
        sa.Column("last_price_updated_at", sa.DateTime(), nullable=True),
        sa.Column("last_ordered_at", sa.DateTime(), nullable=True),
        sa.Column("cadence_days", sa.Float(), nullable=True),
        sa.Column("cadence_sample_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("needs_review", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
    )

    op.create_table(
        "item_aliases",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("item_id", sa.Integer(), sa.ForeignKey("items.id"), nullable=False),
        sa.Column("alias", sa.String(), nullable=False, unique=True),
        sa.Column("language_hint", sa.String(), nullable=True),
    )

    op.create_table(
        "order_cycles",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("status", sa.String(), nullable=False, server_default="draft"),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("ordered_at", sa.DateTime(), nullable=True),
        sa.Column("archived_at", sa.DateTime(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
    )
    # Only one "draft" cycle may exist at a time.
    op.execute(
        "CREATE UNIQUE INDEX uq_single_draft_cycle ON order_cycles (status) WHERE status = 'draft'"
    )

    op.create_table(
        "cycle_line_items",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("cycle_id", sa.Integer(), sa.ForeignKey("order_cycles.id"), nullable=False),
        sa.Column("item_id", sa.Integer(), sa.ForeignKey("items.id"), nullable=False),
        sa.Column("source", sa.String(), nullable=False),
        sa.Column("requested_quantity", sa.Float(), nullable=True),
        sa.Column("suggested_quantity", sa.Float(), nullable=False),
        sa.Column("suggested_price", sa.Float(), nullable=True),
        sa.Column("confirmed", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("actual_quantity", sa.Float(), nullable=True),
        sa.Column("actual_price", sa.Float(), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("cycle_id", "item_id", name="uq_cycle_item"),
    )

    op.create_table(
        "order_history",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("item_id", sa.Integer(), sa.ForeignKey("items.id"), nullable=False),
        sa.Column("cycle_id", sa.Integer(), sa.ForeignKey("order_cycles.id"), nullable=False),
        sa.Column("ordered_at", sa.DateTime(), nullable=False),
        sa.Column("quantity", sa.Float(), nullable=True),
        sa.Column("price", sa.Float(), nullable=True),
        sa.Column("gap_days", sa.Float(), nullable=True),
    )


def downgrade() -> None:
    op.drop_table("order_history")
    op.drop_table("cycle_line_items")
    op.execute("DROP INDEX IF EXISTS uq_single_draft_cycle")
    op.drop_table("order_cycles")
    op.drop_table("item_aliases")
    op.drop_table("items")
