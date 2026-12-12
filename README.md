# Build Day Agent

Claude (Messages API, tool use) + Tavily live search, FastAPI backend, React/TypeScript frontend.

## Setup
```bash
cp .env.example .env            # add ANTHROPIC_API_KEY and TAVILY_API_KEY
cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
cd ../frontend && npm install
```

## Run (two terminals)
```bash
cd backend  && .venv/bin/uvicorn app.main:app --reload --port 8000
cd frontend && npm run dev      # http://localhost:5173
```
Check `http://localhost:8000/api/health` — both `*_key_set` should be `true`.

## Test (offline, no credits)
```bash
cd backend && ANTHROPIC_API_KEY=test .venv/bin/python -m pytest -q
```
