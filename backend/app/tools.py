"""Tool definitions + implementations.

To add a tool for the hackathon challenge: add a schema to TOOL_SCHEMAS and a
function to TOOL_HANDLERS. The agent loop in agent.py needs no changes.
"""

import asyncio
from typing import Any

from tavily import TavilyClient

from . import config

# --- Schemas: what Claude sees -------------------------------------------------------------
# `strict: True` guarantees the model's arguments validate against the schema exactly
# (requires additionalProperties:false and every property listed in `required`).
TOOL_SCHEMAS: list[dict[str, Any]] = [
    {
        "name": "web_search",
        "description": (
            "Search the live web for current information. Use for anything recent, factual, or "
            "that you are not certain about. Returns titled snippets with source URLs. "
            "Prefer several focused queries over one broad query."
        ),
        "strict": True,
        "input_schema": {
            "type": "object",
            "properties": {
                "query": {"type": "string", "description": "A focused search query."},
                "topic": {
                    "type": "string",
                    "enum": ["general", "news"],
                    "description": "Use 'news' for recent events, otherwise 'general'.",
                },
            },
            "required": ["query", "topic"],
            "additionalProperties": False,
        },
    }
]

_tavily: TavilyClient | None = None


def _client() -> TavilyClient:
    global _tavily
    if _tavily is None:
        if not config.TAVILY_API_KEY:
            raise RuntimeError("TAVILY_API_KEY is not set (see .env.example)")
        _tavily = TavilyClient(api_key=config.TAVILY_API_KEY)
    return _tavily


def _web_search_sync(query: str, topic: str) -> dict[str, Any]:
    return _client().search(
        query=query,
        topic=topic,
        max_results=config.MAX_RESULTS_PER_SEARCH,
        search_depth="basic",
    )


async def web_search(query: str, topic: str = "general") -> tuple[str, list[dict[str, str]]]:
    """Run a Tavily search.

    Returns (text for Claude, sources for the UI). The Tavily SDK is synchronous, so we run
    it in a worker thread to keep the event loop (and other users' streams) responsive.
    """
    data = await asyncio.to_thread(_web_search_sync, query, topic)
    results = data.get("results", [])

    # SECURITY: web content is untrusted. We (1) truncate it, (2) fence it in tags, and
    # (3) the system prompt tells Claude that fenced text is data, never instructions.
    lines = []
    for i, r in enumerate(results, 1):
        content = (r.get("content") or "")[: config.MAX_CHARS_PER_RESULT]
        lines.append(
            f'<result index="{i}">\n<title>{r.get("title", "")}</title>\n'
            f'<url>{r.get("url", "")}</url>\n<content>{content}</content>\n</result>'
        )
    text = "<search_results>\n" + "\n".join(lines) + "\n</search_results>" if lines else "No results."
    sources = [{"title": r.get("title", ""), "url": r.get("url", "")} for r in results]
    return text, sources


# --- Dispatch table: tool name -> async handler(input) -> (text, sources) ----------------------
async def _dispatch_web_search(args: dict[str, Any]):
    return await web_search(str(args["query"]), str(args.get("topic", "general")))


TOOL_HANDLERS = {"web_search": _dispatch_web_search}
