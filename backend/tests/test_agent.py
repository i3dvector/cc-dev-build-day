"""Offline tests for the agent loop using a scripted fake Claude. No API keys or credits needed."""

import asyncio
from types import SimpleNamespace as NS

import anthropic
import httpx2

from app import agent, config


class FakeStream:
    def __init__(self, text_events, final):
        self._events, self._final = text_events, final

    async def __aenter__(self):
        return self

    async def __aexit__(self, *a):
        return False

    def __aiter__(self):
        async def gen():
            for t in self._events:
                yield NS(type="text", text=t)

        return gen()

    async def get_final_message(self):
        return self._final


def usage():
    return NS(input_tokens=10, output_tokens=5)


def install_fake(monkeypatch, scripted):
    """scripted: list of (text_chunks, final_message); also records the messages each call received."""
    calls = []

    def stream(**kwargs):
        calls.append([dict(m) if isinstance(m, dict) else m for m in kwargs["messages"]])
        return FakeStream(*scripted[len(calls) - 1])

    monkeypatch.setattr(agent, "client", NS(beta=NS(messages=NS(stream=stream))))
    return calls


def collect(history):
    async def go():
        return [e async for e in agent.run_agent(history)]

    return asyncio.run(go())


def test_tool_round_trip(monkeypatch):
    tool_use = NS(type="tool_use", id="tu_1", name="web_search", input={"query": "x", "topic": "general"})
    scripted = [
        ([], NS(stop_reason="tool_use", content=[tool_use], usage=usage())),
        (["Answer ", "done"], NS(stop_reason="end_turn", content=[NS(type="text", text="Answer done")], usage=usage())),
    ]
    calls = install_fake(monkeypatch, scripted)

    async def fake_search(args):
        return "<search_results>...</search_results>", [{"title": "T", "url": "https://e.com"}]

    monkeypatch.setitem(agent.TOOL_HANDLERS, "web_search", fake_search)

    events = collect([{"role": "user", "content": "hi"}])
    types = [e["type"] for e in events]
    assert types == ["tool_start", "sources", "text", "text", "done"]
    assert events[-1]["usage"]["searches"] == 1

    # Second request must contain the assistant turn AND one user message with the tool_result.
    second = calls[1]
    assert second[-1]["role"] == "user"
    assert second[-1]["content"][0]["tool_use_id"] == "tu_1"


def test_tool_failure_is_reported_to_model_not_fatal(monkeypatch):
    tool_use = NS(type="tool_use", id="tu_1", name="web_search", input={"query": "x", "topic": "general"})
    scripted = [
        ([], NS(stop_reason="tool_use", content=[tool_use], usage=usage())),
        (["ok"], NS(stop_reason="end_turn", content=[], usage=usage())),
    ]
    calls = install_fake(monkeypatch, scripted)

    async def boom(args):
        raise RuntimeError("tavily down")

    monkeypatch.setitem(agent.TOOL_HANDLERS, "web_search", boom)
    events = collect([{"role": "user", "content": "hi"}])
    assert events[-1]["type"] == "done"
    assert calls[1][-1]["content"][0]["is_error"] is True


def test_turn_cap_stops_runaway_loop(monkeypatch):
    monkeypatch.setattr(config, "MAX_TURNS", 2)
    tool_use = NS(type="tool_use", id="tu_1", name="web_search", input={"query": "x", "topic": "general"})
    loop_turn = ([], NS(stop_reason="tool_use", content=[tool_use], usage=usage()))
    install_fake(monkeypatch, [loop_turn] * 5)

    async def ok(args):
        return "r", []

    monkeypatch.setitem(agent.TOOL_HANDLERS, "web_search", ok)
    events = collect([{"role": "user", "content": "hi"}])
    assert events[-1]["type"] == "error" and "Stopped after 2" in events[-1]["message"]


def test_refusal_is_surfaced(monkeypatch):
    install_fake(monkeypatch, [([], NS(stop_reason="refusal", content=[], usage=usage()))])
    events = collect([{"role": "user", "content": "hi"}])
    assert events[-1] == {"type": "error", "message": "The model declined this request."}


def test_auth_error_maps_to_friendly_message(monkeypatch):
    def stream(**kwargs):
        req = httpx2.Request("POST", "https://api.anthropic.com/v1/messages")
        raise anthropic.AuthenticationError("bad", response=httpx2.Response(401, request=req), body=None)

    monkeypatch.setattr(agent, "client", NS(beta=NS(messages=NS(stream=stream))))
    events = collect([{"role": "user", "content": "hi"}])
    assert "authentication failed" in events[-1]["message"]
