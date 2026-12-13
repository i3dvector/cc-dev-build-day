"""Tool definitions + implementations.

To add a tool for the hackathon challenge: add a schema to TOOL_SCHEMAS and a
function to TOOL_HANDLERS. The agent loop in agent.py needs no changes.

Three tools, forming a research pipeline:
    web_search  -> find candidate pages (titles + snippets + URLs)
    web_extract -> read the FULL content of specific pages (deep read)
    web_crawl   -> walk a whole site from a starting URL (explore a domain)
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
    },
    {
        "name": "web_extract",
        "description": (
            "Read the full text of one or more specific web pages (markdown). Use AFTER web_search "
            "when a snippet is not enough and you need the complete article, docs, or page content. "
            "Pass the exact URLs returned by search. Far richer than a search snippet."
        ),
        "strict": True,
        "input_schema": {
            "type": "object",
            "properties": {
                "urls": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Absolute http(s) URLs to read (usually from web_search results).",
                },
                "focus": {
                    "type": "string",
                    "description": "Optional: what to focus the extraction on (a question or topic).",
                },
            },
            "required": ["urls"],
            "additionalProperties": False,
        },
    },
    {
        "name": "web_crawl",
        "description": (
            "Explore a website by crawling from a starting URL: follows links and returns content "
            "from several pages. Use when you need to understand or survey a whole site, docs, or "
            "company/domain rather than a single page."
        ),
        "strict": True,
        "input_schema": {
            "type": "object",
            "properties": {
                "url": {"type": "string", "description": "Starting http(s) URL of the site to explore."},
                "goal": {
                    "type": "string",
                    "description": "Optional: what to look for while crawling (steers which pages matter).",
                },
            },
            "required": ["url"],
            "additionalProperties": False,
        },
    },
    {
        "name": "web_map",
        "description": (
            "List the page URLs of one website. Use on an agency's site to find the exact online report, "
            "lost-pet or complaint form when search did not give you that link."
        ),
        "strict": True,
        "input_schema": {
            "type": "object",
            "properties": {
                "url": {"type": "string", "description": "The agency website or section to map."},
                "goal": {"type": "string", "description": "The page you are looking for."},
            },
            "required": ["url", "goal"],
            "additionalProperties": False,
        },
    },
    {
        "name": "action_card",
        "description": (
            "Show the user one action card for ONE distinct problem. Call once per problem, most urgent "
            "first, after researching. Only use contacts and URLs that appeared in tool results."
        ),
        "strict": True,
        "input_schema": {
            "type": "object",
            "properties": {
                "urgency": {"type": "string", "enum": ["emergency", "today", "routine"]},
                "problem": {"type": "string", "description": "Short title of this problem."},
                "agency": {"type": "string", "description": "Who owns it."},
                "phone": {"type": "string", "description": "One verified phone number, digits and dashes only. Empty string if none."},
                "email": {"type": "string", "description": "One verified email address. Empty string if none."},
                "address": {"type": "string", "description": "Street address of this shelter, clinic or rehabilitator as shown in tool results, so it can be mapped. Plain address only, no notes. Empty string only if it has no place to visit."},
                "source_url": {"type": "string", "description": "Page the contact came from."},
                "steps": {"type": "array", "items": {"type": "string"}, "description": "3-6 short imperative steps, under 15 words each, in order."},
                "warning": {"type": "string", "description": "The one most important thing NOT to do. Empty string if none."},
                "report_draft": {"type": "string", "description": "Ready-to-send report in the user's voice. [brackets] for unknowns."},
            },
            "required": ["urgency", "problem", "agency", "phone", "email", "address", "source_url", "steps", "warning", "report_draft"],
            "additionalProperties": False,
        },
    },
]

_tavily: TavilyClient | None = None


def _client() -> TavilyClient:
    global _tavily
    if _tavily is None:
        if not config.TAVILY_API_KEY:
            raise RuntimeError("TAVILY_API_KEY is not set (see .env.example)")
        _tavily = TavilyClient(api_key=config.TAVILY_API_KEY)
    return _tavily


def _fence(title: str, url: str, content: str, index: int, cap: int) -> str:
    """Fence one page of untrusted web content in tags, truncated to `cap` chars."""
    # Escape angle brackets so page text cannot close our tags and pose as trusted text.
    title, content = (s.replace("<", "&lt;").replace(">", "&gt;") for s in (title, content[:cap]))
    url = url.replace("<", "%3C").replace(">", "%3E")
    return (
        f'<result index="{index}">\n<title>{title}</title>\n'
        f'<url>{url}</url>\n<content>{content}</content>\n</result>'
    )


# --- web_search -----------------------------------------------------------------------------
def _web_search_sync(query: str, topic: str) -> dict[str, Any]:
    return _client().search(
        query=query,
        topic=topic,
        max_results=config.MAX_RESULTS_PER_SEARCH,
        search_depth="basic",
        exclude_domains=["quora.com", "reddit.com", "pinterest.com"],
    )


async def web_search(query: str, topic: str = "general") -> tuple[str, list[dict[str, str]]]:
    """Run a Tavily search. Returns (text for Claude, sources for the UI).

    The Tavily SDK is synchronous, so we run it in a worker thread to keep the
    event loop (and other users' streams) responsive.
    """
    data = await asyncio.to_thread(_web_search_sync, query, topic)
    results = data.get("results", [])

    # SECURITY: web content is untrusted. We (1) truncate it, (2) fence it in tags, and
    # (3) the system prompt tells Claude that fenced text is data, never instructions.
    lines = [
        _fence(r.get("title", ""), r.get("url", ""), r.get("content") or "", i, config.MAX_CHARS_PER_RESULT)
        for i, r in enumerate(results, 1)
    ]
    text = "<search_results>\n" + "\n".join(lines) + "\n</search_results>" if lines else "No results."
    sources = [{"title": r.get("title", ""), "url": r.get("url", "")} for r in results]
    return text, sources


# --- web_extract ----------------------------------------------------------------------------
def _web_extract_sync(urls: list[str], focus: str | None) -> dict[str, Any]:
    return _client().extract(
        urls=urls[: config.EXTRACT_MAX_URLS],
        format="markdown",
        extract_depth="basic",
        query=focus or None,
    )


async def web_extract(urls: list[str], focus: str = "") -> tuple[str, list[dict[str, str]]]:
    """Read the full content of specific pages. Returns (text for Claude, sources for the UI)."""
    clean = [u for u in urls if isinstance(u, str) and u.strip()][: config.EXTRACT_MAX_URLS]
    if not clean:
        return "No URLs provided.", []
    data = await asyncio.to_thread(_web_extract_sync, clean, focus.strip() or None)
    results = data.get("results", [])

    lines = [
        _fence(r.get("title", "") or r.get("url", ""), r.get("url", ""), r.get("raw_content") or r.get("content") or "", i, config.EXTRACT_MAX_CHARS)
        for i, r in enumerate(results, 1)
    ]
    failed = data.get("failed_results", [])
    if failed:
        lines.append(f'<failed>{len(failed)} URL(s) could not be read.</failed>')
    text = "<extracted_content>\n" + "\n".join(lines) + "\n</extracted_content>" if lines else "No content extracted."
    sources = [{"title": r.get("title", "") or r.get("url", ""), "url": r.get("url", "")} for r in results]
    return text, sources


# --- web_crawl ------------------------------------------------------------------------------
def _web_crawl_sync(url: str, goal: str | None) -> dict[str, Any]:
    return _client().crawl(
        url=url,
        limit=config.CRAWL_MAX_PAGES,
        instructions=goal or None,
        extract_depth="basic",
        format="markdown",
    )


async def web_crawl(url: str, goal: str = "") -> tuple[str, list[dict[str, str]]]:
    """Crawl a site from a starting URL. Returns (text for Claude, sources for the UI)."""
    url = url.strip()
    if not url:
        return "No starting URL provided.", []
    data = await asyncio.to_thread(_web_crawl_sync, url, goal.strip() or None)
    results = data.get("results", [])

    lines = [
        _fence(r.get("title", "") or r.get("url", ""), r.get("url", ""), r.get("raw_content") or r.get("content") or "", i, config.EXTRACT_MAX_CHARS)
        for i, r in enumerate(results, 1)
    ]
    text = "<crawled_pages>\n" + "\n".join(lines) + "\n</crawled_pages>" if lines else "No pages crawled."
    sources = [{"title": r.get("title", "") or r.get("url", ""), "url": r.get("url", "")} for r in results]
    return text, sources


# --- Dispatch table: tool name -> async handler(input) -> (text, sources) ----------------------
async def _dispatch_web_search(args: dict[str, Any]):
    return await web_search(str(args["query"]), str(args.get("topic", "general")))


async def _dispatch_web_extract(args: dict[str, Any]):
    raw = args.get("urls", [])
    urls = [str(u) for u in raw] if isinstance(raw, list) else [str(raw)]
    return await web_extract(urls, str(args.get("focus", "")))


async def _dispatch_web_crawl(args: dict[str, Any]):
    return await web_crawl(str(args["url"]), str(args.get("goal", "")))


async def web_map(url: str, goal: str = "") -> tuple[str, list[dict[str, str]]]:
    """List a site's pages with Tavily Map."""
    data = await asyncio.to_thread(lambda: _client().map(url=url, instructions=goal or None, limit=20))
    links = [u for u in data.get("results", []) if isinstance(u, str)][:20]
    body = "\n".join(u.replace("<", "%3C").replace(">", "%3E") for u in links)
    text = f"<search_results>\n{body}\n</search_results>" if links else "No pages found."
    return text, [{"title": u, "url": u} for u in links[:5]]


async def _dispatch_web_map(args: dict[str, Any]):
    return await web_map(str(args["url"]), str(args.get("goal", "")))


async def _dispatch_action_card(args: dict[str, Any]):
    return "Card shown to the user.", []


TOOL_HANDLERS = {
    "action_card": _dispatch_action_card,
    "web_map": _dispatch_web_map,
    "web_search": _dispatch_web_search,
    "web_extract": _dispatch_web_extract,
    "web_crawl": _dispatch_web_crawl,
}