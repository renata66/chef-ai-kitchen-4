# Chef AI — PRD

## Original Problem Statement
Chef AI — professional kitchen assistant for chefs/caterers (Verona family bottega since 1935). Digitizes transmission of family recipes as professional **technical sheets**, creates new ones with AI, readable by a multilingual brigade. UNESCO 2025 hook. Rules engine for chef credibility. 15 languages, demo mode (no login).

## Architecture
- **Frontend**: Expo/React Native (expo-router stack). Fonts Playfair Display + DM Sans. Warm parchment/terracotta/olive palette. expo-print for PDF. `+html.tsx` sets site-wide title/OG.
- **Backend**: FastAPI + MongoDB. Claude Sonnet 4.6 via Emergent LLM key. Async job pattern (`POST` returns job_id → poll `GET /api/sheet/job/{id}`) for generation/translation/allergen (each ~55s, exceeds proxy timeout if sync).
- **Rules engine (7)**: buffet -30/40%, banqueting>10 sous-vide+D-1/D-Day, non-linear scaling warning, food-cost targets by context, buffet holding limits, off-site=transportable equipment, **rule 7 = ready-to-use professional ingredient formats (frozen/HoReCa/quarta gamma)**.

## Implemented
### Phase 1 (2026-07-08)
- Landing, Generator, Sheet View (live re-scale, editable costs, translate, print).

### Phase 2 (2026-07-08)
- **Bug fixes**: ingredient name column wrap (root cause: web `<input>` default width blew out row — fixed with explicit widths); covers as editable numeric input (min 1 / max 2000) in Generator + Sheet re-scale; Context segmented "Off-site catering" fits; browser tab title = "Chef AI" (app.json name). All verified by testing_agent.
- **Recipe Book** (`/book`): Family recipes (6 seeded, heritage badge) + New creations (local storage) with search + duplicate.
- **Event Mode** (`/event`): multi-select sheets + covers → consolidated shopping list, equipment checklist, D-1/D-Day timeline, total cost, print.
- **Allergen Checker** (`/allergen`): paste menu → per-dish EU allergens + cross-contamination + printable matrix + disclaimer.
- **15-language UI** with browser detection + header selector; landing/generator fully translated incl. Italian & Arabic; **RTL** applied on web (`html dir`) + text alignment.
- **Share links** (`POST /api/share` + `GET /api/share/{id}` server-rendered HTML with OG/twitter meta, RTL-aware) — one-tap share of the currently-displayed (translated) sheet.
- **Site-wide OG** metadata (landing + shared sheets). Landing footer with contest credit.
- Rule 7 added; 6 demo sheets regenerated (verified: "Peas, frozen").

## Known limitation
- **Emergent LLM key budget exhausted** (cap reached, max ~1.4). New custom generation, on-demand translation, and allergen checks return errors until topped up (Profile → Universal Key → Add Balance). Cached demo sheets + all non-LLM flows work.

## Backlog
- **P1**: Email login + persistent server-side recipe book (currently New creations are device-local).
- **P2**: Full story/UNESCO translation for the remaining 12 languages (currently EN fallback for those; hero title + tagline done for all 15; IT/AR fully done).
- **P2**: Native RTL layout mirroring (I18nManager) beyond text alignment.
- **P2**: Add job timeout to run_generate_job so stuck jobs error out.

## Next Tasks
Top up LLM key, then validate custom generation + translation + allergen checker end-to-end; add email login + saved recipe book.
