import { normalize, type Part } from "./split";
import type { Category, Ingredient, Match } from "./types";

/** Drops a plural "s", so "eggs" finds "egg". Applied to the list and the label alike. */
const stem = (t: string) => (t.length >= 4 && /[^sui]s$/.test(t) ? t.slice(0, -1) : t);
const tokenize = (s: string) => normalize(s).split(" ").filter(Boolean).map(stem);
const words = (s: string) => new Set(tokenize(s));

// What an additive does, not what it's made of. Ignored next to a real name.
const ROLES =
  /\b(?:pengemulsi|emulsifiers?|penstabil|stabili[sz]ers?|pengental|thickeners?|(?:bahan )?pengawet|preservatives?|pewarna|pemanis(?: buatan)?|sweeteners?|(?:bahan )?pengembang|(?:raising|leavening|anticaking) agents?|antioksidan|antioxidants?|pengatur keasaman|acidity regulators?|penguat rasa|flavou?r enhancers?|sekuestran|humektan|humectants?|antikempal)\b/g;
const withoutRoles = (text: string) => normalize(text).replace(ROLES, " ");

// Doesn't change whether something is vegan.
const NEUTRAL = words(`
  bubuk segar kering organik murni halus kasar giling cincang parut utuh asli ekstrak sari
  powder fresh dried organic pure whole ground extract`);

// Too broad to judge a longer phrase by: "minyak" (oil) is not vegan in the dataset,
// but "minyak bunga matahari" is sunflower oil.
const TOO_BROAD = words(`
  minyak lemak protein enzim vitamin mineral gel perisa alami warna elastis kulit alkohol
  karbohidrat stearat palmitat kalium kalsium anggur jarak pelapis sereal
  oil fat enzyme flavour flavouring flavor natural colour color coating cereal leather alcohol
  stearate palmitate potassium calcium seasoning castor wine fruit hydrogenated`);

// "susu kedelai" and "soy milk": the animal word alone would give the wrong answer.
const DAIRY_ID = words("susu krim mentega keju yogurt yoghurt");
const DAIRY_EN = words("milk cream butter cheese yogurt yoghurt");
const PLANT = words(`
  kedelai soya almond oat kelapa kacang beras mete mede kakao nabati vegan
  soy soybean coconut peanut nut cashew rice cocoa cacao shea plant based`);
const NEGATION = words("non tanpa bebas pengganti free without");

// Parts of the english column that mean something else on their own.
const NOT_ALIASES = new Set(["wax", "liquid", "unspecified", "oil", "mineral", "mineral mix", "grapes"]);

/** "Cochineal (carmine)" -> itself, "Cochineal", "carmine". "Clams / shellfish" -> both. */
function aliases(english: string): string[] {
  const bracket = english.match(/^(.+?) \(([^()]+)\)$/);
  const simple = bracket && !/,|\b(?:and|with|contains|source)\b/i.test(bracket[2]);
  const names = simple ? [bracket[1], bracket[2]] : english.split(" / ");
  return [english, ...names].filter((n) => !NOT_ALIASES.has(n.toLowerCase()));
}

const CAUTION: Record<Category, number> = { not_vegan: 2, both: 1, vegan: 0 };

function distance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return prev[b.length];
}

/** Typos between two words, or Infinity if they're different words. */
function typos(a: string, b: string, inPhrase: boolean): number {
  if (a === b) return 0;
  // Short words and codes must be exact: vitamin c/d, e322/e325.
  const shortest = Math.min(a.length, b.length);
  // With other words to confirm it, a four-letter word may miss a letter: "whey bubk".
  const droppedLetter = inPhrase && shortest === 4 && a.length !== b.length;
  const allowed = droppedLetter ? 1 : shortest < 5 ? 0 : shortest < 10 ? 1 : 2;
  if (!allowed || /\d/.test(a + b) || Math.abs(a.length - b.length) > allowed) return Infinity;
  const d = distance(a, b);
  return d <= allowed ? d : Infinity;
}

type Entry = Ingredient & { tokens: string[]; joined: string };
type Hit = { entry: Entry; typos: number };

