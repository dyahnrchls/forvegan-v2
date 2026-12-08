import { Actions, buttons, Icon, IconButton, Screen } from "../ui";

export type ReadProblem = "unreadable" | "offline" | "format";

const MESSAGES: Record<ReadProblem, { title: string; text: string }> = {
  unreadable: {
    title: "We couldn't read that label",
    text: "We didn't find an ingredient list in the photo. It may be too blurry. Try again with these tips:",
  },
  offline: {
    title: "The text reader didn't load",
    text: "Check your connection and try again. You can also type the ingredients.",
  },
  format: {
    title: "We couldn't open that photo",
    text: "Your browser doesn't support this kind of image. Try a JPG or PNG, or use the camera.",
  },
};

const tip = "border-b border-line-soft px-4 py-3.5 text-[15px] last:border-b-0";

export function ErrorScreen({ problem, onClose, onRetry, onType }: { problem: ReadProblem; onClose: () => void; onRetry: () => void; onType: () => void }) {
  const { title, text } = MESSAGES[problem];
  return (
    <Screen left={<IconButton icon="close" label="Close" onClick={onClose} />}>
      <section className="px-6 pt-12" role="alert">
        <div className="flex size-16 items-center justify-center rounded-2xl border border-line bg-white shadow-card">
          <Icon name="unreadable" size={32} stroke={1.8} />
        </div>
        <h1 className="mt-6 text-[28px] leading-[1.15] font-bold tracking-[-0.015em]">{title}</h1>
        <p className="mt-3 text-base leading-normal text-body">{text}</p>
      </section>
      {problem === "unreadable" && (
        <ul className="mx-6 mt-6 overflow-hidden rounded-[14px] border border-line bg-white">
          <li className={tip}><b>Hold still</b> until the box says &quot;Text found&quot;</li>
          <li className={tip}><b>Avoid glare</b> on shiny packs, tilt them slightly</li>
          <li className={tip}><b>Flatten curved packs</b> as much as you can</li>
        </ul>
      )}
      <Actions>
        <button type="button" className={buttons.dark} onClick={onRetry}>{problem === "format" ? "Use the camera" : "Try again"}</button>
        <button type="button" className={buttons.light} onClick={onType}>Type the ingredients instead</button>
      </Actions>
    </Screen>
  );
}
