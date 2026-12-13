# Voiceless

**A voice for animals who can't ask for help.**

![Voiceless home page: choose a lost pet, hurt wildlife or a concern](docs/screenshot.png)

🥈 **2nd place** at the [Claude × Tavily Build Day](https://luma.com/claude-74no), Seattle

Live: https://voiceless.viirames.dev · [Demo video](https://voiceless.viirames.dev/demo.mp4)

## The problem
You find a hurt owl, your dog slips out, or you see an animal being neglected. Who handles it? What is safe to do? What do you say?
The answers are scattered across city, county, shelter and rescue pages, and they differ from place to place.

## What it does
Describe the situation in plain words. Voiceless finds the right local agency, anywhere in the US, and gives you an ordered action plan.

| Flow | You get |
|---|---|
| Lost or found pet | Shelter to contact, checklist, editable flyer with your photo, PDF, social sharing, and a saved case that flags new found-pet listings |
| Hurt wildlife | Whether to step in, what not to do, which rehabilitator to call |
| Report a concern | Who has jurisdiction, what to safely record, a factual report to send |

Each action card has call, email and directions buttons (when verified details exist), a checklist and its source link.

## How it uses Claude and Tavily
1. **Claude** (Haiku 5.5, Messages API, tool use) reads the situation and plans what to look up.
2. **Tavily** fetches the live web. Nothing is pre-written or cached.
   - **Search**: finds the right local agency
   - **Research**: writes a cited report on local rules and next steps
   - **Entity**: profiles the organization on an action card
   - **Monitor**: *Watch for my pet* re-checks listings and marks what is new
   - **Extract**: reads official pages in full to confirm details
   - **Map**: lists an agency site's pages to find the exact report form
   - **Crawl**: surveys a shelter or rescue site
3. Claude returns each action through a strict `action_card` tool, so the UI gets structured fields instead of a wall of text.
4. Results stream to the browser over Server-Sent Events.

## Responsible by design
- AI-content notice on results; every card links its source.
- The agent is instructed not to invent phone numbers, and never to advise handling wildlife or confronting anyone.
- Web content is treated as untrusted data; only http(s) links are rendered and images are never auto-loaded.
- Your photo stays in your browser. The flyer's pet name and phone fields are not sent to the server.
- Public endpoints are rate limited and request sizes are capped.
- AI can still be wrong. Check details with the source. In an emergency, call 911.

## Stack
FastAPI (Python) · React + TypeScript + Vite · Tailwind CSS + shadcn/ui · MapLibre with OpenFreeMap tiles · Vercel

## Run locally
```bash
cp .env.example .env            # add ANTHROPIC_API_KEY and TAVILY_API_KEY
cd backend && python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt
.venv/bin/uvicorn app.main:app --reload --port 8000
# second terminal
cd frontend && npm install && npm run dev      # http://localhost:5173
```
Tests (offline, no API credits): `cd backend && ANTHROPIC_API_KEY=test .venv/bin/python -m pytest -q`
