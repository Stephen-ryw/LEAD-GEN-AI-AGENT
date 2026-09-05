import os
import asyncio
from functools import lru_cache
from langchain_mcp_adapters.client import MultiServerMCPClient
from langchain_core.tools import BaseTool


async def get_mcp_tools() -> list[BaseTool]:
    """
    Initialize MCP client and return LangChain-compatible tools.
    Uses Tavily MCP server via stdio transport.
    Falls back to empty list if MCP unavailable.
    """
    tavily_key = os.getenv("TAVILY_API_KEY", "")
    if not tavily_key:
        print("Warning: TAVILY_API_KEY not set — MCP search unavailable")
        return []

    try:
        client = MultiServerMCPClient(
            {
                "tavily": {
                    "command": "npx",
                    "args": ["-y", "tavily-mcp@0.1.2"],
                    "env": {
                        "TAVILY_API_KEY": tavily_key,
                    },
                    "transport": "stdio",
                }
            }
        )
        tools = await client.get_tools()
        print(f"MCP loaded {len(tools)} tools: {[t.name for t in tools]}")
        return tools
    except Exception as e:
        print(f"MCP init failed: {e} — falling back to no search tools")
        return []
