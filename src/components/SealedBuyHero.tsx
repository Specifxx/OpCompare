import { buyButtonClass } from "@/lib/buy-button";
import { outboundRel } from "@/lib/affiliate";
import type { Country } from "@/lib/country";
import { money } from "@/lib/format";
import type { BuyRow } from "@/lib/quick-view";
import { SEALED_BUY_BOOT } from "@/lib/sealed-buy-test";
import { SealedBuySeen } from "./SealedBuySeen";

// The sealed page's buy button, the "buy" arm of the sealed buy test (lib/sealed-buy-test.ts, 2026-12-08). DexCompare's pattern: one
// large coloured button for the market's best price in the header card, and the paid option beside it when that store pays nothing
// (a real row at its real price, "+N%", a small "Ad" tag; never called the cheapest). Server HTML for every visitor; the boot script
// runs first and globals.css shows this block or the old Watch block (`.sb-buy` / `.sb-watch`), so nothing moves.

function total(r: BuyRow): number {
  return r.shippingCents != null ? r.priceCents + r.shippingCents : r.priceCents;
}

function paidName(r: BuyRow): string {
  if (r.ebay) return "eBay";
  if (r.source.startsWith("tcgplayer")) return "TCGplayer";
  return r.label;
}

export function SealedBuyBoot() {
  return <script dangerouslySetInnerHTML={{ __html: SEALED_BUY_BOOT }} />;
}

export function SealedBuyHero({
  best,
  paid,
  country,
  slug,
  presale,
}: {
  best: BuyRow;
  paid: { row: BuyRow; pctMore: number } | null;
  country: Country;
  slug: string;
  presale: boolean;
}) {
  const bestIsTcg = best.source.startsWith("tcgplayer");
  const verb = presale ? "Pre-order" : "Buy";
  return (
    <div className="sb-buy mt-4 flex-wrap items-stretch gap-2">
      <SealedBuySeen />
      <a
        href={best.href}
        target="_blank"
        rel={outboundRel()}
        data-retailer={best.retailer}
        data-page="sealed"
        data-card={slug}
        data-surface="sealed_hero_buy"
        data-pos={1}
        data-rank={1}
        data-gap={0}
        data-paid={bestIsTcg ? 1 : 0}
        className={`${buyButtonClass(best.ebay ? "ebay" : best.source)} min-w-0 flex-[1_1_16rem] justify-between px-4 py-3 text-sm sm:px-5 sm:text-base`}
      >
        <span className="min-w-0 truncate">
          {verb} {bestIsTcg ? "on" : "at"} {best.label}
        </span>
        <span className="num shrink-0">{money(total(best), country)} ↗</span>
      </a>
      {paid ? (
        <a
          href={paid.row.href}
          target="_blank"
          rel={outboundRel()}
          data-retailer={paid.row.retailer}
          data-page="sealed"
          data-card={slug}
          data-surface="sealed_hero_paid"
          data-gap={paid.pctMore}
          data-paid={1}
          className={`btn-buy min-w-0 flex-[1_1_12rem] justify-between px-4 py-3`}
        >
          <span className="min-w-0 truncate">
            {paidName(paid.row)}
            {paid.pctMore > 0 ? ` (+${paid.pctMore}%)` : ""}
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            <span className="num">{money(total(paid.row), country)}</span>
            <span className="rounded bg-black/20 px-1 text-[10px] font-medium uppercase">Ad</span>
          </span>
        </a>
      ) : null}
      <p className="w-full text-[11px] text-slate-500">
        {best.postage.charAt(0).toUpperCase() + best.postage.slice(1)}. Every store is in the table below, cheapest first.
      </p>
    </div>
  );
}
