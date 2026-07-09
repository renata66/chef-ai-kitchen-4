from fastapi import FastAPI, APIRouter, Request, HTTPException
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import html as html_escape
from motor.motor_asyncio import AsyncIOMotorClient
import os
import json
import re
import logging
import time
import asyncio
from pathlib import Path
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone

from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ['EMERGENT_LLM_KEY']
PUBLIC_URL = os.environ.get('PUBLIC_URL', '')
STATIC_DIR = ROOT_DIR / 'static'

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO,
                    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ---------------- Reference data ----------------
EU_ALLERGENS = [
    "Cereals containing gluten", "Crustaceans", "Eggs", "Fish", "Peanuts",
    "Soybeans", "Milk", "Nuts", "Celery", "Mustard", "Sesame seeds",
    "Sulphur dioxide and sulphites", "Lupin", "Molluscs",
]

LANGUAGE_NAMES = {
    "it": "Italian", "en": "English", "de": "German", "fr": "French",
    "es": "Spanish", "pt": "Portuguese", "ro": "Romanian", "ru": "Russian",
    "pl": "Polish", "ar": "Arabic", "hi": "Hindi", "ur": "Urdu",
    "zh": "Chinese", "ja": "Japanese", "ko": "Korean",
}

SHARE_CTA = {
    "en": "Made with Chef AI — create your own technical sheet",
    "it": "Creato con Chef AI — crea la tua scheda tecnica",
    "de": "Erstellt mit Chef AI — erstelle dein eigenes Datenblatt",
    "fr": "Créé avec Chef AI — créez votre propre fiche technique",
    "es": "Hecho con Chef AI — crea tu propia ficha técnica",
    "pt": "Feito com Chef AI — crie a sua ficha técnica",
    "ro": "Creat cu Chef AI — creează-ți propria fișă tehnică",
    "ru": "Сделано в Chef AI — создайте свою техкарту",
    "pl": "Stworzone w Chef AI — stwórz własną kartę techniczną",
    "ar": "صُنع باستخدام Chef AI — أنشئ بطاقتك الفنية",
    "hi": "Chef AI से बना — अपनी तकनीकी शीट बनाएँ",
    "ur": "Chef AI سے بنایا گیا — اپنی تکنیکی شیٹ بنائیں",
    "zh": "由 Chef AI 制作 — 创建你自己的技术表",
    "ja": "Chef AI で作成 — 自分の技術シートを作る",
    "ko": "Chef AI로 제작 — 나만의 기술 시트 만들기",
}

DEMO_RECIPES = [
    {"slug": "ravioli-amarone", "image": "amarone-tortelli.jpg", "dish": "Ravioli all'Amarone (pasta kneaded with Amarone della Valpolicella wine), signature dish", "category_hint": "first"},
    {"slug": "bigoli-ragu", "image": "duck-ragout-bigoli.jpg", "dish": "Bigoli al ragù d'anatra (thick Veronese fresh pasta with slow-cooked duck ragù, the traditional Venetian version)", "category_hint": "first"},
    {"slug": "guancetta-valpolicella", "image": "drunken-cheek.jpg", "dish": "Guancetta al Valpolicella (beef cheek braised in Valpolicella wine)", "category_hint": "main"},
    {"slug": "baccala-mantecato", "image": "bacalenta.jpg", "dish": "Baccalà mantecato (creamed salt cod whipped with oil until smooth, served with grilled polenta)", "category_hint": "starter"},
    {"slug": "risotto-amarone", "image": "amarone-risotto.jpg", "dish": "Risotto all'Amarone (risotto cooked with Amarone della Valpolicella)", "category_hint": "first"},
    {"slug": "tiramisu-coppetta", "image": "tiramisu.jpg", "dish": "Tiramisù in coppetta (classic tiramisù served in a cup)", "category_hint": "dessert"},
]

DEMO_IMAGE_BY_SLUG = {r["slug"]: r["image"] for r in DEMO_RECIPES}

