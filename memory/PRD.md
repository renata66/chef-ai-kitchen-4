# Chef AI — PRD

## Original Problem Statement
Chef AI — a professional kitchen assistant for chefs, caterers and food businesses (Verona, Italy; family bottega since 1935). Digitizes the transmission of family recipes as professional **technical sheets**, creates new ones with AI, and makes every sheet readable by a multilingual brigade. UNESCO 2025 (Italian cuisine as Intangible Cultural Heritage) is the narrative hook. Core object = the Technical Sheet. 15 languages, demo mode (no login), rules engine for chef credibility.

## Architecture
- **Frontend**: Expo/React Native (expo-router, stack nav). Fonts: Playfair Display (display) + DM Sans (body). Warm parchment/terracotta/olive palette. `expo-print` for PDF.
- **Backend**: FastAPI + MongoDB. Claude Sonnet 4.6 via Emergent LLM key for sheet generation & translation.
- **Async job pattern**: `POST /api/sheet/generate` and `/api/sheet/translate` return `{status:'pending', job_id}` (cached demos return `{status:'done', result}`); frontend polls `GET /api/sheet/job/{job_id}`. Needed because full generation takes ~55-60s (exceeds the ~60s ingress proxy timeout if synchronous).
- **Rate limit**: 15 custom generations/hour per IP (anonymous). No auth in Phase 1.

## User Personas
- Executive chef / brigade lead (multilingual team).
- Caterer running off-site / banqueting events.

## Core Requirements (static)
- Technical Sheet: header, ingredients (scaled + sourcing difficulty + alternatives), 14 EU allergens, cost (editable, food cost %, selling price), equipment (fixed + mobile), method (mise + cooking w/ temp & time), HACCP, plated + buffet execution.
- Rules engine: (1) buffet -30/40%, (2) banqueting>10 sous-vide + D-1/D-Day plan, (3) non-linear scaling warning, (4) food-cost targets by context, (5) buffet holding limits, (6) off-site = transportable equipment only.
- 15 languages UI + on-demand LLM sheet translation.

## Implemented (2026-07-08)
- **Landing** (`/`): Verona 1935 story (3 lines), UNESCO card, 6 family recipe cards (heritage badge), "Try the demo" CTA, language selector.
- **Generator** (`/generator`): free-text dish, covers stepper, service-type & context segmented, target food-cost chips, allergen chips → generates sheet.
- **Sheet View** (`/sheet`): full technical sheet, live re-scale (covers + service type w/ buffet reduction banner), editable ingredient costs recomputing totals/price, non-linear warning, HACCP & Equipment accordions, on-demand translation modal (15 langs, incl. RTL text align), print/PDF (expo-print).
- **Backend**: `/api/meta`, `/api/sheet/generate` (async), `/api/sheet/translate` (async), `/api/sheet/job/{id}`, `/api/sheet/{id}`. All 6 demo recipes pre-cached in English. Rules engine verified (buffet reduction, prep_plan). Romanian translation verified.

## Backlog (prioritized)
- **P0**: OG metadata (title/description/preview image) for WhatsApp/LinkedIn shares (deferred from Phase 1).
- **P1**: Email login + personal Recipe Book (Family recipes / New creations, search, duplicate, re-scale).
- **P1**: Allergen checker standalone tool (paste menu → per-dish allergens, cross-contamination warnings, printable matrix + disclaimer).
- **P2**: Event mode (multi-sheet → consolidated shopping list, equipment checklist, D-1/D-Day timeline, total cost).
- **P2**: Full UI-string translation coverage for all 15 languages (currently core chrome translated; falls back to EN).

## Next Tasks
Await user testing of landing/generator/sheet, then build Recipe Book + Allergen checker + Event mode, and add OG metadata.
