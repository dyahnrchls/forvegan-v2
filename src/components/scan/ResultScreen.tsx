"use client";

import { useState } from "react";
import { issueUrl } from "@/lib/links";
import { normalize } from "@/lib/split";
import type { Match } from "@/lib/types";
import { getVerdict } from "@/lib/verdict";
import { Actions, buttons, IconButton, Pill, Screen } from "../ui";

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const isAi = (m: Match) => m.how === "ai";
const needsCheck = (m: Match) => m.category === "both" || m.category === "unknown";

/** Worst news first. */
function rank(m: Match): number {
  if (m.category === "not_vegan") return isAi(m) ? 1 : 0;
  if (isAi(m)) return 3;
  return needsCheck(m) ? 2 : 4;
}

function translation(m: Match): string {
  return m.english && normalize(m.english) !== normalize(m.text) ? m.english : "";
}

function Reason({ matches, kind }: { matches: Match[]; kind: ReturnType<typeof getVerdict>["kind"] }) {
  if (kind === "vegan") return <>Nothing from animals in {matches.length === 1 ? "this ingredient" : `all ${matches.length} ingredients`}.</>;
  if (kind === "unidentified") return <>We don&apos;t know {matches.length === 1 ? "this ingredient" : "any of these ingredients"} yet.</>;

  const causes = matches.filter((m) => (kind === "not_vegan" ? m.category === "not_vegan" : needsCheck(m)));
  const [first, second] = causes;
  const more = causes.length - 2;
  const names = (
    <>
      <b>{lowerFirst(first.text)}</b>
      {causes.length === 1 && translation(first) && ` (${lowerFirst(translation(first))})`}
      {second && <>{more > 0 ? ", " : " and "}<b>{lowerFirst(second.text)}</b></>}
      {more > 0 && ` and ${more} more`}
    </>
  );
  if (kind === "unsure") return <>Nothing clearly from animals, but look into {names}.</>;
  if (causes.length > 1 || !first.reason) return <>Contains {names}.</>;
  if (first.reason.startsWith("From ")) return <>Contains {names}, which comes {lowerFirst(first.reason)}.</>;
  return <>Contains {names}. {first.reason.replace(/\.?$/, ".")}</>;
}

const STYLES = {
  vegan: { title: "Vegan", likely: "Likely vegan", card: "bg-leaf text-white" },
  not_vegan: { title: "Not vegan", likely: "Likely not vegan", card: "bg-rust text-white" },
  unsure: { title: "Check first", likely: "Check first", card: "border border-ink bg-white" },
  unidentified: { title: "Can't tell", likely: "Can't tell", card: "border border-ink bg-white" },
};

const AI_LABELS = { vegan: "AI: LIKELY VEGAN", not_vegan: "AI: LIKELY NOT", both: "AI: CHECK", unknown: "AI: CHECK" };

function Row({ m, waiting }: { m: Match; waiting: boolean }) {
  const name = <p className="text-[15px] font-bold break-words first-letter:uppercase">{m.text}</p>;
  const row = "border-b border-line-soft px-3.5 py-3 last:border-b-0";
  if (isAi(m)) {
    return (
      <li className={`${row} bg-ai-soft`}>
        <div className="flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            {name}
            <p className="text-[13px] text-muted">Not in our list yet</p>
          </div>
          <span className="flex-none rounded-full bg-ai px-2.5 py-1 font-mono text-[11px] font-bold text-white">{AI_LABELS[m.category]}</span>
        </div>
        <p className="mt-2 text-[13px] leading-[1.45] text-ai-ink">
          {m.reason && `${m.reason.replace(/\.?$/, ".")} `}This is a guess, not a checked fact.
        </p>
        <a href={issueUrl(`Correction: ${m.text}`)} target="_blank" rel="noreferrer" className="mt-1.5 inline-block text-[13px] font-semibold text-ai underline">
          Suggest a correction
        </a>
      </li>
    );
  }
  const detail =
    m.category === "unknown"
      ? waiting ? "Not in our list yet · asking AI…" : "Not in our list yet"
      : [translation(m), m.reason && (translation(m) ? lowerFirst(m.reason) : m.reason)].filter(Boolean).join(" · ");
  return (
    <li className={`${row} flex items-center justify-between gap-2.5 ${m.category === "not_vegan" ? "bg-rust-soft" : ""}`}>
      <div className="min-w-0">
        {name}
        {detail && <p className="text-[13px] text-muted">{detail}</p>}
      </div>
      <Pill category={m.category} />
    </li>
  );
}

