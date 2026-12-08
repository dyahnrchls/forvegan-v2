import type { Category } from "@/lib/types";

const button = "flex w-full items-center justify-center rounded-[10px] px-5 text-center";
export const buttons = {
  green: `${button} min-h-[52px] border border-line bg-leaf text-base font-bold text-white hover:bg-[#3d5127] disabled:opacity-50`,
  dark: `${button} min-h-[52px] bg-ink text-base font-bold text-white hover:bg-black`,
  light: `${button} min-h-12 border border-line bg-white text-[15px] font-semibold text-ink hover:bg-paper-light`,
};

const PILLS: Record<Category, { text: string; style: string }> = {
  vegan: { text: "VEGAN", style: "border-leaf bg-leaf text-white" },
  not_vegan: { text: "NOT VEGAN", style: "border-rust bg-rust text-white" },
  both: { text: "CHECK", style: "border-ink bg-white text-ink" },
};

export function Pill({ category, large }: { category: Category | "unknown"; large?: boolean }) {
  const { text, style } = PILLS[category === "unknown" ? "both" : category];
  const size = large ? "min-w-[108px] py-[5px] text-[13px]" : "py-[3px] text-[11px]";
  return (
    <span className={`flex-none rounded-full border px-2.5 text-center font-mono leading-normal font-bold ${size} ${style}`}>
      {text}
    </span>
  );
}

const ICONS = {
  back: <path d="M15 5l-7 7 7 7" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  share: <path d="M12 3v13M7 8l5-5 5 5M5 14v6h14v-6" />,
  flash: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  type: <path d="M4 7V4h16v3M9 20h6M12 4v16" />,
  check: <path d="M5 12l5 5 9-10" />,
  search: <path d="M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0zM20 20l-4-4" />,
  paste: <path d="M8 3h8v4H8zM8 5H5v16h14V5h-3" />,
  gallery: <path d="M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM3 16l5-5 5 5 3-3 5 5M17.5 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z" />,
  scan: <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M7 9h10M7 12h10M7 15h6" />,
  unreadable: <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3M9 9l6 6M15 9l-6 6" />,
};

export function Icon({ name, size = 22, stroke = 2 }: { name: keyof typeof ICONS; size?: number; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

export function IconButton({ icon, label, ...props }: { icon: keyof typeof ICONS; label: string } & React.ComponentProps<"button">) {
  return (
    <button type="button" aria-label={label} className="flex size-11 items-center justify-center" {...props}>
      <Icon name={icon} />
    </button>
  );
}

/** One full-height step of the scan. A phone layout, centred on larger screens. */
export function Screen({
  title,
  step,
  left,
  right,
  children,
}: {
  title?: string;
  step?: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="flex min-h-[68px] items-center justify-between border-b border-line py-3 pr-3 pl-1">
        <div className="size-11">{left}</div>
        {title && <span className="text-[17px] font-[650]">{title}</span>}
        {step && <span className="font-mono text-xs tracking-[0.08em] uppercase">{step}</span>}
        <div className="size-11">{right}</div>
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  );
}

export const Actions = ({ children }: { children: React.ReactNode }) => (
  <div className="mt-auto flex flex-col gap-2.5 px-4 pt-7 pb-7">{children}</div>
);

/** A file picker that looks like whatever `className` and `children` make it. */
export function PhotoPicker({ onPick, className, children }: { onPick: (file: File) => void; className: string; children: React.ReactNode }) {
  return (
    <label className={`cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ai ${className}`}>
      {children}
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onPick(file);
        }}
      />
    </label>
  );
}
