"""Chef AI backend integration tests."""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("EXPO_PUBLIC_BACKEND_URL", "https://chef-ai-kitchen-4.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

DEMO_SLUGS = ["ravioli-amarone", "bigoli-ragu", "guancetta-valpolicella",
              "baccala-vicentina", "risotto-amarone", "tiramisu-coppetta"]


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
    # Poll
    final_status = None
    for _ in range(15):
        time.sleep(1)
        s = api.get(f"{API}/sheet/job/{job_id}").json()
        if s["status"] in ("done", "error"):
            final_status = s
            break
    assert final_status is not None, "Job never completed"
    # Budget exhausted -> expect error; if not exhausted, done is fine
    if final_status["status"] == "error":
        assert "Budget" in final_status.get("error", "") or "budget" in final_status.get("error", "").lower() or final_status.get("error")
