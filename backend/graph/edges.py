from graph.state import AgentState


def should_continue(state: AgentState) -> str:
    """Route from evaluate_node: loop back to research or finish."""
    if state.get("status") == "done":
        return "finalize"
    return "research"
