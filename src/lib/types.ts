export type Category = "vegan" | "not_vegan" | "both";

export type Ingredient = {
  id: number;
  name: string; // Indonesian, as printed on labels
  category: Category;
  english: string;
  note: string; // why it isn't (always) vegan
};

export type Guess = { category: Category | "unknown"; reason: string };

export type Match = {
  /** The text from the label, cleaned up. */
  text: string;
  category: Category | "unknown";
  /** exact: same name · fuzzy: OCR typo · contains: list name inside a longer phrase · ai: a guess */
  how: "exact" | "fuzzy" | "contains" | "ai" | "none";
  /** The dataset name it matched. */
  matched?: string;
  english?: string;
  reason?: string;
};
