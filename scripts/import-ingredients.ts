// Makes the Supabase `ingredients` table match data/ingredients.csv. Safe to run again.
import { readFileSync } from "node:fs";
import { parseIngredients } from "../src/lib/csv";
import { getSupabase } from "../src/lib/supabase";

async function main() {
  const db = getSupabase();
  if (!db) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");

  const rows = parseIngredients(readFileSync("data/ingredients.csv", "utf8"));
  const { error } = await db.from("ingredients").upsert(rows);
  if (error) throw new Error(error.message);

  const ids = rows.map((r) => r.id).join(",");
  const { count, error: deleteError } = await db
    .from("ingredients")
    .delete({ count: "exact" })
    .not("id", "in", `(${ids})`);
  if (deleteError) throw new Error(deleteError.message);

  console.log(`Imported ${rows.length} ingredients, removed ${count ?? 0} that aren't in the CSV.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
