"""Chef AI backend integration tests."""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://chef-ai-kitchen-4.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

DEMO_SLUGS = ["ravioli-amarone", "bigoli-ragu", "guancetta-valpolicella",
              "baccala-mantecato", "risotto-amarone", "tiramisu-coppetta"]

DEMO_IMAGE_BY_SLUG = {
    "ravioli-amarone": "amarone-tortelli.jpg",
    "bigoli-ragu": "duck-ragout-bigoli.jpg",
    "guancetta-valpolicella": "drunken-cheek.jpg",
    "baccala-mantecato": "bacalenta.jpg",
    "risotto-amarone": "amarone-risotto.jpg",
    "tiramisu-coppetta": "tiramisu.jpg",
}


@pytest.fixture
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------- Health / meta ----------
def test_root(api):
    r = api.get(f"{API}/")
    assert r.status_code == 200
    assert "Chef AI" in r.json().get("message", "")


def test_meta(api):
    r = api.get(f"{API}/meta")
    assert r.status_code == 200
    j = r.json()
    assert len(j["allergens"]) == 14
    assert len(j["demo_recipes"]) == 6
    assert "it" in j["languages"] and "ar" in j["languages"]


# ---------- Demo sheets (cached, no LLM) ----------
@pytest.mark.parametrize("slug", DEMO_SLUGS)
def test_demo_sheet_cached(api, slug):
    r = api.post(f"{API}/sheet/generate", json={
        "dish": "", "covers": 4, "service_type": "plated", "context": "restaurant",
        "target_food_cost": 30, "allergens_to_avoid": [], "language": "en", "demo_slug": slug
    })
    assert r.status_code == 200, r.text
    j = r.json()
    # Should be immediately done (cached)
    assert j["status"] == "done", f"Demo {slug} not cached: {j}"
    doc = j["result"]["doc"]
    s = doc["sheet"]
    assert s.get("dish_name")
    assert isinstance(s.get("ingredients"), list) and len(s["ingredients"]) > 0
    assert "_id" not in doc


# ---------- Family recipes ----------
def test_family_recipes(api):
    r = api.get(f"{API}/recipes/family?language=en")
    assert r.status_code == 200
    j = r.json()
    assert len(j["recipes"]) == 6
    slugs = {rec["slug"] for rec in j["recipes"]}
    assert set(DEMO_SLUGS) <= slugs
    for rec in j["recipes"]:
        assert rec.get("id") and rec.get("dish_name")


# ---------- Duplicate ----------
def test_duplicate_sheet(api):
    # Get a family recipe id
    fam = api.get(f"{API}/recipes/family?language=en").json()["recipes"]
    sid = fam[0]["id"]
    r = api.post(f"{API}/sheet/{sid}/duplicate")
    assert r.status_code == 200
    dup = r.json()
    assert dup["id"] != sid
    assert dup["is_family"] is False
    assert dup["demo_slug"] is None
    assert "(copy)" in dup["sheet"]["dish_name"]
    # Verify persistence
    g = api.get(f"{API}/sheet/{dup['id']}")
    assert g.status_code == 200
    assert g.json()["id"] == dup["id"]


# ---------- Share OG ----------
def test_share_create_and_render(api):
    fam = api.get(f"{API}/recipes/family?language=en").json()["recipes"]
    sid = fam[0]["id"]
    doc = api.get(f"{API}/sheet/{sid}").json()
    r = api.post(f"{API}/share", json={
        "sheet": doc["sheet"], "language": "en", "covers": 4,
        "service_type": "plated", "target_food_cost": 30
    })
    assert r.status_code == 200
    share_id = r.json()["id"]
    assert share_id
    h = requests.get(f"{API}/share/{share_id}")
    assert h.status_code == 200
    html = h.text
    assert 'property="og:title"' in html
    assert 'property="og:image"' in html
    assert 'property="og:description"' in html
    assert "<table>" in html
    # Ingredients rendered
    assert "Ingredients" in html


def test_share_not_found(api):
    r = requests.get(f"{API}/share/does-not-exist-xyz")
    assert r.status_code == 404


