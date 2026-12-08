"use client";

import { useMemo, useState } from "react";
import { issueUrl } from "@/lib/links";
import { searchIngredients } from "@/lib/search";
import type { Category, Ingredient } from "@/lib/types";
import { Icon, Pill } from "./ui";

const FIRST = 10;
const MORE = 50;
const FILTERS: { value: Category | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "vegan", label: "Vegan" },
  { value: "not_vegan", label: "Not vegan" },
  { value: "both", label: "Check" },
];

export function IngredientList({ ingredients, children }: { ingredients: Ingredient[]; children: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Category | "all">("all");
  const [limit, setLimit] = useState(FIRST);

  const found = useMemo(() => searchIngredients(ingredients, query), [ingredients, query]);
  const by = (value: Category | "all") => (value === "all" ? found : found.filter((i) => i.category === value));
  const rows = by(filter);
  const shown = rows.slice(0, limit);
  const left = Math.min(MORE, rows.length - shown.length);

  return (
    <>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <div className="relative min-w-0 flex-[1_1_360px] max-sm:basis-full">
          <label htmlFor="search" className="sr-only">Search ingredients</label>
          <span className="pointer-events-none absolute top-4 left-4"><Icon name="search" size={20} /></span>
          <input
            id="search"
            type="search"
            value={query}
            placeholder="Search, e.g. coklat"
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(FIRST);
            }}
            className="min-h-[52px] w-full rounded-xl border border-line bg-white pr-4 pl-12 text-[17px] font-medium shadow-card placeholder:text-[#6b736a]"
          />
        </div>
        <div role="group" aria-label="Filter by verdict" className="flex flex-wrap gap-2">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => {
                setFilter(value);
                setLimit(FIRST);
              }}
              className={`min-h-11 rounded-[10px] border border-line px-3.5 text-sm font-semibold ${filter === value ? "bg-ink text-white" : "bg-white hover:bg-paper-light"}`}
            >
              {label} <span className="font-mono font-normal">{by(value).length}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-start gap-8">
        <div className="min-w-0 flex-[999_1_560px] max-sm:basis-full">
          <p role="status" className="mb-2.5 font-mono text-[13px] text-label">
            {rows.length ? `Showing ${shown.length} of ${rows.length}` : "Nothing found"}
            {query.trim() && ` for "${query.trim()}"`}
          </p>
          {rows.length > 0 && (
            <ul className="overflow-hidden rounded-[14px] border border-line bg-white">
              {shown.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 border-b border-line-soft px-[18px] py-3 last:border-b-0">
                  <div className="min-w-0">
                    <p className="font-semibold break-words">{i.name}</p>
                    <p className="text-[13px] text-muted">
                      {i.english} ·{" "}
                      <a href={issueUrl(`Wrong ingredient: ${i.name}`)} aria-label={`Report ${i.name}`} className="underline">Report</a>
                    </p>
                  </div>
                  <Pill category={i.category} />
                </li>
              ))}
            </ul>
          )}
          {left > 0 && (
            <button type="button" onClick={() => setLimit(limit + MORE)} className="mt-3.5 min-h-12 rounded-[10px] border border-line bg-white px-5 text-[15px] font-semibold hover:bg-paper-light">
              Show {left} more
            </button>
          )}
        </div>
        {children}
      </div>
    </>
  );
}
