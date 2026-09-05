from pydantic import BaseModel
from typing import Optional
import uuid


class SearchRequest(BaseModel):
    industry:       str
    job_title:      str
    location:       Optional[str] = ""
    company_size:   Optional[str] = ""
    keywords:       Optional[str] = ""
    num_leads:      int = 10
    max_iterations: int = 5
    search_id:      Optional[str] = None  # Supabase/Postgres search record ID


class LeadOut(BaseModel):
    id:               Optional[str] = None
    name:             str
    company:          str
    role:             str
    website:          str
    linkedin_url:     Optional[str] = None
    relevance_reason: str
    confidence:       str

    class Config:
        from_attributes = True


class SearchOut(BaseModel):
    id:           str
    user_id:      str
    industry:     str
    job_title:    str
    location:     str
    company_size: str
    keywords:     str
    num_leads:    int
    status:       str
    created_at:   str
    leads:        list[LeadOut] = []

    class Config:
        from_attributes = True


class SearchResponse(BaseModel):
    run_id: str


class LeadsResponse(BaseModel):
    run_id: str
    leads:  list[LeadOut]
    total:  int
    status: str
