from fastapi import FastAPI, APIRouter, Request, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import json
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

DEMO_RECIPES = [
    {"slug": "ravioli-amarone", "dish": "Ravioli all'Amarone (pasta kneaded with Amarone della Valpolicella wine), signature dish", "category_hint": "first"},
    {"slug": "bigoli-ragu", "dish": "Bigoli al ragù (thick Veronese fresh pasta with slow-cooked meat ragù)", "category_hint": "first"},
    {"slug": "guancetta-valpolicella", "dish": "Guancetta al Valpolicella (beef cheek braised in Valpolicella wine)", "category_hint": "main"},
    {"slug": "baccala-vicentina", "dish": "Baccalà alla vicentina (stockfish stewed with milk, onions and anchovies)", "category_hint": "main"},
    {"slug": "risotto-amarone", "dish": "Risotto all'Amarone (risotto cooked with Amarone della Valpolicella)", "category_hint": "first"},
    {"slug": "tiramisu-coppetta", "dish": "Tiramisù in coppetta (classic tiramisù served in a cup)", "category_hint": "dessert"},
]

# ---------------- Models ----------------
class GenerateRequest(BaseModel):
    dish: str = ""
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
RATE_LIMIT = 15
RATE_WINDOW = 3600

def check_rate(ip: str):
    now = time.time()
    hits = [t for t in _rate.get(ip, []) if now - t < RATE_WINDOW]
    if len(hits) >= RATE_LIMIT:
        raise HTTPException(status_code=429, detail="Rate limit reached. Please sign in to keep generating.")
    hits.append(now)
    _rate[ip] = hits

# ---------------- LLM ----------------
SHEET_SCHEMA = """{
  "dish_name": string,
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
1. BUFFET PORTIONS: if service_type is buffet, portions are 30-40% smaller than plated. Reduce ingredient quantities accordingly, set buffet_reduction_applied=true, and note it.
2. BANQUETING > 10 covers: default proteins to sous vide + final searing, and provide a D-1 / D-Day prep_plan.
3. NON-LINEAR SCALING: yeast, salt, spices and gelatine do NOT scale linearly. Mark non_linear=true and give a non_linear_note with corrected guidance.
4. FOOD COST TARGETS by context: fine dining/restaurant 25-30%, casual 28-35%, catering 30-40%, pastry 20-30%. Set target_range and compute suggested_price from cost_per_portion and the target.
5. BUFFET HOLDING LIMITS: max 4h hot (>60°C), max 2h cold. Reflect in execution.buffet and haccp.
6. OFF-SITE CATERING: only transportable equipment in equipment.mobile (induction plates, chafing dishes, portable immersion circulator, insulated boxes).

Scale all ingredient quantities to the requested number of covers. Be precise, realistic and credible to professional chefs."""

async def generate_sheet_llm(req: "GenerateRequest") -> Dict[str, Any]:
    allergens = ", ".join(req.allergens_to_avoid) if req.allergens_to_avoid else "none"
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
    start, end = t.find("{"), t.rfind("}")
    if start != -1 and end != -1:
        t = t[start:end + 1]
    return json.loads(t)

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
        ip = request.client.host if request.client else "anon"
        check_rate(ip)

    job_id = await create_job(lambda jid: run_generate_job(jid, req))
    return {"status": "pending", "job_id": job_id}

@api_router.post("/sheet/translate")
async def translate(req: TranslateRequest):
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
        return {"status": "error", "error": job.get("error", "Failed")}
    return {"status": "pending"}

@api_router.get("/sheet/{sheet_id}")
async def get_sheet(sheet_id: str):
    doc = await db.sheets.find_one({"id": sheet_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Sheet not found")
    doc.pop("_id", None)
    return doc

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
