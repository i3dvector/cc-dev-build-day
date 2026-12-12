"""Central config. Everything tunable lives in .env (repo root), never in code."""

import os
from pathlib import Path

from dotenv import load_dotenv

# .env sits at the repo root, one level above backend/.
load_dotenv(Path(__file__).resolve().parents[2] / ".env")

# Credentials: the Anthropic SDK reads ANTHROPIC_API_KEY itself, so we never pass it around.
TAVILY_API_KEY = os.getenv("TAVILY_API_KEY", "")

# Model + behaviour knobs.
MODEL = os.getenv("CLAUDE_MODEL", "claude-sonnet-5-5")
EFFORT = os.getenv("CLAUDE_EFFORT", "medium")  # low | medium | high | xhigh | max
MAX_OUTPUT_TOKENS = int(os.getenv("MAX_OUTPUT_TOKENS", "16000"))

# Safety rails for the agent loop.
MAX_TURNS = int(os.getenv("MAX_TURNS", "8"))  # model<->tool round trips per request
MAX_RESULTS_PER_SEARCH = int(os.getenv("MAX_RESULTS_PER_SEARCH", "5"))
MAX_CHARS_PER_RESULT = int(os.getenv("MAX_CHARS_PER_RESULT", "1500"))

# Bounds for the deep-research tools (extract / crawl).
EXTRACT_MAX_URLS = int(os.getenv("EXTRACT_MAX_URLS", "5"))  # pages read per web_extract call
EXTRACT_MAX_CHARS = int(os.getenv("EXTRACT_MAX_CHARS", "8000"))  # per page read by extract/crawl
CRAWL_MAX_PAGES = int(os.getenv("CRAWL_MAX_PAGES", "5"))    # pages per web_crawl call

# Server-side refusal fallback (recommended for claude-opus-5-5). Turn off if the API rejects it.
# Haiku has no server-side refusal fallback, so only send it for models that do.
ENABLE_FALLBACKS = os.getenv("ENABLE_FALLBACKS", "true").lower() == "true" and "haiku" not in MODEL

# Browser origins allowed to call the API (the Vite dev server).
CORS_ORIGINS = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if o.strip()
]
