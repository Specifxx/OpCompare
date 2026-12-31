"use client";
// "Buy the case" (owner, 2026-12-31; lib/case-buy.ts): one slim band between a box's price history and its price rows, on its page and in
// its quick view, for everyone. Its name opens our case page, where every store is listed; eBay then TCGplayer, each its own price in its
// own currency or "See price". Tagged ads (data-ad / data-tier); never "the cheapest", a store row, JSON-LD or the feed.
import Link from "next/link";
import { affiliateUrl, ebayAffiliateUrl, ebaySearchUrl, onePieceEbayQuery, outboundRel } from "@/lib/affiliate";
import type { CaseBuyData } from "@/lib/case-buy";
import type { Country } from "@/lib/country";
import { formatMoney } from "@/lib/format-currency";
import { adPriceUsd } from "@/lib/fx";

const BTN = "flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center rounded-lg px-3 py-1 text-xs font-semibold leading-4 sm:flex-none sm:min-w-[7.5rem]";

export function CaseBuy({ data, country, page, className = "" }: { data: CaseBuyData; country: Country; page: "item" | "quickview"; className?: string }) {
  const top = data.ebay[country];
  const href = top ? ebayAffiliateUrl(top.url, `${page}-case`) : ebaySearchUrl(country, onePieceEbayQuery(data.name), `${page}-case`);
  const price = top ? formatMoney(top.priceCents, top.currency) : null;
  const link = { target: "_blank", rel: outboundRel(), "data-page": "sealed", "data-card": data.slug, "data-surface": "case_buy" };
  return (
    <div data-ad="case-buy" data-tier="case" role="group" aria-label={`Ad: ${data.name}`} className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-ink-700 bg-ink-850 p-3 ${className}`}>
      <div className="min-w-0 flex-1 basis-52">
        <p className="text-xs text-slate-400">Ad · Buying several? Get the sealed case</p>
        <Link href={`/sealed/${data.slug}`} prefetch={false} data-case-link="" className="line-clamp-2 text-sm font-semibold leading-5 text-white underline-offset-2 hover:underline">
          {data.name}
        </Link>
        {data.perBox ? <p className="num text-xs text-slate-400">About {adPriceUsd(data.perBox)} a box at TCGplayer</p> : null}
      </div>
      <div className="flex w-full gap-2 sm:w-auto">
        <a {...link} href={href} data-retailer={top ? "ebay_case" : "ebay_sealed_search"} className={`${BTN} bg-[#0064d2] text-[#ffffff] hover:brightness-110`} aria-label={`${data.name} on eBay${price ? `, ${price}` : ""}`}>
          <span>eBay</span>
          <b className="num text-sm">{price ?? "See price"}</b>
        </a>
        {data.tcg ? (
          <a {...link} href={affiliateUrl(data.tcg.url, `tcg_case_${page}`, `/sealed/${data.slug}`)} data-retailer="tcgplayer" className={`${BTN} border border-ink-700 text-white hover:border-[#1f6fe5]`} aria-label={`${data.name} on TCGplayer, market price ${adPriceUsd(data.tcg.cents)}`}>
            <span>TCGplayer</span>
            <b className="num text-sm">{adPriceUsd(data.tcg.cents)}</b>
          </a>
        ) : null}
      </div>
    </div>
  );
}
