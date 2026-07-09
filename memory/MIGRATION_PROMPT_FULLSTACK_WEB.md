# PROMPT DI MIGRAZIONE — Chef AI come Web App (Full Stack App)

Incolla tutto il testo qui sotto (dalla riga "=== INIZIO PROMPT ===" in poi) nel nuovo task **Full Stack App**.

=== INIZIO PROMPT ===

Ricostruisci **Chef AI** come **web app React responsive (mobile-first)**, riusando il codice già pronto dal mio repo GitHub. NON è un nuovo prodotto: è la migrazione della mia app Expo esistente su stack web standard Emergent, perché mi serve **un unico URL https:// pubblico** apribile da chiunque nel browser (Safari/Chrome, desktop e mobile) SENZA installare niente, da sottomettere alla **public showcase del Fabrizio Romano Builder's Contest** per raccogliere upvote.

## Sorgente da riusare
Repo GitHub: `<INCOLLA QUI L'URL DEL TUO REPO>` (branch `<main>`).
- Backend: `backend/server.py` (FastAPI) + `backend/requirements.txt`. Riusa integralmente: endpoint, prompt di generazione, engine delle regole, rendering HTML dello share con OG, rate limiting, parsing JSON robusto.
- Frontend Expo: `frontend/` — riusa la logica (i18n 15 lingue in `src/i18n.ts`, contesto lingua globale `src/LangContext.tsx`, matematica del re-scaling in `app/sheet.tsx`, generatore `app/generator.tsx`, landing `app/index.tsx`, event mode, allergen checker) e gli **asset immagine locali** in `frontend/assets/`. Convertili in componenti React web (React + React Router o Next, a tua scelta) mantenendo identiche funzionalità e testi.

## Stack di destinazione
- Frontend: **React web responsive** (mobile-first, layout a colonna che sta bene su smartphone). Niente Expo/React Native.
- Backend: **FastAPI + MongoDB** (riusa `server.py`), tutte le route sotto prefisso `/api`.
- LLM: **Claude Sonnet 4.6 via Emergent LLM key** (universal key). Mantieni il pattern **job asincrono + polling** (`POST` ritorna `job_id` → `GET /api/sheet/job/{id}`): le generazioni durano ~55s e superano il timeout proxy se sincrone. NON convertire in chiamate bloccanti.
- **Metadati OG server-side**: la landing e i link di share devono servire HTML con meta OG/Twitter (title, description, `og:image` 1200×630) per anteprime WhatsApp/LinkedIn. Le immagini servite dal backend (`GET /api/img/*`), niente hotlink.
- Nessuna variabile d'ambiente hardcoded; food cost in **EUR**, unità **metriche**, °C.