export function createMatcher(ingredients: Ingredient[]) {
  const byLength = new Map<number, Entry[]>();
  const byName = new Map<string, Entry>();
  const byJoined = new Map<string, Entry>();
  // Most cautious first, so it wins when two names normalize to the same text.
  const sorted = [...ingredients].sort((a, b) => CAUTION[b.category] - CAUTION[a.category]);
  // Dataset names go in before the English aliases, so a name beats an alias.
  const names = [
    ...sorted.map((item) => ({ item, name: item.name })),
    ...sorted.flatMap((item) => aliases(item.english).map((name) => ({ item, name }))),
  ];
  for (const { item, name } of names) {
    const tokens = tokenize(name);
    const key = tokens.join(" ");
    if (!key || byName.has(key)) continue;
    const entry = { ...item, tokens, joined: tokens.join("") };
    byName.set(key, entry);
    if (!byJoined.has(entry.joined)) byJoined.set(entry.joined, entry);
    byLength.set(tokens.length, [...(byLength.get(tokens.length) ?? []), entry]);
  }
  const longest = Math.max(0, ...byLength.keys());

  function find(tokens: string[]): Hit | undefined {
    const exact = byName.get(tokens.join(" "));
    if (exact) return { entry: exact, typos: 0 };
    let best: Hit | undefined;
    for (const entry of byLength.get(tokens.length) ?? []) {
      let total = 0;
      for (let i = 0; i < tokens.length && total < Infinity; i++) total += typos(tokens[i], entry.tokens[i], tokens.length > 1);
      const closer = total < (best?.typos ?? Infinity);
      const safer = best && total === best.typos && CAUTION[entry.category] > CAUTION[best.entry.category];
      if (closer || safer) best = { entry, typos: total };
    }
    return best;
  }

  const result = (text: string, how: Match["how"], { category, name, english, note }: Entry): Match => ({
    text,
    category,
    how,
    matched: name,
    english,
    reason: note || undefined,
  });

  function matchPhrase(text: string): Match {
    const unknown: Match = { text, category: "unknown", how: "none" };

    const all = tokenize(text);
    const whole = find(all);
    if (whole) return result(text, whole.typos ? "fuzzy" : "exact", whole.entry);
    // OCR dropped or added a space: "gulapasir".
    const joined = all.join("");
    const spaced = joined.length >= 6 ? byJoined.get(joined) : undefined;
    if (spaced) return result(text, "fuzzy", spaced);

    const tokens = tokenize(withoutRoles(text));
    if (!tokens.length) return unknown;
    if (tokens.length < all.length) {
      const named = find(tokens);
      // Show "lesitin" for "pengemulsi lesitin": the role adds nothing to the answer.
      const name = text.replace(new RegExp(ROLES.source, "gi"), " ").replace(/\s+/g, " ").trim();
      if (named) return result(name, named.typos ? "fuzzy" : "exact", named.entry);
    }

    const misleading = tokens.some(
      (t, i) =>
        NEGATION.has(t) ||
        (DAIRY_ID.has(t) && PLANT.has(tokens[i + 1])) ||
        (DAIRY_EN.has(t) && PLANT.has(tokens[i - 1])),
    );
    if (misleading) return unknown;

    // Look for list names inside the phrase, longest first.
    const used = tokens.map(() => false);
    const hits: Entry[] = [];
    for (let size = Math.min(longest, tokens.length - 1); size > 0; size--) {
      for (let i = 0; i + size <= tokens.length; i++) {
        if (used.slice(i, i + size).some(Boolean)) continue;
        const slice = tokens.slice(i, i + size);
        if (slice.every((t) => NEUTRAL.has(t) || TOO_BROAD.has(t))) continue;
        const hit = find(slice);
        if (!hit) continue;
        hits.push(hit.entry);
        used.fill(true, i, i + size);
      }
    }
    if (!hits.length) return unknown;

    const worst = hits.reduce((a, b) => (CAUTION[b.category] > CAUTION[a.category] ? b : a));
    // One animal ingredient settles it. Anything else needs every word explained.
    const explained = tokens.every((t, i) => used[i] || NEUTRAL.has(t));
    if (worst.category !== "not_vegan" && !explained) return unknown;
    return result(text, "contains", worst);
  }

  return function matchAll(parts: Part[]): Match[] {
    const results = parts.flatMap(({ text, hasDetails }) => {
      // "pengemulsi (lesitin kedelai)": judge what's in the brackets instead.
      if (hasDetails && !withoutRoles(text).trim()) return [];
      const whole = matchPhrase(text);
      if (whole.how === "exact" || whole.how === "fuzzy") return [whole];
      const pieces = /\bmono\s+(?:dan|and)\s+di/i.test(text) ? [text] : text.split(/\s+(?:dan|and|&)\s+/i);
      return pieces.length > 1 ? pieces.map(matchPhrase) : [whole];
    });
    const seen = new Set<string>();
    return results.filter((r) => {
      const key = normalize(r.text);
      return key && !seen.has(key) && seen.add(key);
    });
  };
}