# ---------------- Models ----------------
class GenerateRequest(BaseModel):
    dish: str = ""
    ingredients_text: str = ""            # "from ingredients" mode: free-text list of ingredients on hand
    exclude_dishes: List[str] = []        # dishes already proposed (for "suggest another dish")
    covers: int = 4
    service_type: str = "plated"          # plated | buffet | finger food
    context: str = "restaurant"           # restaurant | banqueting | catering
    target_food_cost: int = 30
    allergens_to_avoid: List[str] = []
    language: str = "en"
    demo_slug: Optional[str] = None

class TranslateRequest(BaseModel):
    sheet: Dict[str, Any]
    language: str = "en"

# ---------------- Rate limiting (anonymous) ----------------
_rate: Dict[str, List[float]] = {}
RATE_LIMIT = 30
RATE_WINDOW = 3600
MAX_SHEET_BYTES = 60_000
MAX_TEXT_CHARS = 20_000
SAFE_FILENAME = re.compile(r"^[A-Za-z0-9._-]+$")

def get_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "anon"

def check_rate(request: Request):
    ip = get_ip(request)
    now = time.time()
    hits = [t for t in _rate.get(ip, []) if now - t < RATE_WINDOW]
    if len(hits) >= RATE_LIMIT:
        raise HTTPException(status_code=429, detail="Rate limit reached. Please try again later.")
    hits.append(now)
    _rate[ip] = hits

def guard_sheet_size(sheet: Dict[str, Any]):
    try:
        size = len(json.dumps(sheet, ensure_ascii=False).encode("utf-8"))
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid sheet payload.")
    if size > MAX_SHEET_BYTES:
        raise HTTPException(status_code=413, detail="Payload too large.")

# ---------------- LLM ----------------
SHEET_SCHEMA = """{
  "dish_name": string,
  "proposed_reason": string or null (ONLY when the dish was chosen from a list of ingredients the cook has on hand: one short line explaining why this dish fits those ingredients and parameters; otherwise null),
  "category": one of ["starter","first","main","dessert","finger food"],
  "portions": integer (equal to requested covers),
  "service_type": string,
  "context": string,
  "execution_difficulty": {"level": integer 1-5, "reason": string (one line)},
  "sourcing_difficulty": integer 1-4,
  "total_time": string (e.g. "2h 30min"),
  "ingredients": [ {
      "name": string,
      "quantity": number (scaled to the requested covers),
      "unit": string (metric: g, kg, ml, l, pcs),
      "sourcing_difficulty": integer 1-4,
      "alternative": string or null (REQUIRED non-null when sourcing_difficulty >= 3),
      "cost": number (estimated EUR cost for this quantity),
      "non_linear": boolean (true for yeast, salt, spices, gelatine),
      "non_linear_note": string or null (guidance on non-linear scaling)
  } ],
  "allergens": [strings from the 14 EU allergens present],
  "cost": {"cost_per_portion": number (EUR), "food_cost_percent": number, "suggested_price": number (EUR), "target_range": string},
  "equipment": {"fixed": [strings], "mobile": [strings, only transportable items]},
  "method": {"mise_en_place": [strings], "cooking": [ {"step": string, "temperature": string, "time": string} ]},
  "haccp": {"core_temp": string, "blast_chill": boolean, "blast_chill_note": string, "storage": string, "storage_duration": string, "regeneration": string},
  "execution": {"plated": string, "buffet": {"container": string, "holding": string, "max_exposure": string}},
  "prep_plan": [strings] or null (D-1 / D-Day plan; REQUIRED for banqueting above 10 covers),
  "rules_applied": [strings] (human-readable notes of every professional rule enforced),
  "buffet_reduction_applied": boolean
}"""

