"""Initial schema

Revision ID: 001
Revises:
Create Date: 2024-01-01 00:00:00
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID

revision = "001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "searches",
        sa.Column("id",           UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("user_id",      sa.String(),  nullable=False),
        sa.Column("industry",     sa.String(),  nullable=False),
        sa.Column("job_title",    sa.String(),  nullable=False),
        sa.Column("location",     sa.String(),  server_default=""),
        sa.Column("company_size", sa.String(),  server_default=""),
        sa.Column("keywords",     sa.String(),  server_default=""),
        sa.Column("num_leads",    sa.Integer(), server_default="10"),
        sa.Column("status",       sa.Enum("running", "completed", "error", name="searchstatus"), server_default="running"),
        sa.Column("created_at",   sa.DateTime(), server_default=sa.text("now()")),
    )
    op.create_index("ix_searches_user_id",  "searches", ["user_id"])
    op.create_index("ix_searches_created",  "searches", ["created_at"])

    op.create_table(
        "leads",
        sa.Column("id",               UUID(as_uuid=True), primary_key=True, server_default=sa.text("gen_random_uuid()")),
        sa.Column("search_id",        UUID(as_uuid=True), sa.ForeignKey("searches.id", ondelete="CASCADE"), nullable=False),
        sa.Column("user_id",          sa.String(), nullable=False),
        sa.Column("name",             sa.String(), nullable=False),
        sa.Column("company",          sa.String(), nullable=False),
        sa.Column("role",             sa.String(), nullable=False),
        sa.Column("website",          sa.String(), nullable=False),
        sa.Column("linkedin_url",     sa.String(), nullable=True),
        sa.Column("relevance_reason", sa.Text(),   nullable=False),
        sa.Column("confidence",       sa.Enum("high", "medium", "low", name="confidence"), nullable=False),
        sa.Column("created_at",       sa.DateTime(), server_default=sa.text("now()")),
    )
    op.create_index("ix_leads_search_id", "leads", ["search_id"])
    op.create_index("ix_leads_user_id",   "leads", ["user_id"])


def downgrade():
    op.drop_table("leads")
    op.drop_table("searches")
    op.execute("DROP TYPE IF EXISTS searchstatus")
    op.execute("DROP TYPE IF EXISTS confidence")
