"use client";
// "Buy the case" (owner, 2026-12-31; lib/case-buy.ts): one slim band between a box's price history and its price rows, on its page and in
// its quick view, for everyone. Its name opens our case page, where every store is listed; TCGplayer then eBay (owner, 2027-01-02), each its own price in its
// own currency, or "Check on eBay" (owner, 2027-01-02). Tagged ads (data-ad / data-tier); never "the cheapest", a store row, JSON-LD or the feed.
import Link from "next/link";
import { affiliateUrl, ebayAffiliateUrl, ebaySearchUrl, onePieceEbayQuery, outboundRel } from "@/lib/affiliate";
import type { CaseBuyData, CasePage } from "@/lib/case-buy";
import type { Country } from "@/lib/country";
import { formatMoney } from "@/lib/format-currency";
import { adPriceUsd } from "@/lib/fx";

const BTN = "flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center rounded-lg px-3 py-1 text-xs font-semibold leading-4 sm:flex-none sm:min-w-[7.5rem]";

export function CaseBuy({ data, country, page, className = "" }: { data: CaseBuyData; country: Country; page: CasePage; className?: string }) {
  const shelf = page === "cases" || page === "set";
  const top = data.ebay[country];
  const href = top ? ebayAffiliateUrl(top.url, `${page}-case`) : ebaySearchUrl(country, onePieceEbayQuery(data.name), `${page}-case`);
  const price = top ? formatMoney(top.priceCents, top.currency) : null;
  const link = { target: "_blank", rel: outboundRel(), "data-page": "sealed", "data-card": data.slug, "data-surface": "case_buy" };
  return (
    <div data-ad="case-buy" data-tier="case" role="group" aria-label={`Ad: ${data.name}`} className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-ink-700 bg-ink-850 p-3 ${className}`}>
      {shelf && data.img ? <img src={data.img.replace("_in_1000x1000", "_200w")} alt={data.name} width={56} height={56} loading="lazy" decoding="async" className="h-14 w-14 shrink-0 rounded-md bg-[#ffffff] object-contain p-1" /> : null}
      <div className={`min-w-0 flex-1 ${shelf ? "basis-40" : "basis-52"}`}>
        <p className="text-xs text-slate-400">{shelf ? "Ad" : "Ad · Buying several? Get the sealed case"}</p>
        <Link href={`/sealed/${data.slug}`} prefetch={false} data-case-link="" className="line-clamp-2 text-sm font-semibold leading-5 text-white underline-offset-2 hover:underline">
          {data.name}
        </Link>
        {data.perBox ? <p className="num text-xs text-slate-400">About {adPriceUsd(data.perBox)} a box at TCGplayer</p> : null}
      </div>
      <div className="flex w-full gap-2 sm:w-auto">
        {data.tcg ? (
          <a {...link} href={affiliateUrl(data.tcg.url, `tcg_case_${page}`, `/sealed/${data.slug}`)} data-retailer="tcgplayer" className={`${BTN} bg-[#15803d] text-[#ffffff] hover:bg-[#166534]`} aria-label={`${data.name} on TCGplayer, market price ${adPriceUsd(data.tcg.cents)}`}>
            <span>TCGplayer</span>
            <b className="num text-sm">{adPriceUsd(data.tcg.cents)}</b>
          </a>
        ) : null}
        <a {...link} href={href} data-retailer={top ? "ebay_case" : "ebay_sealed_search"} className={`${BTN} bg-[#15803d] text-[#ffffff] hover:bg-[#166534]`} aria-label={`${data.name} on eBay${price ? `, ${price}` : ""}`}>
          {price ? (
            <>
              <span>eBay</span>
              <b className="num text-sm">{price}</b>
            </>
          ) : (
            <span>Check on eBay</span>
          )}
        </a>
      </div>
    </div>
  );
}

/** Cases with their buy buttons at the top of a cases list or a set page (lib/case-buy.ts pickCases). Nothing to sell: nothing drawn. */
export function CaseShelf({ title, cases, country, page, className = "" }: { title: string; cases: readonly CaseBuyData[]; country: Country; page: "cases" | "set"; className?: string }) {
  if (!cases.length) return null;
  return (
    <section aria-label={title} data-case-shelf="" className={className}>
      <h2 className="mb-3 text-lg font-bold text-white">{title}</h2>
      <div className={`grid gap-3 ${cases.length > 1 ? "lg:grid-cols-2" : ""}`}>
        {cases.map((c) => (
          <CaseBuy key={c.slug} data={c} country={country} page={page} />
        ))}
      </div>
    </section>
  );
}
