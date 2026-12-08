import Image from "next/image";
import Link from "next/link";
import { GITHUB_URL } from "@/lib/links";

export function SiteHeader({ current }: { current: "scan" | "ingredients" }) {
  const active = "font-bold underline decoration-2 underline-offset-[6px]";
  return (
    <header className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-5">
      <Link href="/" aria-label="ForVegan home">
        <Image src="/forvegan-logo.png" alt="" width={86} height={56} priority />
      </Link>
      <nav aria-label="Main" className="flex flex-wrap gap-x-7 gap-y-2 text-[15px] font-medium [&_a:hover]:text-leaf">
        <Link href="/">Scan</Link>
        <Link
          href="/ingredients"
          aria-current={current === "ingredients" ? "page" : undefined}
          className={current === "ingredients" ? active : ""}
        >
          Ingredient list
        </Link>
        <Link href="/#how">How it checks</Link>
        <a href={GITHUB_URL}>GitHub</a>
      </nav>
    </header>
  );
}