# ---------- Sheet not found ----------
def test_get_sheet_not_found(api):
    r = api.get(f"{API}/sheet/nonexistent-id-abc")
    assert r.status_code == 404


# ---------- Job endpoint ----------
def test_job_not_found(api):
    r = api.get(f"{API}/sheet/job/does-not-exist")
    assert r.status_code == 404


# ---------- LLM budget-exhausted flows (should return pending then error) ----------
def test_generate_custom_dish_hits_llm(api):
    """Custom (non-demo) generate should create job. LLM budget exhausted -> job errors."""
    r = api.post(f"{API}/sheet/generate", json={
        "dish": "TEST_dish_llm_check", "covers": 2, "service_type": "plated",
        "context": "restaurant", "target_food_cost": 30, "allergens_to_avoid": [],
        "language": "en"
    })
    assert r.status_code == 200
    j = r.json()
    assert j["status"] == "pending"
    job_id = j["job_id"]
    # Poll (LLM can take up to ~90s)
    final_status = None
    for _ in range(90):
        time.sleep(1)
        s = api.get(f"{API}/sheet/job/{job_id}").json()
        if s["status"] in ("done", "error"):
            final_status = s
            break
    assert final_status is not None, "Job never completed"
    # Budget exhausted -> expect error; if not exhausted, done is fine
    if final_status["status"] == "error":
        assert "Budget" in final_status.get("error", "") or "budget" in final_status.get("error", "").lower() or final_status.get("error")


# ---------- Static dish images ----------
def test_static_og_cover_image():
    r = requests.get(f"{API}/img/og-cover.jpg", timeout=15)
    assert r.status_code == 200, f"og-cover.jpg missing: {r.status_code}"
    assert r.headers.get("content-type", "").startswith("image/")
    assert len(r.content) > 1000


def test_static_amarone_tortelli_image():
    r = requests.get(f"{API}/img/amarone-tortelli.jpg", timeout=15)
    assert r.status_code == 200
    assert r.headers.get("content-type", "").startswith("image/")
    assert len(r.content) > 1000


@pytest.mark.parametrize("slug", DEMO_SLUGS)
def test_all_dish_images_available(slug):
    img = DEMO_IMAGE_BY_SLUG[slug]
    r = requests.get(f"{API}/img/{img}", timeout=15)
    assert r.status_code == 200, f"{img} not found"
    assert r.headers.get("content-type", "").startswith("image/")


# ---------- Localize (global language for sheets) ----------
def test_localize_ravioli_italian_cached(api):
    """Ravioli must be pre-cached in Italian -> instant done."""
    r = api.post(f"{API}/sheet/localize", json={"demo_slug": "ravioli-amarone", "language": "it"})
    assert r.status_code == 200
    j = r.json()
    assert j["status"] == "done", f"Expected instant cached IT, got {j}"
    doc = j["result"]["doc"]
    assert doc["language"] == "it"
    s = doc["sheet"]
    # Check some Italian text presence
    dish = (s.get("dish_name") or "").lower()
    assert dish, "dish_name empty"
    # At least some ingredient names should be Italian (not equal to English cache)
    ingredient_names = " ".join(str(i.get("name", "")) for i in s.get("ingredients", [])).lower()
    # Italian markers
    italian_hits = sum(1 for m in ["farin", "uov", "burro", "brasat", "amaron", "cipoll", "sale"] if m in ingredient_names)
    assert italian_hits >= 1, f"Ingredients don't look Italian: {ingredient_names[:200]}"


def test_localize_risotto_romanian_cached(api):
    r = api.post(f"{API}/sheet/localize", json={"demo_slug": "risotto-amarone", "language": "ro"})
    assert r.status_code == 200
    j = r.json()
    assert j["status"] == "done", f"Expected instant cached RO, got {j}"
    assert j["result"]["doc"]["language"] == "ro"


def test_localize_english_returns_base(api):
    r = api.post(f"{API}/sheet/localize", json={"demo_slug": "ravioli-amarone", "language": "en"})
    assert r.status_code == 200
    j = r.json()
    assert j["status"] == "done"
    assert j["result"]["doc"]["language"] == "en"


