import { normalize } from "./split";
import type { Ingredient } from "./types";

const spelling = (s: string) => normalize(s).replace(/cokelat/g, "coklat");

export function searchIngredients(ingredients: Ingredient[], query: string): Ingredient[] {
  const q = spelling(query);
  return q ? ingredients.filter((i) => spelling(i.name).includes(q) || spelling(i.english).includes(q)) : ingredients;
}
