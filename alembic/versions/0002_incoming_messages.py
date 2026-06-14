"""add incoming_messages table

Revision ID: 0002
Revises: 0001
Create Date: 2026-06-14

"""
from typing import Sequence, Union

import sqlalchemy as sa

from alembic import op

revision: str = "0002"
down_revision: Union[str, None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "incoming_messages",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("source", sa.String(), nullable=False, server_default="whatsapp"),
        sa.Column("from_number", sa.String(), nullable=False),
        sa.Column("sender_label", sa.String(), nullable=True),
        sa.Column("raw_body", sa.Text(), nullable=False),
        sa.Column("parsed_json", sa.Text(), nullable=True),
        sa.Column("parser_used", sa.String(), nullable=True),
        sa.Column("cycle_id", sa.Integer(), sa.ForeignKey("order_cycles.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("incoming_messages")
