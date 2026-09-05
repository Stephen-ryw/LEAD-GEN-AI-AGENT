import uuid
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from sqlalchemy.orm import selectinload
from db.models import Search, Lead, SearchStatus, Confidence


async def create_search(db: AsyncSession, user_id: str, data: dict) -> Search:
    search = Search(
        user_id=user_id,
        industry=data["industry"],
        job_title=data["job_title"],
        location=data.get("location", ""),
        company_size=data.get("company_size", ""),
        keywords=data.get("keywords", ""),
        num_leads=data.get("num_leads", 10),
        status=SearchStatus.running,
    )
    db.add(search)
    await db.flush()
    await db.refresh(search)
    return search


async def get_searches(db: AsyncSession, user_id: str) -> list[Search]:
    result = await db.execute(
        select(Search)
        .where(Search.user_id == user_id)
        .order_by(Search.created_at.desc())
        .limit(20)
    )
    return list(result.scalars().all())


async def get_search(db: AsyncSession, search_id: uuid.UUID, user_id: str) -> Search | None:
    result = await db.execute(
        select(Search)
        .options(selectinload(Search.leads))
        .where(Search.id == search_id, Search.user_id == user_id)
    )
    return result.scalar_one_or_none()


async def update_search_status(db: AsyncSession, search_id: uuid.UUID, status: SearchStatus) -> None:
    await db.execute(
        update(Search).where(Search.id == search_id).values(status=status)
    )
    await db.flush()


async def create_lead(db: AsyncSession, search_id: uuid.UUID, user_id: str, data: dict) -> Lead:
    lead = Lead(
        search_id=search_id,
        user_id=user_id,
        name=data["name"],
        company=data["company"],
        role=data["role"],
        website=data["website"],
        linkedin_url=data.get("linkedin_url") or None,
        relevance_reason=data["relevance_reason"],
        confidence=Confidence(data.get("confidence", "medium")),
    )
    db.add(lead)
    await db.flush()
    await db.refresh(lead)
    return lead
