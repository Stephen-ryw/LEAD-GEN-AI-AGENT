from typing import TypedDict, Annotated
from langchain_core.messages import BaseMessage
from langgraph.graph.message import add_messages


class AgentState(TypedDict):
    # LangChain message history (append-only via add_messages reducer)
    messages: Annotated[list[BaseMessage], add_messages]

    # Search parameters
    industry:     str
    job_title:    str
    location:     str
    company_size: str
    keywords:     str
    num_leads:    int
    max_iterations: int

    # Agent state
    leads:             list[dict]    # accumulated structured leads
    queries_used:      list[str]     # prevent duplicate queries
    iteration:         int           # current loop count
    raw_results:       list[str]     # raw search result text per iteration
    status:            str           # running | done | error

    # SSE event queue (list used as append-only log)
    events: list[dict]