def build_system_prompt(language: str) -> str:
    lang_name = LANGUAGE_NAMES.get(language, "English")
    return f"""You are Chef AI, an executive chef and food-safety consultant creating professional kitchen technical sheets (schede tecniche) for a real Italian brigade.

Return ONLY valid minified JSON matching EXACTLY this schema (no markdown, no commentary):
{SHEET_SCHEMA}

Write ALL human-readable string values in {lang_name}. Use EUR (€) for money and metric units (g, kg, ml, l, °C).

The 14 EU-regulated allergens are: {", ".join(EU_ALLERGENS)}.

ENFORCE these professional rules and record each one you apply in "rules_applied":
1. BUFFET PORTIONS: if service_type is buffet, portions are 30-40% smaller than plated. Reduce ingredient quantities accordingly, ALWAYS set "buffet_reduction_applied": true (never null), and note it in rules_applied. If not buffet, set it false.
2. BANQUETING > 10 covers: default proteins to sous vide + final searing, and provide a D-1 / D-Day prep_plan.
3. NON-LINEAR SCALING: yeast, salt, spices and gelatine do NOT scale linearly. Mark non_linear=true and give a non_linear_note with corrected guidance.
4. FOOD COST TARGETS by context: fine dining/restaurant 25-30%, casual 28-35%, catering 30-40%, pastry 20-30%. Set target_range and compute suggested_price from cost_per_portion and the target.
5. BUFFET HOLDING LIMITS: max 4h hot (>60°C), max 2h cold. Reflect in execution.buffet and haccp.
6. OFF-SITE CATERING: only transportable equipment in equipment.mobile (induction plates, chafing dishes, portable immersion circulator, insulated boxes).
7. PRACTICAL INGREDIENT FORMATS: this is for real professional working kitchens, not fine-dining brigades with unlimited prep time. Specify every ingredient in a ready-to-use professional format — frozen, HoReCa/wholesale packaged format, or "quarta gamma" (pre-cleaned, pre-cut, ready-to-cook fresh produce). Example: risi e bisi uses FROZEN peas, never fresh peas to shell. Use raw-from-scratch prep (shelling, podding, cleaning whole fish, etc.) ONLY if the user explicitly asks; if so, add the extra labour time to total_time and note it. Reflect the format in each ingredient name (e.g. "Peas, frozen", "Cod fillet, cleaned/portioned", "Soffritto base, quarta gamma") and record this in rules_applied.
8. EQUIPMENT SCALES WITH COVERS (BATCH PLANNING): every piece of cooking equipment has a realistic per-batch capacity (a rondeau holds ~2 kg of rice; a tilting braising pan / brasiera holds 5-7 kg of rice per batch). When the scaled quantities EXCEED the capacity of the suggested equipment, you MUST (a) switch equipment.fixed to the appropriate high-volume professional equipment (brasiera/tilting braising pan, pasta cooker, combi oven with GN pans, etc.) and (b) express the method in BATCHES: state the number of batches, quantity per batch, staggered timing, and HACCP-compliant holding of finished batches (temperature + max hold). Example: risotto for 200 covers = ~18 kg rice → a brasiera working in 3 batches of ~6 kg, NEVER a rondeau. Record this in rules_applied.

Scale all ingredient quantities to the requested number of covers. Be precise, realistic and credible to professional chefs."""

