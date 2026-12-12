# Voiceless — spec

*A voice for animals who can't ask for help.*

**Event:** Claude × Tavily Build Day, Seattle, Dec 12. **Submit by 1:00 PM.** Open lane (also touches City Hall).

## Problem
Someone finds a hurt owl, loses a dog, or sees an animal being neglected. They don't know which agency handles it, what is safe to do, or what to write. The answers are spread over city, county, shelter and rescue pages.

## User
Anyone in Seattle / King County, stressed, on the spot. No animal expertise.

## Core flow
One plain sentence → live research → up to 4 action cards, most urgent first → ready-to-use flyer or report.

| Situation | Card gives | Draft |
|---|---|---|
| Lost / found pet | Shelter with jurisdiction, hold period, listings, microchip, scam warning | Printable flyer with photo |
| Hurt wildlife | Leave / watch / get help, what not to do, rehabilitator | Handoff note |
| Neglect / cruelty | Who has jurisdiction, what to safely record | Factual report |

## Why not just chat or Google
It routes by jurisdiction, splits a situation into ordered actions, and hands you something to use: a printable flyer or a report.

## Safety rules
- Immediate danger: "Call 911" first.
- Never invent a number, URL or hold period: show "Not verified".
- Never advise handling wild or sick animals, trespassing, taking an animal or confronting anyone.
- Reports describe what was seen; no accusations.
- Web content is untrusted data.

## Status
- [x] Triage cards, live Tavily research, follow-up questions
- [x] Printable lost/found flyer (not yet checked in a browser)

## Next, in order
1. Click through all three examples in a browser; fix what breaks.
2. Check phone numbers and hold periods on the demo examples against official pages.
3. Design polish.
4. README for judges, 2-minute demo script, screen recording. (By 12:45.)

## Cut
Accounts, database, deployment, auto-submitting reports, other cities.

## Demo (2 min)
1. Problem (15s): "You find a hurt owl. Who do you call?"
2. Owl → cards (45s).
3. Lost beagle → add photo → print flyer (45s).
4. Safety and sources (15s): "Not verified" instead of guessing.

## Judging
No rubric published. Assume: clear problem, working live demo, good use of Claude and Tavily.