## A) DEVE SOPRAVVIVERE DALL'IMPORT (verifica che ci sia e funzioni)
1. **Storia/copy corretto** su landing + OG + meta: "nell'alimentare **dal 1935** (il fondatore vendeva il formaggio in bicicletta) → **gastronomia a Verona nel 1982** → **cucine professionali nel 1992**". **MAI** "nata come bottega nel 1935". **MAI** le nazionalità della brigata ("italiano, romeno, moldavo") → usa "brigata multilingue". Mantieni l'**hook UNESCO 2025** (cucina italiana Patrimonio Culturale Immateriale). Questo copy dev'essere tradotto correttamente in **tutte le 15 lingue** (niente fallback inglese sul paragrafo UNESCO; arabo con la versione 1935→1982→1992, senza nazionalità).
2. **Core scheda tecnica**: input piatto → scheda con dosi **scalate ai coperti**, **food cost editabile con ricalcolo live**, **14 allergeni UE**, attrezzatura **fissa + mobile (trasportabile)**, metodo con **°C e tempi**, **blocco HACCP** (temp. al cuore, abbattimento, conservazione, rigenerazione), **plating + versione buffet**; **re-scaling live** (coperti + tipo servizio); **stampa/PDF** kitchen-friendly.
3. **Regole engine 1→8** (tutte nel prompt di sistema): 1 buffet -30/40%, 2 banqueting >10 coperti = sous-vide + piano D-1/Giorno G, 3 scalatura non-lineare (sale/lievito/spezie/gelatina), 4 food cost per contesto, 5 limiti di holding buffet, 6 off-site = solo attrezzatura trasportabile, **7 materie prime pratiche (surgelato/HoReCa/quarta gamma)**, **8 attrezzatura a capacità/batch (brasiera vs rondeau, piano batch)**. Ogni regola applicata elencata in `rules_applied`.
4. **Foto reali locali** (no hotlink) + **demo rinominate**: `Bigoli al ragù d'anatra`, `Baccalà mantecato`, + `Ravioli all'Amarone`, `Risotto all'Amarone`, `Guancetta al Valpolicella`, `Tiramisù in coppetta`. **Cover = foto Renata** (hero della landing + OG 1200×630, file `og-cover.jpg`). Le demo sono **precachate** (istantanee e gratuite).
5. **15 lingue**: it, en, de, fr, es, pt, ro, ru, pl, ar, hi, ur, zh, ja, ko (**ar + ur in RTL**). **Persistenza lingua globale** (storage + rilevazione browser). **Traduzione schede on-demand con cache** per (scheda + lingua): al primo cambio lingua traduce via LLM, poi istantaneo dalla cache (`sheet_translations`).
6. **Allergen checker standalone**: incolla menù/ingredienti → matrice dei 14 allergeni UE per piatto + contaminazione crociata + **disclaimer "strumento di supporto, validazione finale a carico dell'operatore"**.
7. **Event mode**: multi-selezione schede + coperti → **lista della spesa consolidata**, **checklist attrezzatura**, **timeline D-1 / Giorno G**, costo totale, stampa.
8. **Share-sheet**: link **pubblico read-only** che rende la scheda **nella lingua corrente** con **OG** (foto del piatto se disponibile, altrimenti cover) + CTA localizzata "Creato con Chef AI".
9. **Demo e generatore SENZA login** (non negoziabile: giudici e votanti devono poter usare tutto senza registrarsi).

## B) DA COMPLETARE NEL NUOVO WEB BUILD (erano in sospeso — falli qui)
1. **Generatore modalità "Ho degli ingredienti"**: l'utente scrive gli ingredienti in testo libero + gli stessi parametri (coperti, servizio, contesto, food cost, allergeni). Al tap l'AI sceglie **UN** piatto coerente, gli dà un nome, mostra una riga "**perché questo piatto**" e genera **subito** la scheda completa passando dallo **stesso engine (regole 1-8)**. Nessun passaggio intermedio. Pulsante "**Proponi un altro piatto**" che rigenera una preparazione diversa dagli stessi ingredienti (accumulando le esclusioni). La scheda si salva nel ricettario come le altre. In home, due modi affiancati dopo "Prova la demo": "**Ho un piatto in testa**" e "**Ho degli ingredienti**".
2. **Dettatura vocale nel campo input** (entrambe le modalità del generatore): **Web Speech API** nativa del browser (gratis, zero crediti). Icona microfono; tap per parlare, il testo compare nel campo; stato "**Sto ascoltando…**" con microfono pulsante; secondo tap per fermare. La **lingua del riconoscimento segue la lingua globale dell'app** (mappata in BCP-47). **Degradazione elegante**: dove la Web Speech API non è supportata, il microfono non appare e il campo resta scrivibile a mano. Gestisci il permesso microfono del browser.
3. **Rinforzo Regola 7**: deve coprire esplicitamente anche la **sfoglia per lasagna** in formato **fresco/surgelato professionale (non secca)** — quando un piatto la richiede, specificala nel formato pronto all'uso (es. "sfoglia all'uovo fresca/surgelata, formato HoReCa") e registralo in `rules_applied`.

## Vincoli tecnici da preservare
- Job asincrono + polling per generazione, traduzione, allergen check (mai bloccante).
- Rate limiting anonimo lato backend (per IP) e cap sui payload.
- Escape/sanitizzazione dell'HTML nello share (no stored-XSS).
- Emergent LLM key per Claude Sonnet 4.6 (usa la universal key già disponibile nell'ambiente; non chiedere chiavi a me).

## Deliverable finale
Un **unico URL https:// pubblico**, apribile da chiunque nel browser senza installare niente, con landing + anteprime OG funzionanti, da **deployare** e **sottomettere alla public showcase del Fabrizio Romano Builder's Contest**. Conferma esplicitamente che l'URL è accessibile pubblicamente (non solo dal mio account) e testalo end-to-end prima di consegnare.

=== FINE PROMPT ===