export function ResultScreen({
  matches,
  waiting,
  aiFailed,
  fromPhoto,
  onEdit,
  onClose,
}: {
  matches: Match[];
  waiting: boolean;
  aiFailed: boolean;
  fromPhoto: boolean;
  onEdit: () => void;
  onClose: () => void;
}) {
  const [shared, setShared] = useState("");
  const { kind, guessed } = getVerdict(matches);
  const style = STYLES[kind];
  const title = guessed ? style.likely : style.title;
  const sorted = [...matches].sort((a, b) => rank(a) - rank(b));
  const stats = [
    { label: "found", value: matches.length, color: "" },
    { label: "not vegan", value: matches.filter((m) => !isAi(m) && m.category === "not_vegan").length, color: "text-rust" },
    { label: "check", value: matches.filter((m) => !isAi(m) && needsCheck(m)).length, color: "" },
    { label: matches.filter(isAi).length === 1 ? "AI guess" : "AI guesses", value: matches.filter(isAi).length, color: "text-ai" },
  ];

  async function share() {
    const flagged = sorted.filter((m) => rank(m) < 4).map((m) => `${m.text}: ${m.category === "not_vegan" ? "not vegan" : m.category === "vegan" ? "vegan" : "check"}${isAi(m) ? " (AI guess)" : ""}`);
    const text = [`ForVegan result: ${title}`, ...flagged].join("\n");
    const url = window.location.origin;
    try {
      if (navigator.share) return await navigator.share({ text, url });
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setShared("Result copied");
    } catch (error) {
      if ((error as Error).name !== "AbortError") setShared("Couldn't share the result");
    }
  }

  return (
    <Screen
      title="Scan result"
      left={<IconButton icon="back" label="Back to start" onClick={onClose} />}
      right={<IconButton icon="share" label="Share result" onClick={share} />}
    >
      <section className="px-4 pt-5">
        <p role="status" className={shared ? "mb-3 text-center text-sm font-semibold" : ""}>{shared}</p>
        <div aria-live="polite" className={`rounded-2xl p-5 shadow-card ${style.card}`}>
          <p className="font-mono text-xs tracking-[0.06em]">VERDICT</p>
          <h1 className="mt-1.5 mb-2.5 text-[34px] leading-[1.1] font-bold tracking-[-0.015em]">{title}</h1>
          <p className="text-[15px] leading-[1.45]">
            <Reason matches={sorted} kind={kind} />
            {guessed && " This relies on an AI guess."}
          </p>
        </div>
        <dl className="mt-[18px] grid grid-cols-4 overflow-hidden rounded-[14px] border border-line bg-white text-center">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse border-r border-line px-1 py-2.5 last:border-r-0">
              <dt className="font-mono text-[11px] text-label">{s.label}</dt>
              <dd className={`text-[19px] font-[650] ${s.value ? s.color : ""}`}>{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="px-4 pt-6">
        <div className="mb-2.5 flex items-baseline justify-between">
          <h2 className="text-xl font-[650]">Ingredients</h2>
          <span className="font-mono text-xs text-label">{fromPhoto ? "as read from photo" : "as you typed them"}</span>
        </div>
        <ul className="overflow-hidden rounded-[14px] border border-line bg-white">
          {sorted.map((m) => <Row key={normalize(m.text)} m={m} waiting={waiting} />)}
        </ul>
        {aiFailed && <p className="mt-3 text-[13px] text-muted">The AI check isn&apos;t available right now, so unknown ingredients say CHECK.</p>}
        <p className="mt-3 text-[13px] text-muted">
          {fromPhoto ? "Text misread?" : "Made a typo?"}{" "}
          <button type="button" onClick={onEdit} className="font-semibold text-ink underline">Edit the ingredient list</button> and check again.
        </p>
      </section>

      <Actions>
        <button type="button" className={buttons.dark} onClick={onClose}>Scan another product</button>
      </Actions>
    </Screen>
  );
}
