import uuid
from datetime import datetime
from sqlalchemy import String, Integer, DateTime, ForeignKey, Text, Enum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.dialects.postgresql import UUID
from db.database import Base
import enum


class SearchStatus(str, enum.Enum):
    running   = "running"
    completed = "completed"
    error     = "error"


class Confidence(str, enum.Enum):
    high   = "high"
    medium = "medium"
    low    = "low"


class Search(Base):
    __tablename__ = "searches"

    id:           Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id:      Mapped[str]       = mapped_column(String, nullable=False, index=True)
    industry:     Mapped[str]       = mapped_column(String, nullable=False)
    job_title:    Mapped[str]       = mapped_column(String, nullable=False)
    location:     Mapped[str]       = mapped_column(String, default="")
    company_size: Mapped[str]       = mapped_column(String, default="")
    keywords:     Mapped[str]       = mapped_column(String, default="")
    num_leads:    Mapped[int]       = mapped_column(Integer, default=10)
    status:       Mapped[SearchStatus] = mapped_column(
        Enum(SearchStatus), default=SearchStatus.running, nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    leads: Mapped[list["Lead"]] = relationship("Lead", back_populates="search", cascade="all, delete-orphan")


class Lead(Base):
    __tablename__ = "leads"

    id:               Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    search_id:        Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("searches.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id:          Mapped[str]       = mapped_column(String, nullable=False, index=True)
    name:             Mapped[str]       = mapped_column(String, nullable=False)
    company:          Mapped[str]       = mapped_column(String, nullable=False)
    role:             Mapped[str]       = mapped_column(String, nullable=False)
    website:          Mapped[str]       = mapped_column(String, nullable=False)
    linkedin_url:     Mapped[str | None] = mapped_column(String, nullable=True)
    relevance_reason: Mapped[str]       = mapped_column(Text, nullable=False)
    confidence:       Mapped[Confidence] = mapped_column(Enum(Confidence), nullable=False)
    created_at:       Mapped[datetime]  = mapped_column(DateTime, default=datetime.utcnow)

    search: Mapped["Search"] = relationship("Search", back_populates="leads")