async def generate_sheet_llm(req: "GenerateRequest") -> Dict[str, Any]:
    allergens = ", ".join(req.allergens_to_avoid) if req.allergens_to_avoid else "none"
    if req.ingredients_text.strip():
        exclude = ", ".join(d for d in req.exclude_dishes if d) or "none"
        prompt = (
            f"The cook has these ingredients on hand: {req.ingredients_text.strip()}\n"
            f"Choose ONE single, coherent, realistic dish/preparation that best uses these ingredients and suits the parameters below. "
            f"Give it a proper dish name. You may add common pantry staples (oil, salt, aromatics, stock) but the dish MUST be centred on the given ingredients.\n"
            f"Do NOT propose any of these already-suggested dishes — pick a genuinely different preparation: {exclude}.\n"
            f"Set \"proposed_reason\" to ONE short line explaining why this dish fits these ingredients and parameters.\n"
            f"Then produce the FULL technical sheet for that chosen dish, applying every professional rule.\n"
            f"Covers (portions): {req.covers}\n"
            f"Service type: {req.service_type}\n"
            f"Context: {req.context}\n"
            f"Target food cost %: {req.target_food_cost}\n"
            f"Allergens to AVOID (do not use these ingredients): {allergens}\n"
        )
    else:
        prompt = (
            f"Create the technical sheet for this dish: {req.dish}\n"
            f"Covers (portions): {req.covers}\n"
            f"Service type: {req.service_type}\n"
            f"Context: {req.context}\n"
            f"Target food cost %: {req.target_food_cost}\n"
            f"Allergens to AVOID (do not use these ingredients): {allergens}\n"
        )
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"gen-{uuid.uuid4()}",
        system_message=build_system_prompt(req.language),
    ).with_model("anthropic", "claude-sonnet-4-6").with_params(max_tokens=8000)
    resp = await chat.send_message(UserMessage(text=prompt))
    return parse_json(resp)

def parse_json(text: str) -> Dict[str, Any]:
    t = text.strip()
    if t.startswith("```"):
        t = t.split("```", 2)[1]
        if t.lstrip().lower().startswith("json"):
            t = t.lstrip()[4:]
    t = t.strip().strip("`").strip()
    start = t.find("{")
    if start == -1:
        return json.loads(t)
    # Brace-match from the first { to the balanced close, ignoring braces in strings.
    depth = 0
    in_str = False
    esc = False
    for i in range(start, len(t)):
        ch = t[i]
        if in_str:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == '"':
                in_str = False
        else:
            if ch == '"':
                in_str = True
            elif ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    return json.loads(t[start:i + 1])
    return json.loads(t[start:])

# ---------------- Routes ----------------
@api_router.get("/")
async def root():
    return {"message": "Chef AI backend"}

@api_router.get("/meta")
async def meta():
    return {"allergens": EU_ALLERGENS, "languages": LANGUAGE_NAMES,
            "demo_recipes": [{"slug": r["slug"], "dish": r["dish"].split(" (")[0]} for r in DEMO_RECIPES]}

async def run_generate_job(job_id: str, req: GenerateRequest):
    try:
        sheet = await generate_sheet_llm(req)
        doc = {
            "id": str(uuid.uuid4()),
            "sheet": sheet,
            "params": req.dict(),
            "language": req.language,
            "demo_slug": req.demo_slug,
            "is_family": bool(req.demo_slug),
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        await db.sheets.insert_one(dict(doc))
        doc.pop("_id", None)
        await db.jobs.update_one({"job_id": job_id}, {"$set": {"status": "done", "result": {"doc": doc}}})
    except Exception as e:
        logger.exception("Generate job failed")
        await db.jobs.update_one({"job_id": job_id}, {"$set": {"status": "error", "error": str(e)}})

async def run_translate_job(job_id: str, sheet: Dict[str, Any], language: str):
    try:
        lang_name = LANGUAGE_NAMES.get(language, "English")
        system = (
            f"You are a professional culinary translator. Translate ALL human-readable string values of the given "
            f"technical-sheet JSON into {lang_name}. Keep the EXACT same JSON structure and keys. Keep numbers, units "
            f"(g, kg, ml, °C), € and enum-like fields (category, service_type) semantics intact. Return ONLY the JSON."
        )
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"tr-{uuid.uuid4()}",
            system_message=system,
        ).with_model("anthropic", "claude-sonnet-4-6").with_params(max_tokens=8000)
        resp = await chat.send_message(UserMessage(text=json.dumps(sheet, ensure_ascii=False)))
        translated = parse_json(resp)
        await db.jobs.update_one({"job_id": job_id}, {"$set": {"status": "done", "result": {"sheet": translated, "language": language}}})
    except Exception as e:
        logger.exception("Translate job failed")
        await db.jobs.update_one({"job_id": job_id}, {"$set": {"status": "error", "error": str(e)}})

