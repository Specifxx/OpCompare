"use client";
// The set price guide's rows. A client component on purpose: a server component's markup is sent twice, once as HTML and once in
// React's own data, which put the promo set's page at 2.2 MB when Google reads only the first 2 MB of a page (DECISIONS.md, "Long
// lists are sent once"). Every row and its link is still in the server's HTML; only the second copy shrinks.
import CardQuickLink from "@/components/CardQuickLink";
import { RARITIES } from "@/lib/constants";
import type { Country } from "@/lib/country";
import { money } from "@/lib/format";
import type { SetPriceGuideRow } from "@/lib/set-price-guide";

export function SetPriceGuideRows({ rows, country }: { rows: SetPriceGuideRow[]; country: Country }) {
  return (
    <>
      {rows.map((r) => (
        <tr key={r.id}>
          <td className="px-4 py-1.5">
            <CardQuickLink slug={r.slug} className="text-slate-100 hover:text-brand-300 hover:underline">
              {r.name}
            </CardQuickLink>{" "}
            <span className="num text-xs text-slate-500">{r.number}</span>
          </td>
          <td className="whitespace-nowrap px-3 py-1.5 text-slate-300">{r.rarity ? RARITIES[r.rarity]?.label ?? r.rarity : "—"}</td>
          <td className="num whitespace-nowrap px-3 py-1.5 text-right font-semibold text-white">
            {r.priceCents != null ? money(r.priceCents, country) : <span className="font-normal text-slate-600">—</span>}
          </td>
          <td className="num px-4 py-1.5 text-right text-slate-300">{r.stores || "—"}</td>
        </tr>
      ))}
    </>
  );
}
