import type { Category, Ingredient } from "./types";

const CATEGORIES = new Set(["vegan", "not_vegan", "both"]);

/** Parses `id,name,category,english,note` rows. Fields may be quoted and contain commas. */
export function parseIngredients(csv: string): Ingredient[] {
  const [header, ...lines] = csv.replace(/^﻿/, "").trim().split(/\r?\n/);
  if (header !== "id,name,category,english,note") throw new Error(`Unexpected CSV header: ${header}`);
  return lines.map((line) => {
    const fields = [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,"]*))/g)].map((m) =>
      (m[1]?.replace(/""/g, '"') ?? m[2]).trim(),
    );
    const [id, name, category, english, note] = fields;
    if (fields.length !== 5 || !Number(id) || !name || !CATEGORIES.has(category)) {
      throw new Error(`Bad CSV row: ${line}`);
    }
    return { id: Number(id), name, category: category as Category, english, note };
  });
}
