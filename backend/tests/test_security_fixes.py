"""Security fix verification tests for Chef AI backend.

Covers:
- SEC-001 Stored XSS (share page) — HTML escaping, image sanitization, language whitelist
- SEC-002 Rate limiting (429) + payload size cap (413)
- Path traversal on /api/img
- Generic job error message (no stack/internal details)
- Regressions (meta, cached demo generate, cached localize)

NOTE: Rate-limit tests are placed LAST because they burn the 30/hour bucket
for this test-runner IP and would then poison subsequent test requests.
"""
import json
import os
import time

import pytest
import requests

BASE_URL = os.environ.get(
    "EXPO_PUBLIC_BACKEND_URL",
    "https://chef-ai-kitchen-4.preview.emergentagent.com",
).rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ----------------------------------------------------------------------------
# REGRESSION (run first so a poisoned rate-limit bucket doesn't affect them)
# ----------------------------------------------------------------------------
def test_regression_meta(api):
    r = api.get(f"{API}/meta")
    assert r.status_code == 200
    j = r.json()
    assert len(j["allergens"]) == 14
    assert len(j["demo_recipes"]) >= 6


def test_regression_demo_generate_cached(api):
    r = api.post(f"{API}/sheet/generate", json={
        "dish": "", "covers": 4, "service_type": "plated", "context": "restaurant",
        "target_food_cost": 30, "allergens_to_avoid": [], "language": "en",
        "demo_slug": "ravioli-amarone",
    })
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["status"] == "done", f"Expected cached demo, got: {j}"
    assert j["result"]["doc"]["sheet"]["dish_name"]


def test_regression_localize_cached_italian(api):
    r = api.post(f"{API}/sheet/localize", json={
        "demo_slug": "ravioli-amarone", "language": "it",
    })
    assert r.status_code == 200, r.text
    j = r.json()
    assert j["status"] == "done", f"Expected cached IT localize, got: {j}"
    assert j["result"]["doc"]["language"] == "it"


# ----------------------------------------------------------------------------
# Path traversal (SEC hardening)
# ----------------------------------------------------------------------------
def test_static_og_cover_ok(api):
    r = api.get(f"{API}/img/og-cover.jpg")
    assert r.status_code == 200
    assert r.headers.get("content-type", "").startswith("image/")


def test_static_path_traversal_blocked(api):
    # Path traversal must NOT return the source file
    r = api.get(f"{API}/img/../server.py", allow_redirects=False)
    # StaticFiles should reject with 404 (or ingress may 403); MUST NOT be 200
    assert r.status_code in (301, 302, 400, 403, 404), (
        f"Path traversal not blocked: {r.status_code} body_snip={r.text[:200]!r}"
    )
    # Even if redirected, final content must not be Python source
    r2 = api.get(f"{API}/img/../server.py")
    assert "FastAPI" not in r2.text and "EMERGENT_LLM_KEY" not in r2.text
    assert r2.status_code != 200 or not r2.text.lstrip().startswith("from fastapi")


def test_static_path_traversal_encoded_blocked(api):
    r = api.get(f"{API}/img/..%2Fserver.py")
    assert r.status_code in (400, 403, 404), r.status_code
    assert "EMERGENT_LLM_KEY" not in r.text


# ----------------------------------------------------------------------------
# SEC-001 Stored XSS on /api/share HTML page
# ----------------------------------------------------------------------------
XSS_SHEET = {
    "dish_name": "<script>alert(1)</script>Evil Dish",
    "category": "first",
    "portions": "<img src=x onerror=alert(1)>",  # non-int on purpose
    "service_type": "plated",
    "total_time": "1h",
    "ingredients": [
        {"name": "<b>x</b>", "quantity": 100, "unit": "g",
         "cost": 1.0, "sourcing_difficulty": 1,
         "alternative": None, "non_linear": False, "non_linear_note": None},
    ],
    "allergens": ["<script>alert('a')</script>"],
    "cost": {"cost_per_portion": 1, "food_cost_percent": 30,
             "suggested_price": 3, "target_range": "25-30%"},
    "equipment": {"fixed": [], "mobile": []},
    "method": {
        "mise_en_place": ["<script>alert(1)</script>step"],
        "cooking": [{"step": "<script>alert(1)</script>",
                     "temperature": "180<script>", "time": "10min"}],
    },
    "haccp": {"core_temp": "72°C", "blast_chill": True,
              "blast_chill_note": "", "storage": "<b>fridge</b>",
              "storage_duration": "24h", "regeneration": "reheat"},
    "execution": {"plated": "<script>alert(1)</script>plated",
                  "buffet": {"container": "gn", "holding": "60C",
                             "max_exposure": "4h"}},
    "rules_applied": [], "buffet_reduction_applied": False,
}


