// Turns raw OCR text into a list of ingredient phrases.

const HEADING = "(?:komposisi|ingredients?|bahan[- ]bahan|daftar bahan)";
// Bilingual packs print both: "KOMPOSISI / INGREDIENTS:"
const START = new RegExp(`(?:\\b${HEADING}\\b(?:\\s*[/|(]\\s*${HEADING}\\b\\)?)?\\s*[:;.]?|\\bbahan\\s*:)`, "i");
// A new sentence like "Mengandung gandum, susu." is the allergen note. Inside the list
// ("krim, mengandung susu") the same word is part of an ingredient.
const ALLERGENS = /(?:\.\s*(?:mengandung|MENGANDUNG|Mengandung|contains|CONTAINS|Contains)|\n\s*(?:Mengandung|Contains))\b/;
const END =
  /\b(?:informasi (?:alergen|nilai gizi)|mengandung alergen|mungkin mengandung|diproduksi (?:oleh|menggunakan|di)|allergen information|may contain|made in a|manufactured (?:by|in)|nutrition facts|baik digunakan|best before|simpan di|berat bersih|net weight)\b/i;

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export type Part = { text: string; hasDetails: boolean };

/** `hasDetails` marks a name followed by brackets, like "pengemulsi (lesitin kedelai)". */
export function splitIngredients(raw: string): Part[] {
  let text = raw;
  const start = text.match(START);
  if (start) text = text.slice(start.index! + start[0].length);
  const end = text.match(END);
  if (end) text = text.slice(0, end.index);
  const allergens = text.match(ALLERGENS);
  if (allergens) text = text.slice(0, allergens.index);

  text = text
    .replace(/([a-z])-\s*\n\s*([a-z])/gi, "$1$2") // word broken over two lines
    .replace(/\s+/g, " ")
    // Tesseract sometimes reads a first letter twice: "wWhey"
    .replace(/\b([a-z])([A-Z])(?=[a-z])/g, (both, a, b) => (b.toLowerCase() === a ? a : both))
    .replace(/\d+(?:[.,]\d+)?\s*%/g, " ") // 12,5%
    .replace(/(\d),(?=\d)/g, "$1\u0000"); // keep the comma in 1,2-propanadiol

  const parts: Part[] = [];
  const seen = new Set<string>();
  for (const m of text.matchAll(/([^,;:()[\]{}•·|.]+)([,;:()[\]{}•·|.]?)/g)) {
    const phrase = m[1]
      .replace(/\u0000/g, ",")
      .replace(/\s\d+,\d+\s*$/, "") // "2,5%" misread as "2,595"
      .replace(/^\s*(?:mengandung|contains?|dan|and)\s+/i, "")
      .replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi, "")
      .replace(/\s+/g, " ");
    const key = normalize(phrase);
    // Single letters and bare numbers are OCR noise.
    if (key.length < 2 || !/[a-z]/.test(key) || seen.has(key)) continue;
    seen.add(key);
    parts.push({ text: phrase, hasDetails: /[([{:]/.test(m[2]) });
  }
  return parts;
}
