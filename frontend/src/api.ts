const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

export type Ingredient = {
  name: string;
  quantity: number;
  unit: string;
  sourcing_difficulty: number;
  alternative: string | null;
  cost: number;
  non_linear: boolean;
  non_linear_note: string | null;
};

export type Sheet = {
  dish_name: string;
  proposed_reason?: string | null;
  category: string;
  portions: number;
  service_type: string;
  context: string;
  execution_difficulty: { level: number; reason: string };
  sourcing_difficulty: number;
  total_time: string;
  ingredients: Ingredient[];
  allergens: string[];
  cost: { cost_per_portion: number; food_cost_percent: number; suggested_price: number; target_range: string };
  equipment: { fixed: string[]; mobile: string[] };
  method: { mise_en_place: string[]; cooking: { step: string; temperature: string; time: string }[] };
  haccp: { core_temp: string; blast_chill: boolean; blast_chill_note: string; storage: string; storage_duration: string; regeneration: string };
  execution: { plated: string; buffet: { container: string; holding: string; max_exposure: string } };
  prep_plan: string[] | null;
  rules_applied: string[];
  buffet_reduction_applied: boolean;
};

export type SheetDoc = { id: string; sheet: Sheet; params: any; language: string; demo_slug?: string; is_family?: boolean };

export type GenParams = {
  dish: string;
  ingredients_text?: string;
  exclude_dishes?: string[];
  covers: number;
  service_type: string;
  context: string;
  target_food_cost: number;
  allergens_to_avoid: string[];
  language: string;
  demo_slug?: string;
};

async function post(path: string, body: any) {
  const res = await fetch(`${BASE}/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function pollJob(jobId: string): Promise<any> {
  for (let i = 0; i < 120; i++) {
    await sleep(2000);
    const res = await fetch(`${BASE}/api/sheet/job/${jobId}`);
    if (!res.ok) continue;
    const j = await res.json();
    if (j.status === "done") return j.result;
    if (j.status === "error") throw new Error(j.error || "Failed");
  }
  throw new Error("Timed out. Please try again.");
}

export async function generateSheet(p: GenParams): Promise<SheetDoc> {
  const r = await post("/sheet/generate", p);
  const result = r.status === "done" ? r.result : await pollJob(r.job_id);
  return result.doc;
}

export async function translateSheet(sheet: Sheet, language: string): Promise<{ sheet: Sheet; language: string }> {
  const r = await post("/sheet/translate", { sheet, language });
  return r.status === "done" ? r.result : await pollJob(r.job_id);
}

export async function getSheet(id: string): Promise<SheetDoc> {
  const res = await fetch(`${BASE}/api/sheet/${id}`);
  if (!res.ok) throw new Error("Sheet not found");
  return res.json();
}

export async function getMeta(): Promise<{ allergens: string[]; languages: Record<string, string>; demo_recipes: { slug: string; dish: string }[] }> {
  const res = await fetch(`${BASE}/api/meta`);
  return res.json();
}

export async function getFamilyRecipes(language: string): Promise<{ recipes: { id: string; slug: string; dish_name: string; category: string; total_time: string }[] }> {
  const res = await fetch(`${BASE}/api/recipes/family?language=${language}`);
  return res.json();
}

export async function duplicateSheet(id: string): Promise<SheetDoc> {
  const res = await fetch(`${BASE}/api/sheet/${id}/duplicate`, { method: "POST" });
  if (!res.ok) throw new Error("Duplicate failed");
  return res.json();
}

export async function checkAllergens(text: string, language: string): Promise<{ dishes: { name: string; ingredients: string[]; allergens: string[]; cross_contamination: string[] }[] }> {
  const r = await post("/allergen/check", { text, language });
  return r.status === "done" ? r.result : await pollJob(r.job_id);
}

export async function localizeSheet(a: { id?: string; demo_slug?: string; language: string }): Promise<SheetDoc> {
  const r = await post("/sheet/localize", a);
  const result = r.status === "done" ? r.result : await pollJob(r.job_id);
  return result.doc;
}

export async function createShare(payload: { sheet: Sheet; language: string; covers: number; service_type: string; target_food_cost: number; image?: string }): Promise<string> {
  const r = await post("/share", payload);
  return `${BASE}/api/share/${r.id}`;
}

export const EU_ALLERGENS = [
  "Cereals containing gluten", "Crustaceans", "Eggs", "Fish", "Peanuts",
  "Soybeans", "Milk", "Nuts", "Celery", "Mustard", "Sesame seeds",
  "Sulphur dioxide and sulphites", "Lupin", "Molluscs",
];
