"""replace is_active with status

Revision ID: 6a49befdd3d1
Revises: a6874e04f5cf
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "6a49befdd3d1"
down_revision: Union[str, Sequence[str], None] = "a6874e04f5cf"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "subscriptions",
        sa.Column(
            "status", sa.String(length=20), server_default="active", nullable=False
        ),
    )
    op.add_column("subscriptions", sa.Column("cancelled_on", sa.Date(), nullable=True))
    op.execute(
        "UPDATE subscriptions "
        "SET status = CASE WHEN is_active = 1 THEN 'active' ELSE 'paused' END"
    )
    op.drop_column("subscriptions", "is_active")


def downgrade() -> None:
    op.add_column(
        "subscriptions",
        sa.Column(
            "is_active", sa.Boolean(), server_default=sa.text("1"), nullable=False
        ),
    )
    op.execute("UPDATE subscriptions SET is_active = (status = 'active')")
    op.drop_column("subscriptions", "cancelled_on")
    op.drop_column("subscriptions", "status")