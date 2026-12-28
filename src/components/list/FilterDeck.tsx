"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BrowseFilters } from "@/components/BrowseFilters";
import type { BrowseQuery } from "@/lib/browse";
import { COLORS, COLOR_KEYS, type ColorKey } from "@/lib/constants";
import { COUNTRIES, type Country } from "@/lib/country";
import type { SetLite } from "@/lib/data";
import { canonical, toggle, values } from "@/lib/filter-chips";
import { FilterSheet, PricePills, toResults, type Facet } from "./FilterSheet";

// The card database's filters (owner, 2026-12-25: the CSFloat/Skinport column can go, "there is probably a better design"). The three
// questions a buyer asks first are one tap each, in view: which set, which colour, how much. Everything else (rarity, card type,
// printing, an exact price, the older sets, a name) is the same BrowseFilters panel as before, in a sheet, so the cards get the page's
// whole width. It writes the same query string as the panel (lib/filter-chips.ts); nothing here is a new URL shape.

/** One drawn mark per colour, so a filter reads without its word. */
const MARK: Record<ColorKey, string> = {
  Red: "M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.6 1 2.3 2 2.5C10.5 8.5 10.8 5.5 12 3Z",
  Green: "M5 19C4 10 10 5 19 5c0 9-5 14.5-12 12.5M5 19c2-5 5-8 9-9.5",
  Blue: "M3 9c2.5-2.5 4.5-2.5 6 0s3.5 2.5 6 0 4-2 6 0M3 15c2.5-2.5 4.5-2.5 6 0s3.5 2.5 6 0 4-2 6 0",
  Purple: "M13 3 6 13.5h5L10.5 21 18 10.5h-5L13 3Z",
  Black: "M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3Z",
  Yellow: "M12 4l2.4 5.1 5.6.7-4.1 3.8 1.1 5.5L12 16.4 7 19.1l1.1-5.5L4 9.8l5.6-.7L12 4Z",
};

/** Boosters newest first: what people open. Decks, promos and the older sets are in the sheet, and linked under the cards. */
const SET_PILLS = 9;

export function FilterDeck({ q, sets, country, basePath = "/browse", hideSet = false }: { q: BrowseQuery; sets: SetLite[]; country: Country; basePath?: string; /** A set's own page: no set pills. */ hideSet?: boolean }) {
  const c = COUNTRIES[country];
  const router = useRouter();
  const url = useSearchParams().toString();
  const [, startTransition] = useTransition();
  // A pill flips the moment it is pressed; the URL's own state replaces the copy when the navigation lands (as in BrowseFilters).
  const [optimistic, setOptimistic] = useState(url);
  useEffect(() => setOptimistic(url), [url]);
  const sp = useMemo(() => new URLSearchParams(optimistic), [optimistic]);

  const go = (next: URLSearchParams) => {
    const qs = canonical(next).toString();
    setOptimistic(qs);
    startTransition(() => router.push(qs ? `${basePath}?${qs}` : basePath, { scroll: false }));
    toResults();
  };
  const on = (key: string, value: string) => values(sp, key).some((v) => v.toLowerCase() === value.toLowerCase());
  const pills = useMemo(
    () => sets.filter((s) => s.kind === "booster" || s.kind === "extra" || s.kind === "premium").sort((a, b) => (b.releasedOn ?? "").localeCompare(a.releasedOn ?? "")).slice(0, SET_PILLS),
    [sets],
  );
  const shown = new Set(pills.flatMap((s) => [s.slug, s.code.toLowerCase()]));
  const hidden =
    ["rarity", "type", "printing"].reduce((n, k) => n + values(sp, k).length, 0) + (sp.get("priced") === "1" ? 1 : 0) + (hideSet ? 0 : values(sp, "set").filter((v) => !shown.has(v.toLowerCase())).length);

  const n = (key: string) => values(sp, key).length;
  const facets: Facet[] = [
    ...(hideSet ? [] : [{ key: "set", label: "Set", n: n("set") }]),
    { key: "color", label: "Colour", n: n("color") },
    { key: "price", label: "Price", n: (n("min") || n("max") ? 1 : 0) + (sp.get("priced") === "1" ? 1 : 0) },
    { key: "rarity", label: "Rarity", n: n("rarity") },
    { key: "type", label: "Type", n: n("type") },
    // A set's page has room for it; on the whole list it is in the sheet and counted on "All filters".
    ...(hideSet ? [{ key: "printing", label: "Printing", n: n("printing") }] : []),
  ];
  const prices = (
    <PricePills
      steps={[1, 5, 20, 100]}
      symbol={c.symbol}
      currency={c.currency}
      min={values(sp, "min")[0] ?? ""}
      max={values(sp, "max")[0] ?? ""}
      onPick={(min, max) => {
        const next = new URLSearchParams(sp);
        next.delete("min");
        next.delete("max");
        if (min) next.set("min", min);
        if (max) next.set("max", max);
        go(next);
      }}
    />
  );

  return (
    <>
      {hideSet ? null : (
        <div className="deck-sets" role="group" aria-label="Set">
          {pills.map((s) => {
            const byCode = on("set", s.code);
            return (
              <button key={s.id} type="button" aria-pressed={byCode || on("set", s.slug)} onClick={() => go(toggle(sp, "set", byCode ? s.code : s.slug))} className="deck-set">
                <b>{s.code}</b>
                <span>{s.name.replace(`${s.code}: `, "")}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="deck-bar">
        <div className="deck-row">
          <div className="deck-group" role="group" aria-label="Colour">
            {COLOR_KEYS.map((k) => (
              <button key={k} type="button" aria-pressed={on("color", k)} onClick={() => go(toggle(sp, "color", k.toLowerCase()))} className="deck-colour" style={{ "--dc": COLORS[k].hex } as React.CSSProperties}>
                <svg aria-hidden viewBox="0 0 24 24"><path d={MARK[k]} /></svg>
                {COLORS[k].label}
              </button>
            ))}
          </div>
          {prices}
        </div>
        <FilterSheet count={hidden} rest={hideSet ? 0 : n("printing")} facets={facets}>{(close) => <BrowseFilters q={q} sets={sets} country={country} action={basePath} hide={hideSet ? ["set"] : []} priceQuick={prices} onDone={close} />}</FilterSheet>
      </div>
    </>
  );
}
