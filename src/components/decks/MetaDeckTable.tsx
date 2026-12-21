"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useCountry } from "../CountryProvider";
import { outboundRel } from "@/lib/affiliate";
import { money } from "@/lib/format";
import { totalFor } from "@/lib/published-decks";
import type { MetaDeckRow } from "@/lib/deck-library";

// /decks/meta's table: every tournament deck of the fortnight, its cost in the viewer's market today (cheapest store per card,
// the library's figure), cheapest first, each with its whole-deck TCGplayer cart. The summary line above it is the same numbers.
export function MetaDeckTable({ decks }: { decks: MetaDeckRow[] }) {
  const { country } = useCountry();
  const fmt = (c: number) => money(c, country);
  const rows = useMemo(
    () => [...decks].sort((a, b) => (totalFor(a.totals, country) ?? Infinity) - (totalFor(b.totals, country) ?? Infinity)),
    [decks, country],
  );
  const priced = rows.map((d) => totalFor(d.totals, country)).filter((v): v is number => v != null);
  const median = priced.length ? [...priced].sort((a, b) => a - b)[Math.floor((priced.length - 1) / 2)] : null;

  return (
    <div>
      {priced.length > 0 && (
        <p className="text-sm text-slate-300">
          In your market ({country}) today the {priced.length} priced decks run from <strong className="text-white">{fmt(priced[0]!)}</strong> to{" "}
          <strong className="text-white">{fmt(priced[priced.length - 1]!)}</strong>; the middle deck costs <strong className="text-white">{fmt(median!)}</strong>.
        </p>
      )}
      <ul className="mt-4 grid gap-3">
        {rows.map((d) => {
          const total = totalFor(d.totals, country);
          return (
            <li key={d.slug} className="card-surface flex gap-3 p-3 sm:items-center">
              {d.img ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={d.img} alt={`${d.leaderName} (${d.leaderNumber ?? "Leader"}) card`} width={72} height={100} loading="lazy" className="h-[100px] w-[72px] shrink-0 rounded object-cover" />
              ) : (
                <div className="h-[100px] w-[72px] shrink-0 rounded bg-ink-800" aria-hidden />
              )}
              <div className="min-w-0 flex-1">
                <Link href={`/decks/${d.slug}`} prefetch={false} className="font-semibold text-white hover:underline">
                  {d.title}
                </Link>
                <div className="mt-0.5 text-xs text-slate-500">
                  {d.colors.join(" · ")}
                  {d.authorName ? ` · played by ${d.authorName}` : ""}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="num text-lg font-extrabold text-accent">{total != null ? fmt(total) : "Not priced here yet"}</span>
                  <a href={d.cartHref} target="_blank" rel={outboundRel()} data-retailer="tcgplayer" data-page="deck_cart" data-surface="meta_week" className="btn-primary !min-h-9 !py-1 text-sm">
                    Buy the whole deck <span className="ml-1 text-[10px] font-normal opacity-80">Ad</span>
                  </a>
                  <Link href={`/decks/${d.slug}`} prefetch={false} className="btn-ghost !min-h-9 !py-1 text-sm">
                    Card by card →
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
