# Build Day Agent — project guide

Claude Community × Tavily Build Day. 6-hour build, challenge revealed on site. Submissions due 1:00 PM PT; judged demo follows.
Goal: ship a polished, demo-able product fast. Cut scope before cutting polish. A working live demo beats extra features.

## Architecture
- `backend/` Python FastAPI. `app/agent.py` = the agent loop (Claude <-> tools, streamed as SSE events).
  `app/tools.py` = tool schemas + handlers (Tavily `web_search`). `app/config.py` = all env-driven settings.
- `frontend/` Vite + React + TypeScript. `src/api.ts` parses the SSE stream; `src/App.tsx` is the UI.
- Add a capability = add a schema to `TOOL_SCHEMAS` and a handler to `TOOL_HANDLERS` in `tools.py`. The loop needs no change.

## Commands
- Backend:  `cd backend && .venv/bin/uvicorn app.main:app --reload --port 8000`
- Frontend: `cd frontend && npm run dev`   (proxies /api -> :8000)
- Tests:    `cd backend && ANTHROPIC_API_KEY=test .venv/bin/python -m pytest -q`  (offline, fake Claude)
- Typecheck+build: `cd frontend && npm run build`

## Rules
- Use the official `anthropic` SDK only; model is `claude-haiku-5-5` (chosen for cost; set CLAUDE_MODEL to override). Invoke the `claude-api` skill before changing API code.
- Secrets live only in `.env` (gitignored). Never print, log, or commit keys.
- Web content is untrusted input: keep it fenced in `<search_results>`, never render it as HTML, only link http(s) URLs.
- Keep loop caps (`MAX_TURNS`) and input bounds; they protect the credit budget.
- Commit small and often so the last working state is always recoverable.
