import json
import os
from langchain_core.messages import HumanMessage, AIMessage, SystemMessage
from langchain_openai import ChatOpenAI
from langsmith import traceable
from graph.state import AgentState

# ---------------------------------------------------------------------------
# LLM setup — OpenRouter via OpenAI-compatible endpoint
# ---------------------------------------------------------------------------
def get_llm() -> ChatOpenAI:
    return ChatOpenAI(
        model=os.getenv("OPENROUTER_MODEL", "anthropic/claude-sonnet-4-5"),
        openai_api_key=os.getenv("OPENROUTER_API_KEY"),
        openai_api_base="https://openrouter.ai/api/v1",
        temperature=0.3,
        max_tokens=4096,
        default_headers={
            "HTTP-Referer": "https://leadgen-agent.app",
            "X-Title": "LeadGen Agent",
        },
    )


# ---------------------------------------------------------------------------
# Plan node — generate diverse search queries
# ---------------------------------------------------------------------------
@traceable(name="plan_node")
async def plan_node(state: AgentState) -> dict:
    llm = get_llm()

    prompt = f"""You are a B2B lead generation expert. Generate {min(state["max_iterations"], 5)} diverse, 
specific search queries to find leads matching this profile:

- Industry: {state["industry"]}
- Job Title: {state["job_title"]}
- Location: {state.get("location") or "Any"}
- Company Size: {state.get("company_size") or "Any"}
- Keywords: {state.get("keywords") or "None"}
- Target Leads: {state["num_leads"]}

Rules:
- Each query should target a different angle (LinkedIn, company sites, news, directories)
- Be specific — include job title variations, industry terms
- Include location if provided
- Do NOT repeat similar queries

Return ONLY a JSON array of query strings, no explanation.
Example: ["VP Engineering SaaS startup London 2024", "CTO fintech series A hiring"]"""

    response = await llm.ainvoke([HumanMessage(content=prompt)])
    
    try:
        queries = json.loads(response.content)
        if not isinstance(queries, list):
            queries = [response.content]
    except Exception:
        # Fallback: extract quoted strings
        import re
        queries = re.findall(r'"([^"]+)"', response.content)
        if not queries:
            queries = [f"{state['job_title']} {state['industry']} {state.get('location', '')}".strip()]

    events = state.get("events", []) + [
        {"type": "status", "message": f"Planning {len(queries)} search queries..."},
        {"type": "thinking", "message": f"Generated queries: {', '.join(queries[:3])}{'...' if len(queries) > 3 else ''}"},
    ]

    return {
        "queries_used": queries,
        "iteration": 0,
        "leads": [],
        "raw_results": [],
        "status": "running",
        "events": events,
        "messages": [SystemMessage(content="Lead generation agent initialized."), HumanMessage(content=prompt), response],
    }


# ---------------------------------------------------------------------------
# Research node — call MCP Tavily tool
# ---------------------------------------------------------------------------
@traceable(name="research_node")
async def research_node(state: AgentState, tools: list) -> dict:
    iteration    = state["iteration"] + 1
    queries_used = state.get("queries_used", [])
    
    # Pick next query
    query_index = iteration - 1
    if query_index < len(queries_used):
        query = queries_used[query_index]
    else:
        # Generate a fallback query
        query = f"{state['job_title']} {state['industry']} contact information"

    events = state.get("events", []) + [
        {"type": "status",  "message": f"Iteration {iteration}/{state['max_iterations']}"},
        {"type": "search",  "message": f'Searching: "{query}"'},
    ]

    # Find the web_search tool from MCP
    search_tool = next((t for t in tools if "search" in t.name.lower()), None)
    raw_result  = ""

    if search_tool:
        try:
            result     = await search_tool.ainvoke({"query": query})
            raw_result = str(result)
            events.append({"type": "status", "message": f"Got {len(raw_result)} chars of results"})
        except Exception as e:
            raw_result = f"Search error: {e}"
            events.append({"type": "status", "message": f"Search failed: {e}"})
    else:
        raw_result = "No search tool available"
        events.append({"type": "status", "message": "Warning: no MCP search tool found"})

    raw_results = state.get("raw_results", []) + [f"Query: {query}\n\nResults:\n{raw_result}"]

    return {
        "iteration":   iteration,
        "raw_results": raw_results,
        "events":      events,
    }