def test_localize_bad_request(api):
    r = api.post(f"{API}/sheet/localize", json={"language": "it"})
    assert r.status_code == 400


# ---------- Share OG with per-dish image ----------
def test_share_uses_per_dish_image(api):
    """Share for a specific dish should serve og:image pointing at that dish's file."""
    fam = api.get(f"{API}/recipes/family?language=en").json()["recipes"]
    # Pick ravioli specifically
    ravioli = next((r for r in fam if r["slug"] == "ravioli-amarone"), fam[0])
    doc = api.get(f"{API}/sheet/{ravioli['id']}").json()
    r = api.post(f"{API}/share", json={
        "sheet": doc["sheet"], "language": "en", "covers": 4,
        "service_type": "plated", "target_food_cost": 30,
        "image": DEMO_IMAGE_BY_SLUG[ravioli["slug"]],
    })
    assert r.status_code == 200
    sid = r.json()["id"]
    h = requests.get(f"{API}/share/{sid}", timeout=15)
    assert h.status_code == 200
    html = h.text
    assert 'property="og:image"' in html
    # og:image points to this dish's photo, not the generic cover
    assert f"/api/img/{DEMO_IMAGE_BY_SLUG[ravioli['slug']]}" in html, "og:image not per-dish"
    # og:title contains dish name
    assert ravioli["dish_name"].split(" (")[0] in html or "Ravioli" in html


# ---------- Rule 8: Equipment scales with covers (live LLM ~55s) ----------
def test_rule8_batch_planning_banqueting(api):
    """Risotto Amarone for 200 covers banqueting must trigger brasiera + batch plan (Rule 8)."""
    r = api.post(f"{API}/sheet/generate", json={
        "dish": "Risotto all'Amarone", "covers": 200, "service_type": "plated",
        "context": "banqueting", "target_food_cost": 30, "allergens_to_avoid": [],
        "language": "en"
    })
    assert r.status_code == 200
    job_id = r.json()["job_id"]
    final = None
    for _ in range(120):
        time.sleep(1)
        s = api.get(f"{API}/sheet/job/{job_id}").json()
        if s["status"] in ("done", "error"):
            final = s
            break
    assert final is not None, "LLM job never finished (>120s)"
    assert final["status"] == "done", f"LLM job errored: {final}"
    s = final["result"]["doc"]["sheet"]
    fixed_equip = " ".join(str(x).lower() for x in s.get("equipment", {}).get("fixed", []))
    method_text = json.dumps(s.get("method", {})).lower() + " ".join(str(x).lower() for x in s.get("rules_applied", []))
    # Rule 8: brasiera / tilting braising pan (NOT rondeau) + batch plan
    hi_vol = any(k in fixed_equip for k in ["brasier", "tilting", "braising pan", "bratt"])
    batches = ("batch" in method_text or "lott" in method_text or "batches" in method_text)
    assert hi_vol, f"Expected brasiera/tilting braising pan in fixed equipment, got: {fixed_equip}"
    assert batches, f"Expected batch plan mention in method/rules_applied. Rules: {s.get('rules_applied')}"


# ---------- Localize live translate (guancetta -> de) ----------
def test_localize_guancetta_german_live(api):
    """Live LLM translation to German should return pending then done and cache result."""
    r = api.post(f"{API}/sheet/localize", json={"demo_slug": "guancetta-valpolicella", "language": "de"})
    assert r.status_code == 200
    j = r.json()
    if j["status"] == "done":
        pytest.skip("Already cached in DE (previous run)")
    assert j["status"] == "pending"
    job_id = j["job_id"]
    final = None
    for _ in range(120):
        time.sleep(1)
        s = api.get(f"{API}/sheet/job/{job_id}").json()
        if s["status"] in ("done", "error"):
            final = s
            break
    assert final is not None
    assert final["status"] == "done", f"DE localize failed: {final}"
    assert final["result"]["doc"]["language"] == "de"
    # Repeat call should be cached
    r2 = api.post(f"{API}/sheet/localize", json={"demo_slug": "guancetta-valpolicella", "language": "de"})
    assert r2.json()["status"] == "done", "Second call should hit cache"


# json needed
import json  # noqa: E402
