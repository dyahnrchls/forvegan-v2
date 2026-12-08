import type { Match } from "./types";

export type Verdict = {
  kind: "vegan" | "not_vegan" | "unsure" | "unidentified";
  /** True when the answer would change without the AI guesses. */
  guessed: boolean;
};

function decide(matches: Match[]): Verdict["kind"] {
  if (matches.some((m) => m.category === "not_vegan")) return "not_vegan";
  // Nothing recognised: probably not an ingredient list.
  if (matches.every((m) => m.category === "unknown")) return "unidentified";
  if (matches.some((m) => m.category !== "vegan")) return "unsure";
  return "vegan";
}

export function getVerdict(matches: Match[]): Verdict {
  const kind = decide(matches);
  const withoutAi = decide(matches.map((m) => (m.how === "ai" ? { ...m, category: "unknown" } : m)));
  return { kind, guessed: kind !== withoutAi };
}
