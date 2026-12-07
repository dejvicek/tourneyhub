"""matches remember when the organizer took them off their field

Decided in #48 (DATA-MODEL §4.5): a match the organizer takes off its field is
held (FR-093, BR-133, BR-136). It stays in the waiting list in its place,
marked "held", and the automatic filling skips it until the organizer places
it by hand, releases it or enters its result. A match with a result is not
held, and a held match is not requeued. Existing matches are not held.

Revision ID: 3f7a2c9d1e84
Revises: 884e9d8555b6
Create Date: 2026-12-02 13:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "3f7a2c9d1e84"
down_revision: str | None = "884e9d8555b6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABLE = "matches"


def upgrade() -> None:
    op.add_column(
        TABLE, sa.Column("held_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.create_check_constraint(
        op.f("ck_matches_held_at"), TABLE, "outcome IS NULL OR held_at IS NULL"
    )
    op.create_check_constraint(
        op.f("ck_matches_held_not_requeued"),
        TABLE,
        "held_at IS NULL OR requeued_at IS NULL",
    )


def downgrade() -> None:
    op.drop_constraint(op.f("ck_matches_held_not_requeued"), TABLE, type_="check")
    op.drop_constraint(op.f("ck_matches_held_at"), TABLE, type_="check")
    op.drop_column(TABLE, "held_at")
