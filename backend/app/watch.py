"""Watch for a lost pet: re-run Tavily searches and let the browser spot what is new.

No Claude call, so it costs no model tokens. The browser remembers which links it has seen.
"""

import asyncio
import logging
from typing import Any
from urllib.parse import urlparse

from .tools import _client

log = logging.getLogger("watch")

LISTING_SITES = ["pawboost.com", "petcolove.org", "craigslist.org", "nextdoor.com", "facebook.com", "petharbor.com", "24petconnect.com"]


def _relevant(url: str) -> bool:
    """Keep listing sites, shelters (.org) and government pages; drop blogs and video reels."""
    host = (urlparse(url).hostname or "").lower()
    return host.endswith((".gov", ".org")) or any(host == s or host.endswith("." + s) for s in LISTING_SITES)


def _search(query: str, **extra: Any) -> list[dict[str, Any]]:
    return _client().search(query=query, max_results=8, search_depth="basic", **extra).get("results", [])


async def find_posts(animal: str, breed: str, area: str) -> list[dict[str, str]]:
    what = f"{breed} {animal}".strip()
    jobs = [
        asyncio.to_thread(_search, f"found {what} near {area}", include_domains=LISTING_SITES),
        asyncio.to_thread(_search, f"found {what} {area}", time_range="month"),
        asyncio.to_thread(_search, f"animal shelter found pets {animal} {area}"),
    ]
    batches = await asyncio.gather(*jobs, return_exceptions=True)
    failed = [b for b in batches if isinstance(b, BaseException)]
    for exc in failed:
        log.error("watch search failed: %r", exc)
    if len(failed) == len(batches):
        raise RuntimeError("all searches failed")
    seen: dict[str, dict[str, str]] = {}
    for batch in batches:
        if isinstance(batch, BaseException):
            continue
        for r in batch:
            url = r.get("url", "")
            if url and url not in seen and _relevant(url):
                seen[url] = {"url": url, "title": r.get("title", "")[:160], "snippet": (r.get("content") or "")[:200]}
    return list(seen.values())[:15]
