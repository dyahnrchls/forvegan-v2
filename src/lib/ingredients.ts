import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseIngredients } from "./csv";
import { getSupabase } from "./supabase";
import type { Ingredient } from "./types";

const PAGE = 1000; // Supabase returns at most 1,000 rows per request

async function fromSupabase(): Promise<Ingredient[] | null> {
  const db = getSupabase();
  if (!db) return null;
  const rows: Ingredient[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("ingredients")
      .select("id, name, category, english, note")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    rows.push(...(data as Ingredient[]));
    if (data.length < PAGE) return rows.length ? rows : null;
  }
}

/** Reads Supabase, or the CSV in the repo if it's missing, empty or paused (free projects pause when idle). */
export async function getIngredients(): Promise<Ingredient[]> {
  try {
    const rows = await fromSupabase();
    if (rows) return rows;
  } catch (error) {
    console.error("Supabase unavailable, using the bundled CSV:", error);
  }
  return parseIngredients(await readFile(path.join(process.cwd(), "data/ingredients.csv"), "utf8"));
}
