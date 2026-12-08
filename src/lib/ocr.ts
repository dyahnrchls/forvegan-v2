import type { Worker } from "tesseract.js";

export type Area = { x: number; y: number; width: number; height: number };
export type Reading = { text: string; unsure: string[] };

const UNSURE_BELOW = 70; // Tesseract's confidence per word, 0 to 100

let worker: Promise<Worker> | null = null;
let queue: Promise<unknown> = Promise.resolve();
let onProgress: ((ratio: number) => void) | null = null;

/** One reader for the whole visit, because loading the language files is the slow part. */
function getWorker(): Promise<Worker> {
  worker ??= import("tesseract.js")
    .then(({ createWorker }) =>
      createWorker(["ind", "eng"], undefined, {
        logger: (m) => m.status === "recognizing text" && onProgress?.(m.progress),
        errorHandler: (e) => console.error("Text reader:", e),
      }),
    )
    .catch((error) => {
      worker = null; // try again next time
      throw error;
    });
  return worker;
}

/** Crops to `area` (in source pixels), scales to about `width` and drops the colour. */
export function cropToCanvas(source: HTMLImageElement | HTMLVideoElement, area: Area, width = 1800): HTMLCanvasElement {
  const scale = Math.min(3, width / area.width, 4000 / area.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(area.width * scale));
  canvas.height = Math.max(1, Math.round(area.height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(source, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = d[i + 1] = d[i + 2] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

function recognize(canvas: HTMLCanvasElement, progress: typeof onProgress) {
  const job = queue.then(async () => {
    const reader = await getWorker();
    onProgress = progress;
    const { data } = await reader.recognize(canvas, {}, { text: true, blocks: true });
    const words = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines.flatMap((l) => l.words)));
    return { text: data.text.trim(), words };
  });
  queue = job.catch(() => {});
  return job;
}

/** Reads the label in the browser. The photo is never uploaded. */
export async function readLabel(canvas: HTMLCanvasElement, progress: (ratio: number) => void): Promise<Reading> {
  const { text, words } = await recognize(canvas, progress);
  return { text, unsure: words.filter((w) => w.confidence < UNSURE_BELOW).map((w) => w.text) };
}

/** A quick look at a small camera frame: is there readable text in it? */
export async function hasText(canvas: HTMLCanvasElement): Promise<boolean> {
  const { words } = await recognize(canvas, null);
  return words.filter((w) => w.confidence >= UNSURE_BELOW && /[a-z]{3}/i.test(w.text)).length >= 4;
}