# ---------------------------------------------------------------------------
# Extract node — parse raw results into structured leads
# ---------------------------------------------------------------------------
@traceable(name="extract_node")
async def extract_node(state: AgentState) -> dict:
    llm = get_llm()
    
    latest_result = state["raw_results"][-1] if state["raw_results"] else ""
    existing_companies = {l.get("company", "").lower() for l in state.get("leads", [])}

    prompt = f"""Extract B2B leads from these search results. Target profile:
- Job Title: {state["job_title"]}
- Industry: {state["industry"]}
- Location: {state.get("location") or "Any"}

Search Results:
{latest_result[:3000]}

Already found companies (skip these): {", ".join(list(existing_companies)[:20]) or "none"}

Extract real people/companies that match the profile. Return ONLY a JSON array:
[
  {{
    "name": "Full Name or Company Name",
    "company": "Company Name",
    "role": "Their exact job title",
    "website": "https://company.com",
    "linkedin_url": "https://linkedin.com/in/... or empty string",
    "relevance_reason": "Why they match the target profile",
    "confidence": "high | medium | low"
  }}
]

Rules:
- Only include real, verifiable people/companies from the results
- Skip duplicates from the already-found list
- Return empty array [] if no good leads found
- Do NOT invent data"""

    response = await llm.ainvoke([HumanMessage(content=prompt)])

    try:
        # Strip markdown fences if present
        content = response.content.strip()
        if content.startswith("```"):
            content = content.split("```")[1]
            if content.startswith("json"):
                content = content[4:]
        new_leads = json.loads(content.strip())
        if not isinstance(new_leads, list):
            new_leads = []
    except Exception:
        new_leads = []

    all_leads = state.get("leads", []) + new_leads
    events    = state.get("events", []) + [
        {"type": "status", "message": f"Extracted {len(new_leads)} new leads (total: {len(all_leads)})"},
    ]
    for lead in new_leads:
        events.append({"type": "lead", "message": f"Found: {lead.get('name')} @ {lead.get('company')}", "lead": lead})

    return {
        "leads":    all_leads,
        "events":   events,
        "messages": [HumanMessage(content=prompt), response],
    }


# ---------------------------------------------------------------------------
# Evaluate node — decide: loop or finish
# ---------------------------------------------------------------------------
@traceable(name="evaluate_node")
async def evaluate_node(state: AgentState) -> dict:
    leads_found  = len(state.get("leads", []))
    target       = state["num_leads"]
    iteration    = state["iteration"]
    max_iter     = state["max_iterations"]

    if leads_found >= target:
        status = "done"
        msg    = f"Target reached: {leads_found}/{target} leads found."
    elif iteration >= max_iter:
        status = "done"
        msg    = f"Max iterations reached. Found {leads_found}/{target} leads."
    else:
        status = "running"
        msg    = f"Found {leads_found}/{target} leads. Searching more..."

    events = state.get("events", []) + [{"type": "status", "message": msg}]
    return {"status": status, "events": events}


# ---------------------------------------------------------------------------
# Finalize node — deduplicate, rank, emit final events
# ---------------------------------------------------------------------------
@traceable(name="finalize_node")
async def finalize_node(state: AgentState) -> dict:
    leads = state.get("leads", [])

    # Deduplicate by (company + name)
    seen, unique = set(), []
    for lead in leads:
        key = (lead.get("company", "").lower().strip(), lead.get("name", "").lower().strip())
        if key not in seen:
            seen.add(key)
            unique.append(lead)

    # Sort: high → medium → low
    order = {"high": 0, "medium": 1, "low": 2}
    unique.sort(key=lambda l: order.get(l.get("confidence", "low"), 2))

    # Cap to target
    unique = unique[:state["num_leads"]]

    events = state.get("events", []) + [
        {"type": "status", "message": f"Finalizing {len(unique)} unique leads..."},
        {"type": "done",   "message": f"Complete. {len(unique)} leads found.", "total": len(unique)},
    ]

    return {"leads": unique, "status": "done", "events": events}
