import type { Metadata } from "next";
import { IngredientList } from "@/components/IngredientList";
import { SiteHeader } from "@/components/SiteHeader";
import { getIngredients } from "@/lib/ingredients";
import { issueUrl } from "@/lib/links";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Ingredient list" };

export default async function IngredientsPage() {
  const ingredients = await getIngredients();
  const count = (category: string) => ingredients.filter((i) => i.category === category).length;
  const parts = [
    { label: "Vegan", value: count("vegan"), color: "bg-leaf" },
    { label: "Not vegan", value: count("not_vegan"), color: "bg-rust" },
    { label: "Check (can be either)", value: count("both"), color: "bg-white" },
  ];

  return (
    <>
      <SiteHeader current="ingredients" />
      <main className="mx-auto max-w-[1200px] px-6 pt-12 pb-16">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0 flex-[1_1_480px] max-sm:basis-full">
            <p className="mb-3 font-mono text-[13px] tracking-[0.06em] text-label">THE DATASET</p>
            <h1 className="text-[42px] leading-[1.1] font-bold tracking-[-0.015em]">{ingredients.length.toLocaleString("en")} ingredients</h1>
            <p className="mt-3.5 max-w-[560px] text-[17px] leading-normal text-body">
              Every ingredient ForVegan knows, as it&apos;s written on Indonesian packs. Search one before you buy.
            </p>
          </div>
          <a
            href={issueUrl("Missing ingredient: ")}
            className="inline-flex min-h-12 items-center rounded-[10px] border border-line bg-white px-5 text-[15px] font-semibold hover:bg-paper-light"
          >
            Suggest a missing one
          </a>
        </div>
        <IngredientList ingredients={ingredients}>
          <aside className="min-w-0 flex-[1_1_280px] rounded-2xl border border-line bg-white p-[22px]">
            <h2 className="mb-4 text-lg font-[650]">What&apos;s in the list</h2>
            <div aria-hidden="true" className="flex h-3 overflow-hidden rounded-full border border-line">
              {parts.map((p) => (
                <div key={p.label} className={`${p.color} border-line not-first:border-l`} style={{ flexGrow: p.value }} />
              ))}
            </div>
            <dl className="mt-4 space-y-2.5 text-[15px]">
              {parts.map((p) => (
                <div key={p.label} className="flex justify-between">
                  <dt>{p.label}</dt>
                  <dd className="font-mono">{p.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-[18px] border-t border-line-soft pt-3.5 text-[13px] leading-normal text-muted">
              From the original ForVegan thesis project. Spotted a mistake? Every row can be reported.
            </p>
          </aside>
        </IngredientList>
      </main>
    </>
  );
}
