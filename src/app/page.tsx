import { InputCard } from "@/components/InputCard";
import { ScanFlow } from "@/components/ScanFlow";
import { SiteHeader } from "@/components/SiteHeader";
import { Pill } from "@/components/ui";
import { getIngredients } from "@/lib/ingredients";

export const revalidate = 3600;

const h2 = "text-[28px] leading-tight font-[650] tracking-[-0.015em]";
const answer = "flex items-center gap-3.5 rounded-xl border border-line bg-white px-[18px] py-3.5 text-[15px]";

export default async function Home() {
  const ingredients = await getIngredients();
  const total = ingredients.length.toLocaleString("en");
  const steps = [
    { label: "01 / READ", title: "Text from the photo", text: "OCR pulls the ingredient list off the image and splits it into single ingredients." },
    { label: "02 / MATCH", title: `Against ${total} ingredients`, text: "Each one is matched to the list by its name on the pack, including different spellings of the same thing." },
    { label: "03 / ASK AI", title: "Only for unknowns", text: "If an ingredient isn't in the dataset, AI makes a best guess, clearly marked as a guess, never as a fact.", ai: true },
  ];

  return (
    <ScanFlow ingredients={ingredients}>
      <SiteHeader current="scan" />
      <main className="mx-auto max-w-[1200px] px-6">
        <section className="flex flex-wrap items-start gap-12 pt-10 pb-14 sm:pt-16">
          <div className="min-w-0 flex-[1_1_440px] max-sm:basis-full">
            <p className="mb-5 font-mono text-[13px] tracking-[0.06em] text-label uppercase">Ingredient checker · free · no sign-up</p>
            <h1 className="text-[40px] leading-[1.08] font-bold tracking-[-0.015em] sm:text-[54px]">
              Is it vegan?
              <br />
              Read the label for you.
            </h1>
            <p className="mt-6 max-w-[500px] text-[19px] leading-normal text-body">
              Take a photo of the ingredients on any pack. ForVegan reads the text, checks each ingredient against {total} known
              ones, and tells you what to watch out for.
            </p>
            <div className="mt-9 flex flex-wrap gap-7 font-mono text-[13px] text-label">
              <p><span className="block font-sans text-[28px] leading-tight font-[650] text-ink">{total}</span>ingredients mapped</p>
              <p><span className="block font-sans text-[28px] leading-tight font-[650] text-ink">3</span>verdicts: vegan, not, check</p>
            </div>
          </div>
          <InputCard />
        </section>

        <section id="how" className="border-t border-line pt-12 pb-14">
          <h2 className={`${h2} mb-8`}>How it checks</h2>
          <ol className="grid overflow-hidden rounded-2xl border border-line bg-white md:grid-cols-3">
            {steps.map((s) => (
              <li key={s.label} className="border-line p-7 not-last:border-b md:not-last:border-r md:not-last:border-b-0">
                <p className={`font-mono text-[13px] ${s.ai ? "text-ai" : "text-label"}`}>{s.label}</p>
                <h3 className="mt-3 mb-2 text-[19px] font-[650]">{s.title}</h3>
                <p className="text-[15px] leading-normal text-body">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-wrap items-center gap-10 border-t border-line pt-12 pb-14">
          <div className="min-w-0 flex-[1_1_360px] max-sm:basis-full">
            <h2 className={`${h2} mb-3`}>Three answers, no grey area hidden</h2>
            <p className="max-w-[460px] text-base leading-[1.55] text-body">
              Every ingredient gets one of three labels, so you can see exactly why a product passed or failed.
            </p>
          </div>
          <ul className="flex min-w-0 flex-[1_1_480px] flex-col gap-2.5 max-sm:basis-full">
            <li className={answer}><Pill large category="vegan" /><span>Plant or mineral source, e.g. <b>lesitin kedelai</b> (soy lecithin)</span></li>
            <li className={answer}><Pill large category="not_vegan" /><span>Animal source, e.g. <b>gelatin</b></span></li>
            <li className={answer}><Pill large category="both" /><span>Can be either, e.g. <b>perisa</b> (flavouring)</span></li>
          </ul>
        </section>
      </main>
      <footer className="bg-ink text-paper">
        <div className="mx-auto flex max-w-[1200px] flex-wrap justify-between gap-4 px-6 py-7 text-sm">
          <span>Started as my undergraduate thesis at Bakrie University. Rebuilt in 2026.</span>
          <span className="font-mono">Next.js · Supabase · OCR · AI fallback</span>
        </div>
      </footer>
    </ScanFlow>
  );
}
