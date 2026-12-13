"""Per-visitor rate limit, held in memory.

On serverless each instance counts separately and forgets on restart, so this only slows abuse.
The hard limits are the Vercel firewall rule and the spend limit on the API key.
"""

import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request

_hits: dict[str, deque[float]] = defaultdict(deque)
DAY = 86_400


def check(key: str, per_minute: int, per_day: int, now: float | None = None) -> bool:
    """Record one request. False if this key is over either limit."""
    now = time.time() if now is None else now
    hits = _hits[key]
    while hits and now - hits[0] > DAY:
        hits.popleft()
    if len(hits) >= per_day or sum(now - t < 60 for t in hits) >= per_minute:
        return False
    hits.append(now)
    return True


def limit(bucket: str, per_minute: int, per_day: int):
    """FastAPI dependency. Vercel sets x-real-ip itself, so visitors cannot spoof it there."""

    def dependency(request: Request) -> None:
        ip = request.headers.get("x-real-ip") or (request.client.host if request.client else "unknown")
        if not check(f"{bucket}:{ip}", per_minute, per_day):
            raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")

    return dependency
