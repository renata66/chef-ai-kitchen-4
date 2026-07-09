# Chef AI — PRD

## Original Problem Statement
Chef AI — professional kitchen assistant for chefs/caterers (Verona family bottega since 1935). Digitizes transmission of family recipes as professional **technical sheets**, creates new ones with AI, readable by a multilingual brigade. UNESCO 2025 hook. Rules engine for chef credibility. 15 languages, demo mode (no login).

## Architecture
- **Frontend**: Expo/React Native (expo-router stack). Fonts Playfair Display + DM Sans. Warm parchment/terracotta/olive palette. expo-print for PDF. `+html.tsx` sets site-wide title/OG.
- **Backend**: FastAPI + MongoDB. Claude Sonnet 4.6 via Emergent LLM key. Async job pattern (`POST` returns job_id → poll `GET /api/sheet/job/{id}`) for generation/translation/allergen (each ~55s, exceeds proxy timeout if sync).
- **Rules engine (7)**: buffet -30/40%, banqueting>10 sous-vide+D-1/D-Day, non-linear scaling warning, food-cost targets by context, buffet holding limits, off-site=transportable equipment, **rule 7 = ready-to-use professional ingredient formats (frozen/HoReCa/quarta gamma)**.

## Implemented
### Phase 4 (2026-07-09)
- **"Ho degli ingredienti" mode (from-ingredients generation)**: reuses the existing generation pipeline (all 8 rules, scaling, food cost, HACCP, batch equipment, allergens). Backend `GenerateRequest` gained `ingredients_text` + `exclude_dishes`; new schema field `proposed_reason`. When `ingredients_text` is set, the LLM picks ONE coherent dish, names it, sets `proposed_reason`, then emits the full sheet. Generator screen supports `?mode=ingredients` (multiline ingredients input, same params). Sheet view shows a "Why this dish" card + "Proponi un altro piatto" button (regenerates a different dish via accumulating `exclude_dishes`). Landing has a "Make your own recipe" section with two side-by-side cards ("Ho un piatto in testa" / "Ho degli ingredienti"). Verified e2e: "branzino, patate, olive, timo" @12 covers → sensible dish, reason, scaled ingredients (160g×12), food cost 30%, HACCP, equipment; "propose another" returned a genuinely different dish.
- **story/UNESCO i18n**: `unesco` paragraph now translated in all 15 languages (was EN fallback in 11); Arabic story corrected to the 1935→1982→1992 version without brigade nationalities.

### Phase 3 (2026-07-08)
- **Global persistent language + auto-localized sheet content**: language is app-wide (LangContext + storage, browser detection, RTL on web). Opening any sheet auto-renders its CONTENT in the current language via `POST /api/sheet/localize` (translation cached in `sheet_translations` per base+language → instant on repeat, no re-LLM). In-sheet language modal now sets the global language. Verified IT & RO end-to-end by testing_agent (30/30 backend tests, no extra tap).
- **Rule 8 (equipment scales / batch planning)**: exceeding equipment capacity switches to high-volume gear (brasiera/tilting pan) + explicit batch plan. Verified live: Risotto 200 covers → brasiera + batches.
- **Real Scapin photos** as local assets: 6 dish photos, landing hero (shopfront cover), story photo strip (exterior/counter/erminio). Renamed demo → "Bigoli al ragù d'anatra"; replaced "Baccalà alla vicentina" → "Baccalà mantecato"; both regenerated.
- **Share/OG uses real photos**: dish's own photo for shared sheet links, cover crop (1200x630, `og-cover.jpg`) site-wide; images served from backend `GET /api/img/*`.
- i18n: Italian, Romanian, Arabic dictionaries completed for landing + sheet chrome; category badge routed through i18n.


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
