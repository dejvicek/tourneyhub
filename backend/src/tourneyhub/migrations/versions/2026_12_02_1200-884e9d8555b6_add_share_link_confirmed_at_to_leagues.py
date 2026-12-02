"""leagues remember when the organizer confirmed the share link

Decided in #48 (DATA-MODEL §4.2): before a league's share link is first shown,
the organizer confirms that the league's players know the link makes their
names and results public (FR-102). The app shows the link only once the column
is set; the public routes do not depend on it. Existing leagues start
unconfirmed, so their organizers confirm once too.

Revision ID: 884e9d8555b6
Revises: 5b8e2f1a9c3d
Create Date: 2026-12-02 12:00:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "884e9d8555b6"
down_revision: str | None = "5b8e2f1a9c3d"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "leagues",
        sa.Column("share_link_confirmed_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("leagues", "share_link_confirmed_at")
