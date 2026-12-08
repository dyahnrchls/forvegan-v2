import { Icon, IconButton, Screen } from "../ui";

type Props =
  | { stage: "reading"; progress: number; onCancel: () => void }
  | { stage: "asking"; total: number; asking: string[]; onSkip: () => void };

function Row({ state, title, detail }: { state: "done" | "active" | "next"; title: string; detail: string }) {
  return (
    <li className={`flex items-start gap-3.5 border-b border-line-soft p-4 last:border-b-0 ${state === "active" ? "bg-ai-soft" : ""}`}>
      {state === "done" && (
        <span className="flex size-[26px] flex-none items-center justify-center rounded-full bg-leaf text-white">
          <Icon name="check" size={14} stroke={3} />
        </span>
      )}
      {state === "active" && <span className="size-[26px] flex-none animate-spin rounded-full border-3 border-ai border-r-[#bfcdf6]" />}
      {state === "next" && <span className="size-[26px] flex-none rounded-full border border-line" />}
      <div className="min-w-0">
        <p className="text-base font-bold">{title}</p>
        <p className={`text-[13px] break-words ${state === "active" ? "text-ai-ink" : "text-muted"}`}>{detail}</p>
      </div>
    </li>
  );
}

export function CheckingScreen(props: Props) {
  const reading = props.stage === "reading";
  const percent = reading ? Math.round(props.progress * 60) : 80;
  const unknown = reading ? 0 : props.asking.length;

  return (
    <Screen
      step={reading ? "Step 1 of 3 · Reading" : "Step 3 of 3 · Checking"}
      left={reading && <IconButton icon="close" label="Cancel" onClick={props.onCancel} />}
    >
      <section className="px-6 pt-[72px]">
        <p className="font-mono text-[13px] text-label">{reading ? "YOUR PHOTO" : `${props.total} INGREDIENT${props.total === 1 ? "" : "S"}`}</p>
        <h1 className="mt-2 text-[30px] leading-[1.15] font-bold tracking-[-0.015em]">
          {reading ? "Reading the label…" : "Checking each one…"}
        </h1>
        <div
          role="progressbar"
          aria-label="Progress"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-7 h-2.5 overflow-hidden rounded-full border border-line bg-white"
        >
          <div className="h-full bg-ink transition-[width]" style={{ width: `${percent}%` }} />
        </div>
      </section>

      <ol className="mx-6 mt-9 overflow-hidden rounded-[14px] border border-line bg-white">
        <Row state={reading ? "active" : "done"} title="Read the text" detail={reading ? "The first time takes a little longer" : "Done"} />
        <Row
          state={reading ? "next" : "done"}
          title="Match with the ingredient list"
          detail={reading ? "After you've checked the text" : `${props.total - unknown} of ${props.total} found`}
        />
        {reading ? (
          <Row state="next" title="Ask AI" detail="Only for unknowns" />
        ) : (
          <Row
            state="active"
            title={`Ask AI about ${unknown} unknown${unknown === 1 ? "" : "s"}`}
            detail={unknown === 1 ? `"${props.asking[0]}" isn't in our list yet` : `${props.asking.slice(0, 3).join(", ")}${unknown > 3 ? "…" : ""}`}
          />
        )}
      </ol>

      <p className="mx-6 mt-auto pt-6 pb-9 text-[13px] leading-normal text-muted">
        Usually takes a few seconds.{" "}
        {!reading && <button type="button" onClick={props.onSkip} className="font-semibold text-ink underline">See result</button>}
      </p>
    </Screen>
  );
}
