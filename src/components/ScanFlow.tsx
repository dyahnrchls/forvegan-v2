"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { MAX_GUESSES, MAX_NAME_LENGTH } from "@/lib/limits";
import { createMatcher } from "@/lib/match";
import { readLabel } from "@/lib/ocr";
import { normalize, splitIngredients } from "@/lib/split";
import type { Guess, Ingredient, Match } from "@/lib/types";
import { CameraScreen } from "./scan/CameraScreen";
import { CheckingScreen } from "./scan/CheckingScreen";
import { ErrorScreen, type ReadProblem } from "./scan/ErrorScreen";
import { FrameScreen } from "./scan/FrameScreen";
import { ResultScreen } from "./scan/ResultScreen";
import { ReviewScreen } from "./scan/ReviewScreen";
import { TypeScreen } from "./scan/TypeScreen";

type Step = "home" | "camera" | "frame" | "reading" | "review" | "type" | "checking" | "result" | "error";

type Scan = {
  openCamera: () => void;
  openPhoto: (photo: File | string) => void;
  match: (text: string) => Match[];
  check: (text: string) => void;
};

const ScanContext = createContext<Scan | null>(null);

export function useScan(): Scan {
  const scan = useContext(ScanContext);
  if (!scan) throw new Error("useScan needs a ScanFlow around it");
  return scan;
}

/** Shows the page (`children`) until a scan starts, then one screen per step. */
export function ScanFlow({ ingredients, children }: { ingredients: Ingredient[]; children: React.ReactNode }) {
  const matchAll = useMemo(() => createMatcher(ingredients), [ingredients]);
  const match = useCallback((label: string) => matchAll(splitIngredients(label)), [matchAll]);

  const [step, setStep] = useState<Step>("home");
  const [source, setSource] = useState<"camera" | "frame" | "type">("camera");
  const [photo, setPhoto] = useState(""); // the uploaded picture
  const [crop, setCrop] = useState(""); // the part that was read
  const [progress, setProgress] = useState(0);
  const [problem, setProblem] = useState<ReadProblem>("unreadable");
  const [text, setText] = useState("");
  const [unsure, setUnsure] = useState<string[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [asking, setAsking] = useState<string[]>([]); // names the AI is looking at
  const [aiFailed, setAiFailed] = useState(false);
  const run = useRef(0); // ignores answers from a scan the user has left
  const screen = useRef<HTMLDivElement>(null);

  useEffect(() => () => URL.revokeObjectURL(photo), [photo]);

  // The phone's back button leaves the scan, not the site.
  useEffect(() => {
    const onPop = () => {
      if (window.location.hash === "#scan") return;
      run.current++;
      setStep("home");
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (step === "home") return;
    window.scrollTo(0, 0);
    screen.current?.focus({ preventScroll: true });
  }, [step]);

  function go(next: Step) {
    run.current++;
    if (window.location.hash !== "#scan") window.history.pushState(null, "", "#scan");
    setStep(next);
  }

  function close() {
    run.current++;
    setStep("home");
    if (window.location.hash === "#scan") window.history.back();
  }

  function openPhoto(next: File | string) {
    setPhoto(typeof next === "string" ? next : URL.createObjectURL(next));
    go("frame");
  }

  function fail(reason: ReadProblem) {
    setProblem(reason);
    go("error");
  }

  async function read(canvas: HTMLCanvasElement, from: "camera" | "frame") {
    setSource(from);
    setCrop(canvas.toDataURL("image/jpeg", 0.8));
    setProgress(0);
    go("reading");
    const id = run.current;
    try {
      const reading = await readLabel(canvas, (p) => id === run.current && setProgress(p));
      if (id !== run.current) return;
      const found = match(reading.text);
      if (found.every((m) => m.category === "unknown")) return fail("unreadable");
      setText(found.map((m) => m.text).join(", "));
      setUnsure(reading.unsure);
      go("review");
    } catch (error) {
      console.error(error);
      if (id === run.current) fail("offline");
    }
  }

  async function check(label: string, from = source) {
    const found = match(label);
    if (!found.length) return;
    const names = found
      .filter((m) => m.category === "unknown" && m.text.length <= MAX_NAME_LENGTH)
      .map((m) => m.text)
      .slice(0, MAX_GUESSES);
    setSource(from);
    setText(label);
    setMatches(found);
    setAsking(names);
    setAiFailed(false);
    go(names.length ? "checking" : "result");
    if (!names.length) return;

    const id = run.current;
    try {
      const response = await fetch("/api/guess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ names }),
      });
      if (!response.ok) throw new Error(`Status ${response.status}`);
      const { guesses } = (await response.json()) as { guesses: Record<string, Guess> };
      if (id !== run.current) return;
      setMatches(
        found.map((m) => {
          const guess = m.category === "unknown" ? guesses[normalize(m.text)] : undefined;
          return guess && guess.category !== "unknown" ? { ...m, ...guess, how: "ai" } : m;
        }),
      );
    } catch {
      if (id !== run.current) return;
      setAiFailed(true);
    }
    setAsking([]);
    setStep("result");
  }

  const openCamera = () => go("camera");
  const openType = () => {
    setText("");
    go("type");
  };

  if (step === "home") {
    return (
      <ScanContext value={{ openCamera, openPhoto, match, check: (label) => check(label, "type") }}>{children}</ScanContext>
    );
  }
  return (
    <div ref={screen} key={step} tabIndex={-1} className="outline-none">
      {step === "camera" && (
        <CameraScreen onClose={close} onCapture={(c) => read(c, "camera")} onPick={openPhoto} onType={openType} />
      )}
      {step === "frame" && (
        <FrameScreen photo={photo} onClose={close} onDone={(c) => read(c, "frame")} onPick={openPhoto} onError={() => fail("format")} />
      )}
      {step === "reading" && <CheckingScreen stage="reading" progress={progress} onCancel={close} />}
      {step === "review" && (
        <ReviewScreen
          crop={crop}
          text={text}
          unsure={unsure}
          match={match}
          onChange={setText}
          onCheck={() => check(text)}
          onRetake={() => go(source)}
          retakeLabel={source === "camera" ? "Retake photo" : "Crop again"}
        />
      )}
      {step === "type" && (
        <TypeScreen text={text} match={match} onChange={setText} onCheck={() => check(text, "type")} onCamera={openCamera} onBack={close} />
      )}
      {step === "checking" && (
        <CheckingScreen stage="asking" total={matches.length} asking={asking} onSkip={() => setStep("result")} />
      )}
      {step === "result" && (
        <ResultScreen
          matches={matches}
          waiting={asking.length > 0}
          aiFailed={aiFailed}
          fromPhoto={source !== "type"}
          onEdit={() => go(source === "type" ? "type" : "review")}
          onClose={close}
        />
      )}
      {step === "error" && <ErrorScreen problem={problem} onClose={close} onRetry={openCamera} onType={openType} />}
    </div>
  );
}
