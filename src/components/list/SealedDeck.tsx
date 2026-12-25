"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SealedFilters } from "@/components/SealedFilters";
import { COUNTRIES, type Country } from "@/lib/country";
import { FilterSheet, PricePills, toResults } from "./FilterSheet";
import { TypeArt } from "./TypeArt";

/** The sealed list's filters: product types as drawn pills, then stock and price; sets, promos and an exact price in the SealedFilters sheet. The same query string as the panel. */
export function SealedDeck({ types, main, sets, country }: { types: string[]; /** The types with a pill of their own; the rest are in the sheet, and get one while they are on. */ main: string[]; sets: { slug: string; code: string; name: string }[]; country: Country }) {
  const c = COUNTRIES[country];
  const router = useRouter();
  const url = useSearchParams().toString();
  const [, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useState(url);
  useEffect(() => setOptimistic(url), [url]);
  const sp = useMemo(() => new URLSearchParams(optimistic), [optimistic]);
  const kinds = sp.getAll("kind").flatMap((k) => k.split(",")).filter(Boolean);

  const update = (mutate: (p: URLSearchParams) => void) => {
    const next = new URLSearchParams(optimistic);
    mutate(next);
    next.delete("page");
    const qs = next.toString();
    setOptimistic(qs);
    startTransition(() => router.push(qs ? `/sealed?${qs}` : "/sealed", { scroll: false }));
    toResults();
  };
  const setKinds = (list: string[]) =>
    update((p) => {
      p.delete("kind");
      list.forEach((k) => p.append("kind", k));
    });
  const hidden = (sp.get("set") ?? "").split(",").filter(Boolean).length + (sp.get("promo") ? 1 : 0) + (sp.get("q") ? 1 : 0);

  return (
    <>
      <div className="deck-sets" role="group" aria-label="Product type">
        <button type="button" aria-pressed={kinds.length === 0} onClick={() => setKinds([])} className="type-pill">
          <TypeArt />
          All
        </button>
        {types.filter((t) => main.includes(t) || kinds.includes(t)).map((t) => (
          <button key={t} type="button" aria-pressed={kinds.includes(t)} onClick={() => setKinds(kinds.includes(t) ? kinds.filter((k) => k !== t) : [...kinds, t])} className="type-pill">
            <TypeArt type={t} />
            {t}
          </button>
        ))}
      </div>
      <div className="deck-bar">
        <div className="deck-row">
          <button type="button" aria-pressed={sp.get("stock") === "1"} onClick={() => update((p) => (p.get("stock") === "1" ? p.delete("stock") : p.set("stock", "1")))} className="deck-price">
            In stock
          </button>
          <PricePills
            steps={[25, 100, 200, 500]}
            symbol={c.symbol}
            currency={c.currency}
            min={sp.get("min") ?? ""}
            max={sp.get("max") ?? ""}
            onPick={(min, max) =>
              update((p) => {
                p.delete("min");
                p.delete("max");
                if (min) p.set("min", min);
                if (max) p.set("max", max);
              })
            }
          />
        </div>
        <FilterSheet count={hidden}>{(close) => <SealedFilters types={types} sets={sets} currency={c.currency} onDone={close} />}</FilterSheet>
      </div>
    </>
  );
}
