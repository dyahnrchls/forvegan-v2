"use client";

import { useMemo } from "react";
import { normalize } from "@/lib/split";
import type { Match } from "@/lib/types";
import { Actions, buttons, IconButton, Screen } from "../ui";

/** Splits `text` so the unsure phrases can be underlined. */
function segments(text: string, phrases: string[]) {
  const parts: { text: string; unsure: boolean }[] = [];
  let at = 0;
  for (const phrase of phrases) {
    const start = text.toLowerCase().indexOf(phrase.toLowerCase(), at);
    if (start < 0) continue;
    parts.push({ text: text.slice(at, start), unsure: false }, { text: text.slice(start, start + phrase.length), unsure: true });
    at = start + phrase.length;
  }
  return [...parts, { text: text.slice(at), unsure: false }];
}

export function ReviewScreen({
  crop,
  text,
  unsure,
  match,
  onChange,
  onCheck,
  onRetake,
  retakeLabel,
}: {
  crop: string;
  text: string;
  unsure: string[];
  match: (text: string) => Match[];
  onChange: (text: string) => void;
  onCheck: () => void;
  onRetake: () => void;
  retakeLabel: string;
}) {
  const matches = useMemo(() => match(text), [match, text]);
  const doubtful = useMemo(() => {
    const words = new Set(unsure.flatMap((w) => normalize(w).split(" ")).filter(Boolean));
    // An exact name from the list was clearly read right, however blurry it looked.
    const isDoubtful = (m: Match) => m.how === "fuzzy" || (m.how !== "exact" && normalize(m.text).split(" ").some((w) => words.has(w)));
    return new Set(matches.filter(isDoubtful).map((m) => m.text));
  }, [matches, unsure]);
  const count = `${matches.length} ingredient${matches.length === 1 ? "" : "s"}`;

  const box = "[grid-area:1/1] px-3.5 py-3 text-base leading-[1.6] whitespace-pre-wrap break-words";
  return (
    <Screen step="Step 2 of 3 · Check" left={<IconButton icon="back" label={retakeLabel} onClick={onRetake} />}>
      <section className="px-4 pt-5">
        <h1 className="text-2xl leading-tight font-bold tracking-[-0.015em]">Check what we read</h1>
        <p className="mt-2 text-[15px] leading-[1.45] text-body">
          Fix any typos before we check.{doubtful.size > 0 && " Words we weren't sure about are underlined."}
        </p>
      </section>

      <section className="px-4 pt-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={crop} alt="Your photo" className="max-h-48 min-h-24 w-full rounded-xl border border-line bg-white object-contain" />
        <label htmlFor="read-text" className="mt-4 mb-1.5 block text-sm font-bold">Ingredient text</label>
        {/* The underlines sit in a copy behind the textarea, which also makes it grow with the text. */}
        <div className="grid rounded-xl border border-line bg-white shadow-card">
          <div aria-hidden="true" className={`${box} text-transparent`}>
            {segments(text, [...doubtful]).map((s, i) => (
              <span key={i} className={s.unsure ? "underline decoration-unsure decoration-wavy underline-offset-3" : ""}>{s.text}</span>
            ))}{" "}
          </div>
          <textarea
            id="read-text"
            value={text}
            rows={1}
            spellCheck={false}
            onChange={(e) => onChange(e.target.value)}
            className={`${box} w-full resize-none overflow-hidden rounded-xl bg-transparent`}
          />
        </div>
        <p className="mt-2 text-[13px] text-muted">Tap the text to edit. We check the names as they&apos;re written on the pack.</p>
      </section>

      <section className="px-4 pt-5">
        <div className="mb-2.5 flex items-baseline justify-between">
          <h2 className="text-[17px] font-[650]">{count} found</h2>
          {matches.length > 0 && <span className="font-mono text-xs text-label">tap × to remove</span>}
        </div>
        <ul className="flex flex-wrap gap-2">
          {matches.map((m) => (
            <li
              key={normalize(m.text)}
              className={`inline-flex max-w-full items-center gap-1 rounded-full border py-1.5 pr-1 pl-3 text-sm ${
                doubtful.has(m.text) ? "border-dashed border-unsure bg-unsure-soft" : "border-line bg-white"
              }`}
            >
              <span className="min-w-0 break-words">{m.text}</span>
              <button
                type="button"
                aria-label={`Remove ${m.text}`}
                className="size-6 flex-none text-base leading-none"
                onClick={() => onChange(matches.filter((x) => x !== m).map((x) => x.text).join(", "))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      </section>

      <Actions>
        <button type="button" className={buttons.green} disabled={!matches.length} onClick={onCheck}>Check {count}</button>
        <button type="button" className={buttons.light} onClick={onRetake}>{retakeLabel}</button>
      </Actions>
    </Screen>
  );
}
