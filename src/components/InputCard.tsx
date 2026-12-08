"use client";

import { useRef, useState } from "react";
import { useScan } from "./ScanFlow";
import { buttons, Icon, PhotoPicker } from "./ui";

const TABS = ["Photo", "Upload", "Paste text"] as const;
const panel = "flex flex-col items-center gap-3.5 rounded-[10px] border-[1.5px] border-dashed border-[#a9b1a3] bg-paper-light px-6 py-10 text-center";
const action = "mt-1.5 inline-flex min-h-12 items-center rounded-[10px] border border-line bg-leaf px-7 text-base font-semibold text-white hover:bg-[#3d5127]";

export function InputCard() {
  const { openCamera, openPhoto, match, check } = useScan();
  const [tab, setTab] = useState(0);
  const [text, setText] = useState("");
  const [dragging, setDragging] = useState(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const total = match(text).length;

  function onKeyDown(e: React.KeyboardEvent) {
    const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!move) return;
    const next = (tab + move + TABS.length) % TABS.length;
    setTab(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className="min-w-0 flex-[1_1_460px] overflow-hidden rounded-2xl border border-line bg-white shadow-card max-sm:basis-full">
      <div role="tablist" aria-label="Input method" className="flex border-b border-line" onKeyDown={onKeyDown}>
        {TABS.map((name, i) => (
          <button
            key={name}
            ref={(el) => void (tabs.current[i] = el)}
            type="button"
            role="tab"
            id={`tab-${i}`}
            aria-selected={tab === i}
            aria-controls="input-panel"
            tabIndex={tab === i ? 0 : -1}
            onClick={() => setTab(i)}
            className={`min-h-12 flex-1 border-r border-line text-[15px] font-semibold -outline-offset-3 last:border-r-0 ${tab === i ? "bg-ink text-white" : "bg-white hover:bg-paper-light"}`}
          >
            {name}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="input-panel" aria-labelledby={`tab-${tab}`} className="p-6">
        {tab === 0 && (
          <div className={panel}>
            <Icon name="scan" size={44} stroke={1.6} />
            <p className="text-[17px] font-semibold">Point your camera at the ingredient list</p>
            <p className="max-w-[300px] text-sm text-muted">Flat and well lit works best. Only the ingredients, not the whole pack.</p>
            <button type="button" className={action} onClick={openCamera}>Open camera</button>
          </div>
        )}
        {tab === 1 && (
          <div
            className={`${panel} ${dragging ? "border-leaf bg-white" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files[0];
              if (file) openPhoto(file);
            }}
          >
            <Icon name="gallery" size={44} stroke={1.6} />
            <p className="text-[17px] font-semibold">Choose a photo of the ingredient list</p>
            <p className="max-w-[300px] text-sm text-muted">
              Or drop one here. No pack nearby?{" "}
              <button type="button" className="font-semibold text-ink underline" onClick={() => openPhoto("/sample-label.png")}>Try a sample</button>
            </p>
            <PhotoPicker onPick={openPhoto} className={action}>Choose photo</PhotoPicker>
          </div>
        )}
        {tab === 2 && (
          <form
            className="space-y-3.5"
            onSubmit={(e) => {
              e.preventDefault();
              check(text);
            }}
          >
            <label htmlFor="paste" className="block text-[17px] font-semibold">Paste or type the ingredients</label>
            <textarea
              id="paste"
              rows={6}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="tepung terigu, gula, minyak sawit"
              className="block w-full rounded-xl border border-line bg-paper-light px-3.5 py-3 text-base leading-normal placeholder:text-[#6b736a]"
            />
            <button className={buttons.green} disabled={!total}>
              {total ? `Check ${total} ingredient${total === 1 ? "" : "s"}` : "Check ingredients"}
            </button>
          </form>
        )}
        <p className="mt-4 font-mono text-[13px] text-muted">
          {tab === 2 ? "Indonesian or English both work." : "Photos are processed and not stored."}
        </p>
      </div>
    </div>
  );
}
