"""Tavily Research (a multi-step cited report) and an Entity profile of one organization.

Research runs on Tavily's side: we start it, then the browser polls, so no request stays open long.
"""

import asyncio
from typing import Any

from .tools import _client


def _sources(items: list[dict[str, Any]] | None) -> list[dict[str, str]]:
    return [{"url": s.get("url", ""), "title": s.get("title", "")[:160]} for s in (items or [])[:12] if s.get("url")]


async def start_research(topic: str) -> str:
    data = await asyncio.to_thread(lambda: _client().research(input=topic, model="mini"))
    return data["request_id"]


async def research_status(request_id: str) -> dict[str, Any]:
    data = await asyncio.to_thread(lambda: _client().get_research(request_id))
    content = data.get("content")
    return {
        "status": data.get("status", "pending"),
        "content": content if isinstance(content, str) else "",
        "sources": _sources(data.get("sources")),
    }


async def profile(name: str, place: str) -> dict[str, Any]:
    query = f"{name} {place}: who they are, what they handle, hours, official contact"
    data = await asyncio.to_thread(
        lambda: _client().search(query=query, search_depth="advanced", include_answer="advanced", max_results=5)
    )
    return {"content": data.get("answer") or "", "sources": _sources(data.get("results"))}
