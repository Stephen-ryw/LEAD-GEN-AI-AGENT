import os
import uuid
import json
import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from sse_starlette.sse import EventSourceResponse
from sqlalchemy.ext.asyncio import AsyncSession
from dotenv import load_dotenv

from db.database import engine, Base, get_db
from db import crud
from db.models import SearchStatus
from models import SearchRequest, SearchResponse, LeadsResponse, LeadOut
from agent import run_agent

load_dotenv()

# In-memory run store: run_id → { status, leads, queue, search_id }
runs: dict[str, dict] = {}
search_run_index: dict[str, str] = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables on startup (Alembic handles migrations in prod)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    runs.clear()
    search_run_index.clear()


app = FastAPI(title="LeadGen Agent API — LangGraph Edition", lifespan=lifespan)

ALLOWED_ORIGINS = os.getenv(
    "ALLOWED_ORIGINS", "http://localhost:3000"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# POST /api/search — start a new agent run
# ---------------------------------------------------------------------------
@app.post("/api/search", response_model=SearchResponse)
async def start_search(req: SearchRequest, db: AsyncSession = Depends(get_db)):
    run_id    = str(uuid.uuid4())
    search_id = req.search_id or run_id
    queue: asyncio.Queue = asyncio.Queue()

    runs[run_id] = {
        "status":    "running",
        "leads":     [],
        "queue":     queue,
        "search_id": search_id,
    }
    search_run_index[search_id] = run_id

    async def producer():
        try:
            async for event in run_agent(req):
                await queue.put(event)

                # Persist leads to Postgres as they stream in
                if event.get("type") == "lead" and event.get("lead") and req.search_id:
                    try:
                        sid = uuid.UUID(req.search_id)
                        async with engine.begin():
                            from db.database import AsyncSessionLocal
                            async with AsyncSessionLocal() as db_session:
                                lead_data = event["lead"]
                                await crud.create_lead(db_session, sid, "system", lead_data)
                                await db_session.commit()
                    except Exception as e:
                        print(f"Lead persist error: {e}")

                    runs[run_id]["leads"].append(event["lead"])

                elif event.get("type") == "done":
                    runs[run_id]["status"] = "completed"
                    if req.search_id:
                        try:
                            async with engine.begin():
                                from db.database import AsyncSessionLocal
                                async with AsyncSessionLocal() as db_session:
                                    await crud.update_search_status(
                                        db_session,
                                        uuid.UUID(req.search_id),
                                        SearchStatus.completed
                                    )
                                    await db_session.commit()
                        except Exception as e:
                            print(f"Status update error: {e}")

        except Exception as e:
            await queue.put({"type": "error", "message": str(e)})
            runs[run_id]["status"] = "error"
        finally:
            await queue.put(None)  # sentinel

    asyncio.create_task(producer())
    return SearchResponse(run_id=run_id)


# ---------------------------------------------------------------------------
# GET /api/stream/{run_id} — SSE event stream
# ---------------------------------------------------------------------------
@app.get("/api/stream/{run_id}")
async def stream_events(run_id: str):
    if run_id not in runs:
        raise HTTPException(status_code=404, detail="Run not found")

    queue: asyncio.Queue = runs[run_id]["queue"]

    async def event_generator():
        while True:
            event = await queue.get()
            if event is None:
                break
            yield {"data": json.dumps(event)}

    return EventSourceResponse(event_generator())


# ---------------------------------------------------------------------------
# GET /api/stream-by-search/{search_id} — reconnect by Postgres search ID
# ---------------------------------------------------------------------------
@app.get("/api/stream-by-search/{search_id}")
async def stream_by_search(search_id: str):
    run_id = search_run_index.get(search_id)
    if not run_id or run_id not in runs:
        raise HTTPException(status_code=404, detail="No active run for this search")

    queue: asyncio.Queue = runs[run_id]["queue"]

    async def event_generator():
        while True:
            event = await queue.get()
            if event is None:
                break
            yield {"data": json.dumps(event)}

    return EventSourceResponse(event_generator())


# ---------------------------------------------------------------------------
# GET /health
# ---------------------------------------------------------------------------
@app.get("/health")
async def health():
    return {"status": "ok", "framework": "langgraph"}


# ---------------------------------------------------------------------------
# DB API routes — called by Next.js API routes (not directly by browser)
# ---------------------------------------------------------------------------
from pydantic import BaseModel as PydanticBase

class CreateSearchBody(PydanticBase):
    user_id:      str
    industry:     str
    job_title:    str
    location:     str = ""
    company_size: str = ""
    keywords:     str = ""
    num_leads:    int = 10

class UpdateSearchBody(PydanticBase):
    status:  str
    user_id: str

class CreateLeadBody(PydanticBase):
    search_id: str
    user_id:   str
    lead:      dict


@app.post("/api/db/searches")
async def db_create_search(body: CreateSearchBody, db: AsyncSession = Depends(get_db)):
    search = await crud.create_search(db, body.user_id, body.dict())
    await db.commit()
    return {
        "id":           str(search.id),
        "user_id":      search.user_id,
        "industry":     search.industry,
        "job_title":    search.job_title,
        "location":     search.location,
        "company_size": search.company_size,
        "keywords":     search.keywords,
        "num_leads":    search.num_leads,
        "status":       search.status.value,
        "created_at":   search.created_at.isoformat(),
    }


@app.get("/api/db/searches")
async def db_list_searches(user_id: str, db: AsyncSession = Depends(get_db)):
    searches = await crud.get_searches(db, user_id)
    return [
        {
            "id":           str(s.id),
            "user_id":      s.user_id,
            "industry":     s.industry,
            "job_title":    s.job_title,
            "location":     s.location,
            "company_size": s.company_size,
            "keywords":     s.keywords,
            "num_leads":    s.num_leads,
            "status":       s.status.value,
            "created_at":   s.created_at.isoformat(),
        }
        for s in searches
    ]


@app.get("/api/db/searches/{search_id}")
async def db_get_search(search_id: str, user_id: str, db: AsyncSession = Depends(get_db)):
    search = await crud.get_search(db, uuid.UUID(search_id), user_id)
    if not search:
        raise HTTPException(status_code=404, detail="Search not found")
    return {
        "id":           str(search.id),
        "user_id":      search.user_id,
        "industry":     search.industry,
        "job_title":    search.job_title,
        "location":     search.location,
        "company_size": search.company_size,
        "keywords":     search.keywords,
        "num_leads":    search.num_leads,
        "status":       search.status.value,
        "created_at":   search.created_at.isoformat(),
        "leads": [
            {
                "id":               str(l.id),
                "name":             l.name,
                "company":          l.company,
                "role":             l.role,
                "website":          l.website,
                "linkedin_url":     l.linkedin_url,
                "relevance_reason": l.relevance_reason,
                "confidence":       l.confidence.value,
            }
            for l in (search.leads or [])
        ],
    }


@app.patch("/api/db/searches/{search_id}")
async def db_update_search(search_id: str, body: UpdateSearchBody, db: AsyncSession = Depends(get_db)):
    await crud.update_search_status(db, uuid.UUID(search_id), SearchStatus(body.status))
    await db.commit()
    return {"ok": True}


@app.post("/api/db/leads")
async def db_create_lead(body: CreateLeadBody, db: AsyncSession = Depends(get_db)):
    lead = await crud.create_lead(db, uuid.UUID(body.search_id), body.user_id, body.lead)
    await db.commit()
    return {"id": str(lead.id), "name": lead.name, "company": lead.company}
