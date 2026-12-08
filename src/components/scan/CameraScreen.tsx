"use client";

import { useEffect, useRef, useState } from "react";
import { cropToCanvas, hasText, type Area } from "@/lib/ocr";
import { Icon, IconButton, PhotoPicker } from "../ui";

type Status = "starting" | "looking" | "found" | "blocked";

const corner = "absolute size-[30px] border-paper";

/** The part of the video's own pixels that is inside the box on screen. */
function areaInBox(video: HTMLVideoElement, box: HTMLElement): Area {
  const v = video.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  // object-cover: the video is scaled to fill, and centred.
  const scale = Math.max(v.width / video.videoWidth, v.height / video.videoHeight);
  const left = (v.width - video.videoWidth * scale) / 2;
  const top = (v.height - video.videoHeight * scale) / 2;
  return {
    x: (b.left - v.left - left) / scale,
    y: (b.top - v.top - top) / scale,
    width: b.width / scale,
    height: b.height / scale,
  };
}

export function CameraScreen({
  onClose,
  onCapture,
  onPick,
  onType,
}: {
  onClose: () => void;
  onCapture: (canvas: HTMLCanvasElement) => void;
  onPick: (file: File) => void;
  onType: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [track, setTrack] = useState<MediaStreamTrack | null>(null);
  const [status, setStatus] = useState<Status>("starting");
  const [torch, setTorch] = useState(false);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | undefined;

    async function start() {
      const el = video.current!;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment", width: { ideal: 2560 }, height: { ideal: 1440 } },
        });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        el.srcObject = stream;
        await el.play();
      } catch (error) {
        if (!stopped) {
          console.warn("Camera unavailable:", error);
          setStatus("blocked");
        }
        return;
      }
      if (stopped) return;
      setTrack(stream.getVideoTracks()[0]);
      setStatus("looking");

      // Keep checking for readable text. This also warms up the reader for the real photo.
      while (!stopped) {
        try {
          const found = await hasText(cropToCanvas(el, areaInBox(el, box.current!), 900));
          if (!stopped) setStatus(found ? "found" : "looking");
        } catch {
          return; // reader didn't load: the photo can still be taken
        }
        await new Promise((resolve) => setTimeout(resolve, 900));
      }
    }
    start();
    return () => {
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const capabilities = track?.getCapabilities?.() as (MediaTrackCapabilities & { torch?: boolean }) | undefined;
  async function toggleTorch() {
    try {
      await track?.applyConstraints({ advanced: [{ torch: !torch } as MediaTrackConstraintSet] });
      setTorch(!torch);
    } catch (error) {
      console.warn("Flash unavailable:", error);
    }
  }

  const blocked = status === "blocked";
  const ready = status === "looking" || status === "found";
  return (
    <div className="bg-night text-paper">
      <main className="mx-auto flex h-dvh min-h-[560px] max-w-md flex-col">
        <h1 className="sr-only">Take a photo of the ingredients</h1>
        <header className="flex items-center justify-between px-2 py-3">
          <IconButton icon="close" label="Close camera" onClick={onClose} />
          <span className="font-mono text-xs tracking-[0.08em]">STEP 1 OF 3 · PHOTO</span>
          <div className="size-11">
            {capabilities?.torch && <IconButton icon="flash" label="Flash" aria-pressed={torch} onClick={toggleTorch} />}
          </div>
        </header>

        <div className="relative mx-3 flex-1 overflow-hidden rounded-2xl bg-[#2b2e29]">
          <video ref={video} playsInline muted className="absolute inset-0 size-full object-cover" />
          {blocked ? (
            <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-8 text-center">
              <p className="text-lg font-semibold">We can&apos;t use your camera</p>
              <p className="text-sm">Allow it in your browser settings, or choose a photo or type the ingredients below.</p>
            </div>
          ) : (
            <>
              <p className="absolute inset-x-0 top-6 flex justify-center">
                <span className="rounded-[10px] bg-paper px-3.5 py-2 text-sm font-semibold text-ink">
                  Fit only the ingredient list in the box
                </span>
              </p>
              <div ref={box} className="absolute inset-x-[22px] top-[92px] h-[250px] max-h-[calc(100%-170px)] rounded-[10px] border-2 border-paper/35">
                <span className={`${corner} -top-1.5 -left-1.5 border-t-4 border-l-4`} />
                <span className={`${corner} -top-1.5 -right-1.5 border-t-4 border-r-4`} />
                <span className={`${corner} -bottom-1.5 -left-1.5 border-b-4 border-l-4`} />
                <span className={`${corner} -right-1.5 -bottom-1.5 border-r-4 border-b-4`} />
              </div>
              <p role="status" className="absolute inset-x-0 bottom-5 flex justify-center">
                <span className="flex items-center gap-2 rounded-[10px] bg-night/80 px-3.5 py-2 text-[13px]">
                  <span className={`size-2 rounded-full ${status === "found" ? "bg-[#9bc26b]" : "bg-paper/50"}`} />
                  {status === "found" ? "Text found. Hold still." : status === "looking" ? "Looking for text…" : "Starting camera…"}
                </span>
              </p>
            </>
          )}
        </div>

        <div className="flex items-center justify-between px-7 pt-6 pb-9">
          <PhotoPicker onPick={onPick} className="flex size-[52px] items-center justify-center rounded-[10px] border-2 border-paper">
            <Icon name="gallery" />
            <span className="sr-only">Choose from gallery</span>
          </PhotoPicker>
          <button
            type="button"
            aria-label="Take photo"
            disabled={!ready}
            onClick={() => onCapture(cropToCanvas(video.current!, areaInBox(video.current!, box.current!)))}
            className="flex size-[76px] items-center justify-center rounded-full border-4 border-paper disabled:opacity-40"
          >
            <span className="size-[58px] rounded-full bg-paper" />
          </button>
          <button type="button" onClick={onType} className="flex size-[52px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold">
            <Icon name="type" />
            Type
          </button>
        </div>
      </main>
    </div>
  );
}
