"use client";

import { useRef, useState } from "react";
import ReactCrop, { convertToPixelCrop, type PercentCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { cropToCanvas } from "@/lib/ocr";
import { Actions, buttons, IconButton, PhotoPicker, Screen } from "../ui";

/** An uploaded photo didn't go through the camera's box, so it's framed here instead. */
export function FrameScreen({
  photo,
  onClose,
  onDone,
  onPick,
  onError,
}: {
  photo: string;
  onClose: () => void;
  onDone: (canvas: HTMLCanvasElement) => void;
  onPick: (file: File) => void;
  onError: () => void;
}) {
  const image = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [crop, setCrop] = useState<PercentCrop>({ unit: "%", x: 4, y: 4, width: 92, height: 92 });

  function done() {
    const img = image.current!;
    onDone(cropToCanvas(img, convertToPixelCrop(crop, img.naturalWidth, img.naturalHeight)));
  }

  return (
    <Screen step="Step 1 of 3 · Photo" left={<IconButton icon="close" label="Close" onClick={onClose} />}>
      <section className="px-4 pt-5">
        <h1 className="text-2xl leading-tight font-bold tracking-[-0.015em]">Frame the ingredients</h1>
        <p className="mt-2 text-[15px] leading-normal text-body">Drag the corners so only the ingredient list is inside.</p>
      </section>
      <div className="flex justify-center px-4 pt-5">
        <ReactCrop crop={crop} onChange={(_, percent) => setCrop(percent)} keepSelection minWidth={40} minHeight={30} className="rounded-xl">
          {/* A local file that the canvas reads at full size, so next/image doesn't apply. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={image} src={photo} alt="Your photo" className="max-h-[55dvh]" onLoad={() => setLoaded(true)} onError={onError} />
        </ReactCrop>
      </div>
      <Actions>
        <button type="button" className={buttons.green} disabled={!loaded} onClick={done}>Read the text</button>
        <PhotoPicker onPick={onPick} className={buttons.light}>Choose another photo</PhotoPicker>
      </Actions>
    </Screen>
  );
}