async def create_job(coro_factory) -> str:
    job_id = str(uuid.uuid4())
    await db.jobs.insert_one({"job_id": job_id, "status": "pending", "created_at": datetime.now(timezone.utc).isoformat()})
    asyncio.create_task(coro_factory(job_id))
    return job_id

@api_router.post("/sheet/generate")
async def generate(req: GenerateRequest, request: Request):
    # Demo recipes are cached so the demo is instant & free.
    if req.demo_slug:
        cached = await db.sheets.find_one({"demo_slug": req.demo_slug, "language": req.language})
        if cached:
            cached.pop("_id", None)
            return {"status": "done", "result": {"doc": cached}}
        recipe = next((r for r in DEMO_RECIPES if r["slug"] == req.demo_slug), None)
        if not recipe:
            raise HTTPException(status_code=404, detail="Demo recipe not found")
        req.dish = recipe["dish"]
        req.covers = req.covers or 4
    else:
        check_rate(request)
        req.ingredients_text = (req.ingredients_text or "")[:MAX_TEXT_CHARS]
        req.dish = (req.dish or "")[:MAX_TEXT_CHARS]

    job_id = await create_job(lambda jid: run_generate_job(jid, req))
    return {"status": "pending", "job_id": job_id}

@api_router.post("/sheet/translate")
async def translate(req: TranslateRequest, request: Request):
    check_rate(request)
    guard_sheet_size(req.sheet)
    job_id = await create_job(lambda jid: run_translate_job(jid, req.sheet, req.language))
    return {"status": "pending", "job_id": job_id}

@api_router.get("/sheet/job/{job_id}")
async def job_status(job_id: str):
    job = await db.jobs.find_one({"job_id": job_id})
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.get("status") == "done":
        return {"status": "done", "result": job.get("result")}
    if job.get("status") == "error":
        return {"status": "error", "error": "Something went wrong. Please try again."}
    return {"status": "pending"}

class LocalizeRequest(BaseModel):
    id: Optional[str] = None
    demo_slug: Optional[str] = None
    language: str = "en"

async def run_localize_job(job_id: str, base: Dict[str, Any], target: str):
    try:
        lang_name = LANGUAGE_NAMES.get(target, "English")
        system = (
            f"You are a professional culinary translator. Translate ALL human-readable string values of the given "
            f"technical-sheet JSON into {lang_name}. Keep the EXACT same JSON structure and keys. Keep numbers, units "
            f"(g, kg, ml, °C), € and enum-like fields (category, service_type) intact. Return ONLY the JSON."
        )
        chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=f"loc-{uuid.uuid4()}", system_message=system) \
            .with_model("anthropic", "claude-sonnet-4-6").with_params(max_tokens=8000)
        resp = await chat.send_message(UserMessage(text=json.dumps(base["sheet"], ensure_ascii=False)))
        translated = parse_json(resp)
        await db.sheet_translations.update_one(
            {"base_id": base["id"], "language": target},
            {"$set": {"sheet": translated, "created_at": datetime.now(timezone.utc).isoformat()}},
            upsert=True,
        )
        doc = {**base, "sheet": translated, "language": target}
        await db.jobs.update_one({"job_id": job_id}, {"$set": {"status": "done", "result": {"doc": doc}}})
    except Exception as e:
        logger.exception("Localize job failed")
        await db.jobs.update_one({"job_id": job_id}, {"$set": {"status": "error", "error": str(e)}})

