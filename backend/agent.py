import asyncio
from typing import AsyncGenerator
from functools import partial

from langgraph.graph import StateGraph, END
from langsmith import traceable

from graph.state import AgentState
from graph.nodes import plan_node, research_node, extract_node, evaluate_node, finalize_node
from graph.edges import should_continue
from mcp_client import get_mcp_tools
from models import SearchRequest


def build_graph(tools: list):
    """Build and compile the LangGraph agent graph."""
    graph = StateGraph(AgentState)

    # Bind MCP tools to research node
    research_with_tools = partial(research_node, tools=tools)

    # Add nodes
    graph.add_node("plan",     plan_node)
    graph.add_node("research", research_with_tools)
    graph.add_node("extract",  extract_node)
    graph.add_node("evaluate", evaluate_node)
    graph.add_node("finalize", finalize_node)

    # Edges
    graph.set_entry_point("plan")
    graph.add_edge("plan",     "research")
    graph.add_edge("research", "extract")
    graph.add_edge("extract",  "evaluate")
    graph.add_conditional_edges(
        "evaluate",
        should_continue,
        {"research": "research", "finalize": "finalize"},
    )
    graph.add_edge("finalize", END)

    return graph.compile()


@traceable(name="lead_gen_agent_run")
async def run_agent(req: SearchRequest) -> AsyncGenerator[dict, None]:
    """
    Run the LangGraph lead gen agent and stream SSE events.
    Each graph step emits events that are yielded to the SSE stream.
    """
    # Load MCP tools (Tavily search via MCP stdio)
    tools = await get_mcp_tools()

    # Build graph
    app = build_graph(tools)

    # Initial state
    initial_state: AgentState = {
        "messages":      [],
        "industry":      req.industry,
        "job_title":     req.job_title,
        "location":      req.location or "",
        "company_size":  req.company_size or "",
        "keywords":      req.keywords or "",
        "num_leads":     req.num_leads,
        "max_iterations": req.max_iterations,
        "leads":         [],
        "queries_used":  [],
        "iteration":     0,
        "raw_results":   [],
        "status":        "running",
        "events":        [],
    }

    # Track which events we've already emitted
    emitted_count = 0

    # Stream graph execution step by step
    async for state in app.astream(initial_state, stream_mode="values"):
        events: list[dict] = state.get("events", [])

        # Emit any new events since last step
        new_events = events[emitted_count:]
        for event in new_events:
            yield event
            emitted_count += 1

        # Small delay so SSE doesn't flood
        await asyncio.sleep(0.05)
