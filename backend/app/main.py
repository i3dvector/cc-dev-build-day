"""FastAPI app: one streaming chat endpoint + a health check.

Run:  cd backend && .venv/bin/uvicorn app.main:app --reload --port 8000
"""

import json
import logging
import os
from collections.abc import AsyncIterator
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, Path
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, model_validator

from . import config
from .agent import run_agent
from .deep import profile, research_status, start_research
from .ratelimit import limit
from .watch import find_posts

logging.basicConfig(level=logging.INFO)

app = FastAPI(title="Build Day Agent")

# CORS: only the frontend origin(s) may call this API from a browser. Never use "*" with credentials.
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=12000)


class ChatRequest(BaseModel):
    # Bounded input: protects your credits from a runaway or malicious client.
    messages: list[ChatMessage] = Field(min_length=1, max_length=12)

    @model_validator(mode="after")
    def total_size(self):
        if sum(len(m.content) for m in self.messages) > 50_000:
            raise ValueError("conversation too long")
        return self


@app.get("/api/health")
def health():
    """Booleans only - never echo key material."""
    return {
        "ok": True,
        "model": config.MODEL,
        "anthropic_key_set": bool(os.getenv("ANTHROPIC_API_KEY")),
        "tavily_key_set": bool(config.TAVILY_API_KEY),
    }


class WatchRequest(BaseModel):
    animal: str = Field(min_length=1, max_length=30)
    breed: str = Field(default="", max_length=60)
    area: str = Field(min_length=2, max_length=120)


@app.post("/api/watch", dependencies=[Depends(limit("watch", per_minute=5, per_day=30))])
async def watch(req: WatchRequest):
    try:
        return {"results": await find_posts(req.animal, req.breed, req.area)}
    except Exception:
        logging.getLogger("watch").exception("watch failed")
        raise HTTPException(status_code=502, detail="Search is unavailable right now.")


class ResearchRequest(BaseModel):
    topic: str = Field(min_length=5, max_length=600)


class EntityRequest(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    place: str = Field(default="", max_length=80)


async def _tavily_call(job):
    try:
        return await job
    except Exception:
        logging.getLogger("deep").exception("tavily call failed")
        raise HTTPException(status_code=502, detail="Tavily is unavailable right now.")


@app.post("/api/research", dependencies=[Depends(limit("research", per_minute=5, per_day=30))])
async def research(req: ResearchRequest):
    return {"id": await _tavily_call(start_research(req.topic))}


@app.get("/api/research/{request_id}")
async def research_result(request_id: str = Path(pattern=r"^[A-Za-z0-9-]{8,64}$")):
    return await _tavily_call(research_status(request_id))


@app.post("/api/entity", dependencies=[Depends(limit("entity", per_minute=5, per_day=30))])
async def entity(req: EntityRequest):
    return await _tavily_call(profile(req.name, req.place))


async def _sse(req: ChatRequest) -> AsyncIterator[str]:
    history = [m.model_dump() for m in req.messages]
    async for event in run_agent(history):
        yield f"data: {json.dumps(event)}\n\n"


@app.post("/api/chat", dependencies=[Depends(limit("chat", per_minute=10, per_day=60))])
async def chat(req: ChatRequest):
    # text/event-stream = Server-Sent Events. X-Accel-Buffering stops nginx-style proxies buffering the stream.
    return StreamingResponse(
        _sse(req),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
