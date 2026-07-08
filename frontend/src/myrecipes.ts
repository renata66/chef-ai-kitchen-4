import { storage } from "@/src/utils/storage";

export type MyRecipe = { id: string; name: string; category?: string; lang: string; ts: number };

const KEY = "myRecipes";

export async function getMyRecipes(): Promise<MyRecipe[]> {
  const raw = await storage.getItem<string>(KEY, "");
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export async function saveMyRecipe(r: MyRecipe): Promise<void> {
  const list = await getMyRecipes();
  const next = [r, ...list.filter((x) => x.id !== r.id)].slice(0, 100);
  await storage.setItem(KEY, JSON.stringify(next));
}

export async function removeMyRecipe(id: string): Promise<void> {
  const list = await getMyRecipes();
  await storage.setItem(KEY, JSON.stringify(list.filter((x) => x.id !== id)));
}
