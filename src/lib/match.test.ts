import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseIngredients } from "./csv";
import { createMatcher } from "./match";
import { searchIngredients } from "./search";
import { splitIngredients } from "./split";
import { getVerdict } from "./verdict";

const list = parseIngredients(readFileSync("data/ingredients.csv", "utf8"));
const matchAll = createMatcher(list);
const scan = (text: string) => matchAll(splitIngredients(text));
const one = (text: string) => scan(text)[0];

describe("dataset", () => {
  it("parses every row, including quoted names", () => {
    expect(list).toHaveLength(988);
    expect(list[1]).toEqual({
      id: 2, name: "1,2-propanadiol", category: "vegan", english: "1,2-Propanediol (propylene glycol)", note: "",
    });
  });
});

describe("splitIngredients", () => {
  const texts = (s: string) => splitIngredients(s).map((p) => p.text);

  it("keeps only the ingredient list", () => {
    expect(texts("Biskuit Enak\nKomposisi: gula, garam.\nInformasi alergen: susu")).toEqual(["gula", "garam"]);
  });
  it("handles brackets, percentages, line breaks and duplicates", () => {
    expect(texts("Tepung terigu (25,5%), pengemulsi (lesitin ke-\ndelai), gula\npasir, Gula Pasir")).toEqual([
      "Tepung terigu", "pengemulsi", "lesitin kedelai", "gula pasir",
    ]);
  });
  it("drops a percentage whose % sign was misread", () => {
    expect(texts("susu bubuk skim 2,595, gula")).toEqual(["susu bubuk skim", "gula"]);
  });
  it("fixes a first letter that was read twice", () => {
    expect(texts("wWhey bubuk, gula")).toEqual(["whey bubuk", "gula"]);
  });
  it("keeps a comma inside a chemical name", () => {
    expect(texts("gula, 1,2-propanadiol")).toEqual(["gula", "1,2-propanadiol"]);
  });
});

describe("matching", () => {
  it("matches exact names", () => {
    expect(one("Susu Skim")).toMatchObject({ category: "not_vegan", how: "exact" });
  });
  it("forgives OCR typos and lost spaces", () => {
    expect(one("gelatln")).toMatchObject({ matched: "gelatin", how: "fuzzy" });
    expect(one("whey bubk")).toMatchObject({ matched: "whey bubuk", how: "fuzzy" });
    expect(one("sususkim")).toMatchObject({ matched: "susu skim", how: "fuzzy" });
  });
  it("doesn't mix up short names and codes", () => {
    expect(one("vitamin c").category).toBe("vegan");
    expect(one("e322").matched).not.toBe("e325");
    expect(one("sukralosa").matched).not.toBe("sukrosa");
  });
  it("finds an animal ingredient inside a longer phrase", () => {
    expect(one("gelatin ikan nila beku")).toMatchObject({ category: "not_vegan", how: "contains" });
  });
  it("ignores the additive's role", () => {
    expect(one("pengemulsi lesitin kedelai")).toMatchObject({ category: "vegan" });
    expect(scan("pengemulsi (lesitin kedelai)").map((m) => m.text)).toEqual(["lesitin kedelai"]);
  });
  it("doesn't judge by a broad word or call a half-understood phrase vegan", () => {
    expect(one("minyak bunga matahari").category).not.toBe("not_vegan");
    expect(one("gula xyzzy").category).toBe("unknown");
  });
  it("doesn't call plant milk an animal product", () => {
    expect(one("susu almond").category).not.toBe("not_vegan");
    expect(one("susu kambing").category).toBe("not_vegan");
  });
});

describe("English labels", () => {
  it("matches the english column, plurals and bracketed synonyms", () => {
    expect(one("Skim Milk Powder").category).toBe("not_vegan");
    expect(one("eggs")).toMatchObject({ category: "not_vegan", matched: "telur", reason: "From egg" });
    expect(one("carmine")).toMatchObject({ category: "not_vegan", matched: "cochineal" });
  });
  it("doesn't trip over plant names", () => {
    for (const name of ["almond milk", "peanut butter", "cocoa butter", "sunflower oil", "grapes", "eggplant"]) {
      expect(one(name).category, name).not.toBe("not_vegan");
    }
    expect(one("goat milk").category).toBe("not_vegan");
  });
  it("finds the honey in the thesis app's example label", () => {
    const label = `INGREDIENTS: Oats, tapioca syrup, canola oil, brown rice, semi-sweet chocolate (sugar,
      chocolate liquor, cocoa butter, soy lecithin, vanilla extract), millet, cane sugar, honey, brown rice flour,
      buckwheat, amaranth, sea salt, molasses. Allergen Information: Contains coconut and soy.`;
    const flagged = scan(label).filter((m) => m.category === "not_vegan").map((m) => m.text);
    expect(flagged).toEqual(["honey"]);
  });
});

describe("the label in the design", () => {
  const label = "KOMPOSISI / INGREDIENTS:\nTepung terlgu, gula, minyak sawit, whey bubk, bubuk kakao, pengemulsi lesitin, perisa, ekstrak bunga telang.\nMengandung gandum, susu, kedelai.";
  it("gives the results the design shows", () => {
    expect(scan(label).map((m) => [m.text, m.category])).toEqual([
      ["Tepung terlgu", "vegan"], ["gula", "vegan"], ["minyak sawit", "vegan"], ["whey bubk", "not_vegan"],
      ["bubuk kakao", "vegan"], ["lesitin", "both"], ["perisa", "both"], ["ekstrak bunga telang", "unknown"],
    ]);
  });
  it("reads its own cleaned-up list the same way", () => {
    const first = scan(label);
    expect(scan(first.map((m) => m.text).join(", "))).toEqual(first);
  });
});

describe("searchIngredients", () => {
  it("treats coklat and cokelat as the same word", () => {
    const found = searchIngredients(list, "coklat");
    const n = (c: string) => found.filter((i) => i.category === c).length;
    expect([found.length, n("vegan"), n("not_vegan"), n("both")]).toEqual([24, 18, 2, 4]);
    expect(searchIngredients(list, "cokelat")).toEqual(found);
  });
  it("searches English names", () => {
    expect(searchIngredients(list, "beeswax").map((i) => i.name)).toEqual(["lilin lebah"]);
  });
});

describe("verdict", () => {
  it("covers every outcome", () => {
    expect(getVerdict(scan("gula, garam")).kind).toBe("vegan");
    expect(getVerdict(scan("gula, madu, xyzzy")).kind).toBe("not_vegan");
    expect(getVerdict(scan("gula, xyzzy")).kind).toBe("unsure");
    expect(getVerdict(scan("lorem, ipsum")).kind).toBe("unidentified");
    expect(getVerdict([]).kind).toBe("unidentified");
  });
  it("says when it rests on an AI guess", () => {
    const [sugar] = scan("gula");
    const ai = { text: "quinoa", category: "vegan", how: "ai" } as const;
    expect(getVerdict([sugar, ai])).toEqual({ kind: "vegan", guessed: true });
    expect(getVerdict([...scan("madu"), ai])).toEqual({ kind: "not_vegan", guessed: false });
  });
});
