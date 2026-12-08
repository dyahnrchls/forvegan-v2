"use client";

import { useState } from "react";
import type { Match } from "@/lib/types";
import { Actions, buttons, Icon, IconButton, Screen } from "../ui";

export function TypeScreen({
  text,
  match,
  onChange,
  onCheck,
  onCamera,
  onBack,
}: {
  text: string;
  match: (text: string) => Match[];
  onChange: (text: string) => void;
  onCheck: () => void;
  onCamera: () => void;
  onBack: () => void;
}) {
  const [pasteBlocked, setPasteBlocked] = useState(false);
  const total = match(text).length;
  const count = `${total} ingredient${total === 1 ? "" : "s"}`;

  async function paste() {
    try {
      const copied = await navigator.clipboard.readText();
      onChange(text.trim() ? `${text.trim().replace(/,$/, "")}, ${copied}` : copied);
      setPasteBlocked(false);
    } catch {
      setPasteBlocked(true);
    }
  }

  return (
    <Screen step="Type or paste" left={<IconButton icon="back" label="Back" onClick={onBack} />}>
      <section className="px-4 pt-5">
        <h1 className="text-2xl leading-tight font-bold tracking-[-0.015em]">Type the ingredients</h1>
        <p className="mt-2 text-[15px] leading-[1.45] text-body">
          Copy them from the pack, separated by commas. Indonesian or English both work.
        </p>
      </section>
      <section className="px-4 pt-5">
        <label htmlFor="ingredients" className="mb-1.5 block text-sm font-bold">Ingredients</label>
        <textarea
          id="ingredients"
          rows={7}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder="tepung terigu, gula, minyak sawit"
          className="block w-full resize-y rounded-xl border border-line bg-white px-3.5 py-3 text-base leading-normal shadow-card placeholder:text-[#6b736a]"
        />
        <div className="mt-3.5 flex items-center justify-between">
          <button type="button" onClick={paste} className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-line bg-white px-3.5 text-sm font-semibold">
            <Icon name="paste" size={16} />
            Paste
          </button>
          <span role="status" className="font-mono text-xs text-label">{count} so far</span>
        </div>
        {pasteBlocked && <p role="alert" className="mt-2 text-[13px] text-muted">Your browser blocked this. Press and hold in the box to paste.</p>}
      </section>
      <section className="px-4 pt-6">
        <h2 className="mb-2 text-sm font-bold">Not sure how to write it?</h2>
        <p className="text-sm leading-normal text-body">Spelling doesn&apos;t need to be exact. &quot;Coklat&quot; and &quot;cokelat&quot; both match.</p>
      </section>
      <Actions>
        <button type="button" className={buttons.green} disabled={!total} onClick={onCheck}>Check {count}</button>
        <button type="button" className={buttons.light} onClick={onCamera}>Use the camera instead</button>
      </Actions>
    </Screen>
  );
}