@api_router.post("/sheet/localize")
async def localize(req: LocalizeRequest, request: Request):
    if req.language not in LANGUAGE_NAMES:
        raise HTTPException(status_code=400, detail="Unsupported language")
    if req.demo_slug:
        base = await db.sheets.find_one({"demo_slug": req.demo_slug, "language": "en"})
    elif req.id:
        base = await db.sheets.find_one({"id": req.id})
    else:
        raise HTTPException(status_code=400, detail="id or demo_slug required")
    if not base:
        raise HTTPException(status_code=404, detail="Sheet not found")
    base.pop("_id", None)
    if base.get("language") == req.language:
        return {"status": "done", "result": {"doc": base}}
    cache = await db.sheet_translations.find_one({"base_id": base["id"], "language": req.language})
    if cache:
        return {"status": "done", "result": {"doc": {**base, "sheet": cache["sheet"], "language": req.language}}}
    check_rate(request)  # only meter when an actual LLM call is needed
    job_id = await create_job(lambda jid: run_localize_job(jid, base, req.language))
    return {"status": "pending", "job_id": job_id}

@api_router.get("/sheet/{sheet_id}")
async def get_sheet(sheet_id: str):
    doc = await db.sheets.find_one({"id": sheet_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Sheet not found")
    doc.pop("_id", None)
    return doc

# ---------------- Recipe book ----------------
@api_router.get("/recipes/family")
async def family_recipes(language: str = "en"):
    out = []
    for r in DEMO_RECIPES:
        doc = await db.sheets.find_one({"demo_slug": r["slug"], "language": language}) \
            or await db.sheets.find_one({"demo_slug": r["slug"], "language": "en"})
        if doc:
            s = doc["sheet"]
            out.append({"id": doc["id"], "slug": r["slug"], "dish_name": s.get("dish_name"),
                        "category": s.get("category"), "total_time": s.get("total_time")})
    return {"recipes": out}

@api_router.post("/sheet/{sheet_id}/duplicate")
async def duplicate_sheet(sheet_id: str):
    doc = await db.sheets.find_one({"id": sheet_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Sheet not found")
    new = {k: v for k, v in doc.items() if k != "_id"}
    new["id"] = str(uuid.uuid4())
    new["demo_slug"] = None
    new["is_family"] = False
    new["sheet"] = dict(new["sheet"])
    new["sheet"]["dish_name"] = f"{new['sheet'].get('dish_name','')} (copy)"
    new["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.sheets.insert_one(dict(new))
    new.pop("_id", None)
    return new

# ---------------- Allergen checker ----------------
class AllergenRequest(BaseModel):
    text: str
    language: str = "en"

async def run_allergen_job(job_id: str, text: str, language: str):
    try:
        lang_name = LANGUAGE_NAMES.get(language, "English")
        system = (
            "You are a food-safety allergen analyst for a professional kitchen. "
            f"The 14 EU-regulated allergens are: {', '.join(EU_ALLERGENS)}. "
            "The input is either a list of ingredients or a menu with one dish per line "
            "(often 'Dish name: ingredient, ingredient'). Analyse EACH dish. "
            "Return ONLY valid JSON: {\"dishes\":[{\"name\":string,\"ingredients\":[string],"
            "\"allergens\":[strings chosen from the 14 EU allergens],"
            "\"cross_contamination\":[short warning strings such as 'Shared fryer with gluten items',"
            "'Airborne flour','Shared slicer with dairy']}]}. "
            "Detect allergens even when implicit (e.g. fresh egg pasta -> Eggs & Cereals containing gluten; "
            "mascarpone -> Milk; savoiardi -> Cereals containing gluten & Eggs; stockfish/anchovies -> Fish). "
            f"Write dish names and warnings in {lang_name}. Keep allergen values in English canonical form."
        )
        chat = LlmChat(api_key=EMERGENT_LLM_KEY, session_id=f"al-{uuid.uuid4()}", system_message=system) \
            .with_model("anthropic", "claude-sonnet-4-6").with_params(max_tokens=4000)
        resp = await chat.send_message(UserMessage(text=text))
        data = parse_json(resp)
        await db.jobs.update_one({"job_id": job_id}, {"$set": {"status": "done", "result": data}})
    except Exception as e:
        logger.exception("Allergen job failed")
        await db.jobs.update_one({"job_id": job_id}, {"$set": {"status": "error", "error": str(e)}})

@api_router.post("/allergen/check")
async def allergen_check(req: AllergenRequest, request: Request):
    check_rate(request)
    text = (req.text or "")[:MAX_TEXT_CHARS]
    job_id = await create_job(lambda jid: run_allergen_job(jid, text, req.language))
    return {"status": "pending", "job_id": job_id}

# ---------------- Share (public read-only link with OG) ----------------
class ShareRequest(BaseModel):
    sheet: Dict[str, Any]
    language: str = "en"
    covers: Optional[int] = None
    service_type: Optional[str] = None
    target_food_cost: Optional[int] = None
    image: Optional[str] = None

@api_router.post("/share")
async def create_share(req: ShareRequest, request: Request):
    check_rate(request)
    guard_sheet_size(req.sheet)
    language = req.language if req.language in LANGUAGE_NAMES else "en"
    image = req.image if (req.image and SAFE_FILENAME.match(req.image)) else None
    sid = str(uuid.uuid4())[:10]
    await db.shares.insert_one({
        "id": sid, "sheet": req.sheet, "language": language,
        "covers": req.covers, "service_type": req.service_type,
        "target_food_cost": req.target_food_cost, "image": image,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"id": sid}

def og_image_url(image: Optional[str]) -> str:
    base = PUBLIC_URL.rstrip("/")
    if image:
        return f"{base}/api/img/{image}"
    return f"{base}/api/img/og-cover.jpg"

def render_share_html(doc: Dict[str, Any]) -> str:
    s = doc["sheet"] if isinstance(doc.get("sheet"), dict) else {}
    lang = doc.get("language", "en")
    if lang not in LANGUAGE_NAMES:
        lang = "en"
    rtl = lang in ("ar", "ur")
    e = html_escape.escape
    img = doc.get("image")
    if img and not SAFE_FILENAME.match(str(img)):
        img = None
    og_img = e(og_image_url(img))
    name = e(str(s.get("dish_name", "Technical Sheet")))
    try:
        covers = int(doc.get("covers") or s.get("portions") or 0) or ""
    except (TypeError, ValueError):
        covers = ""
    service = e(str(doc.get("service_type") or s.get("service_type") or ""))
    desc = f"{e(str(s.get('category','')))} · {covers} covers · {service} · {e(str(s.get('total_time','')))} — Chef AI technical sheet"
    ing = "".join(
        f"<tr><td>{e(str(i.get('name','')))}</td><td>{e(str(i.get('quantity','')))} {e(str(i.get('unit','')))}</td><td>€{float(i.get('cost',0) or 0):.2f}</td></tr>"
        for i in s.get("ingredients", []))
    cook = "".join(
        f"<li><b>{n+1}.</b> {e(str(c.get('step','')))} <i>{e(str(c.get('temperature','')))} {e(str(c.get('time','')))}</i></li>"
        for n, c in enumerate(s.get("method", {}).get("cooking", [])))
    mise = "".join(f"<li>{e(str(m))}</li>" for m in s.get("method", {}).get("mise_en_place", []))
    allergens = ", ".join(e(str(a)) for a in s.get("allergens", []))
    cost = s.get("cost", {})
    haccp = s.get("haccp", {})
    exec_ = s.get("execution", {})
    buf = exec_.get("buffet", {}) if isinstance(exec_.get("buffet"), dict) else {}
    return f"""<!DOCTYPE html><html lang="{lang}" dir="{'rtl' if rtl else 'ltr'}"><head>
<meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>{name} — Chef AI</title>
<meta name="description" content="{desc}"/>
<meta property="og:type" content="article"/>
<meta property="og:title" content="{name} — Chef AI"/>
<meta property="og:description" content="{desc}"/>
<meta property="og:image" content="{og_img}"/>
<meta property="og:site_name" content="Chef AI"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="{name} — Chef AI"/>
<meta name="twitter:description" content="{desc}"/>
<meta name="twitter:image" content="{og_img}"/>
<style>
body{{font-family:Georgia,'Times New Roman',serif;color:#2C2A28;background:#FBF9F6;margin:0;padding:24px;line-height:1.5;{'direction:rtl;text-align:right;' if rtl else ''}}}
.wrap{{max-width:720px;margin:0 auto;background:#fff;border:1px solid #E0D7CD;border-radius:14px;padding:28px}}
h1{{font-size:30px;margin:0;color:#2C2A28}}
.kicker{{color:#A64B2A;letter-spacing:2px;font-size:12px;text-transform:uppercase;font-weight:bold}}
.meta{{color:#606F49;font-size:14px;margin-top:6px}}
h2{{font-size:14px;border-bottom:2px solid #A64B2A;padding-bottom:5px;margin-top:26px;color:#A64B2A;text-transform:uppercase;letter-spacing:1px}}
table{{width:100%;border-collapse:collapse;font-size:14px}}td{{padding:7px 4px;border-bottom:1px solid #E0D7CD}}
ul,ol{{padding-{'right' if rtl else 'left'}:18px;font-size:14px}}li{{margin-bottom:6px}}
.box{{background:#F0EBE1;padding:12px 16px;border-radius:10px;font-size:14px;margin-top:10px}}
.cost{{font-weight:bold;font-size:16px}}
.brand{{text-align:center;color:#8A827A;font-size:12px;margin-top:24px}}
.cta{{display:block;text-align:center;margin-top:26px;background:#A64B2A;color:#fff;text-decoration:none;padding:14px 18px;border-radius:10px;font-weight:bold;font-size:15px}}
.badge{{display:inline-block;background:#606F49;color:#fff;padding:3px 10px;border-radius:999px;font-size:11px;letter-spacing:1px}}
</style></head><body><div class="wrap">
<div class="kicker">CHEF AI · VERONA 1935</div>
<h1>{name}</h1>
<div class="meta">{e(str(s.get('category','')))} · {covers} covers · {service} · {e(str(s.get('total_time','')))}</div>
<h2>Ingredients</h2><table>{ing}</table>
<div class="box cost">Cost/portion €{float(cost.get('cost_per_portion',0) or 0):.2f} · Food cost {e(str(cost.get('food_cost_percent','')))}% · Suggested price €{float(cost.get('suggested_price',0) or 0):.2f}</div>
{f'<h2>Allergens</h2><p>{allergens}</p>' if allergens else ''}
<h2>Mise en place</h2><ul>{mise}</ul>
<h2>Method</h2><ol style="list-style:none;padding-{'right' if rtl else 'left'}:0">{cook}</ol>
<h2>HACCP</h2><div class="box">Core temp: {e(str(haccp.get('core_temp','')))} · Blast chill: {'Yes' if haccp.get('blast_chill') else 'No'} · Storage: {e(str(haccp.get('storage','')))} ({e(str(haccp.get('storage_duration','')))}) · Regeneration: {e(str(haccp.get('regeneration','')))}</div>
<h2>Execution — Plated</h2><p>{e(str(exec_.get('plated','')))}</p>
<h2>Execution — Buffet</h2><p>{e(str(buf.get('container','')))} · {e(str(buf.get('holding','')))} · {e(str(buf.get('max_exposure','')))}</p>
<a class="cta" href="{e(PUBLIC_URL)}">{e(SHARE_CTA.get(lang, SHARE_CTA['en']))} →</a>
<div class="brand">Built by a family food business — Verona, Italy, since 1935 · Shared with Chef AI</div>
</div></body></html>"""

@api_router.get("/share/{share_id}", response_class=HTMLResponse)
async def get_share(share_id: str):
    doc = await db.shares.find_one({"id": share_id})
    if not doc:
        return HTMLResponse("<h1>Sheet not found</h1>", status_code=404)
    return HTMLResponse(render_share_html(doc))

app.include_router(api_router)

app.mount("/api/img", StaticFiles(directory=str(STATIC_DIR)), name="img")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=False,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