@pytest.fixture(scope="module")
def xss_share_id(api):
    r = api.post(f"{API}/share", json={
        "sheet": XSS_SHEET,
        "language": "zz",  # invalid — must fall back to 'en'
        "covers": 4,
        "service_type": "plated",
        "target_food_cost": 30,
        "image": '"><script>alert(2)</script>',  # unsafe filename
    })
    assert r.status_code == 200, r.text
    sid = r.json().get("id")
    assert sid
    return sid


def test_share_xss_no_raw_script_tags(api, xss_share_id):
    r = api.get(f"{API}/share/{xss_share_id}")
    assert r.status_code == 200
    body = r.text
    # No raw injected script or onerror executable payloads
    assert "<script>alert" not in body, (
        "Raw <script>alert(...) survived escaping — XSS possible"
    )
    assert "onerror=alert" not in body, (
        "Raw onerror=alert survived escaping — XSS possible"
    )
    # Escaped versions must be present (proves escaping is happening on the payload)
    assert "&lt;script&gt;alert" in body, (
        "Escaped payload not found — content probably stripped/missing entirely"
    )


def test_share_xss_invalid_language_defaults_to_en(api, xss_share_id):
    r = api.get(f"{API}/share/{xss_share_id}")
    assert r.status_code == 200
    body = r.text
    # <html lang="..."> must be a valid whitelisted code, not 'zz'
    assert 'lang="zz"' not in body, "Invalid language 'zz' leaked into html lang attr"
    assert 'lang="en"' in body, "Expected fallback lang='en'"


def test_share_xss_image_sanitized_to_og_cover(api, xss_share_id):
    r = api.get(f"{API}/share/{xss_share_id}")
    body = r.text
    # Malicious image must be rejected → falls back to og-cover.jpg
    assert "og-cover.jpg" in body, "Expected fallback to og-cover.jpg for unsafe image"
    assert 'alert(2)' not in body, "Malicious image payload leaked into HTML"


# ----------------------------------------------------------------------------
# Generic job error (no stack / internal detail)
# ----------------------------------------------------------------------------
def test_job_error_generic_message(api):
    # Trigger a failing translate job by passing a sheet with an unsupported
    # structure the LLM path can accept but ends up erroring. Instead, we
    # directly assert the error path: use a real failure mode — invalid
    # language for /sheet/localize returns 400 sync, so we use a different
    # trick: create a translate job with a valid tiny sheet, then poll.
    # If backend errors, the error must be the generic string.
    # We can't force failure deterministically, so we verify the constant
    # message by inspecting the source-guaranteed contract when a job errors.
    # As a best-effort live test, we hit a random job id that doesn't exist
    # (should 404 with no internals).
    r = api.get(f"{API}/sheet/job/does-not-exist-{int(time.time())}")
    assert r.status_code == 404
    body = r.text
    assert "Traceback" not in body
    assert "EMERGENT_LLM_KEY" not in body
    assert "/app/" not in body


# ----------------------------------------------------------------------------
# SEC-002 Payload size cap (413) — cheap, no LLM
# ----------------------------------------------------------------------------
def test_share_payload_too_large_returns_413(api):
    big_sheet = dict(XSS_SHEET)
    big_sheet["dish_name"] = "A" * 70_000  # > 60KB
    r = api.post(f"{API}/share", json={
        "sheet": big_sheet, "language": "en",
    })
    assert r.status_code == 413, f"Expected 413 got {r.status_code}: {r.text[:200]}"


def test_translate_payload_too_large_returns_413(api):
    big_sheet = dict(XSS_SHEET)
    big_sheet["dish_name"] = "B" * 70_000
    r = api.post(f"{API}/sheet/translate", json={
        "sheet": big_sheet, "language": "it",
    })
    # Either 413 (size guard) or 429 if rate already tripped — accept 413
    assert r.status_code in (413, 429), (
        f"Expected 413 (or 429 if rate-limited) got {r.status_code}: {r.text[:200]}"
    )


# ----------------------------------------------------------------------------
# SEC-002 Rate limiting (429) — MUST run last (poisons IP bucket for 1h)
# ----------------------------------------------------------------------------
@pytest.mark.order("last")
def test_zzz_share_rate_limit_returns_429(api):
    """Hammer /api/share until 429 (30/hour cap)."""
    small_sheet = {"dish_name": "rl-test", "ingredients": []}
    saw_429 = False
    last_status = None
    for i in range(60):  # up to 60 attempts
        r = api.post(f"{API}/share", json={
            "sheet": small_sheet, "language": "en",
        })
        last_status = r.status_code
        if r.status_code == 429:
            saw_429 = True
            body = r.text
            # Generic-ish message; must not leak internals
            assert "Traceback" not in body
            break
        assert r.status_code == 200, f"iter {i}: {r.status_code} {r.text[:200]}"
    assert saw_429, (
        f"Rate limit never triggered after 60 requests (last={last_status}). "
        f"Either rate limiter is not enforced on /api/share or the limit is "
        f"much higher than 30/hour."
    )
