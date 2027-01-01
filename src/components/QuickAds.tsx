"use client";
// The quick views' two ad blocks (owner, 2026-12-28, from the owner's sketch): eBay's live listings first on the right, TCGplayer's
// listings under the photo on the left. "if they don't have TCG Player or eBay, that's fine. Just don't put it there": an empty block
// draws nothing, not even a heading. Display only: never a price row, a rank or "the cheapest". The data is the quick-view routes'
// (lib/quick-ads.ts): stored listings and market prices, no call to eBay or TCGplayer.
// Each tile ends in a solid "View on eBay" button (owner, 2026-12-30: "get more eBay ads more attention").
import type { ReactNode } from "react";
import { ebayAffiliateUrl, outboundRel } from "@/lib/affiliate";
import { COUNTRIES, type Country } from "@/lib/country";
import { money } from "@/lib/format";
import { panelTitle, type PanelListing } from "@/lib/listing-panel";
import type { QuickTcgAds } from "@/lib/quick-ads";
import { CaseTag } from "./CaseTag";
import { EbayWordmark } from "./AffiliateAds";

const LABEL = "text-xs font-semibold uppercase tracking-wide text-slate-400";
const MORE = "ml-auto inline-flex min-h-8 items-center text-xs font-semibold text-brand-400 hover:underline";

/** The visitor's market's stored listings, in the panel's order. Only ones priced in that market's own currency. */
export function ebayListingsFor(listings: readonly PanelListing[] | undefined, country: Country): PanelListing[] {
  return (listings ?? [])
    .filter((l) => l.market === country && l.currency === COUNTRIES[country].currency)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 8);
}

export function QuickEbayListings({
  listings,
  country,
  search,
  page,
  card,
  className = "",
}: {
  listings: PanelListing[];
  country: Country;
  /** The "Search eBay" link, with the page's own tag. */
  search: ReactNode;
  page: string;
  card: string;
  className?: string;
}) {
  if (!listings.length) return null;
  return (
    <section data-ad-placement="" aria-label="Ad: live listings on eBay" className={`qv-ebay min-w-0 ${className}`}>
      <div className="mb-1.5 flex items-center gap-2 whitespace-nowrap">
        <EbayWordmark className="text-base leading-none" />
        <span className={LABEL}>Ad · live listings</span>
        {search}
      </div>
      <ul className="flex gap-2 overflow-x-auto pb-1">
        {listings.map((l) => (
          <li key={`${l.rank}-${l.url}`} className="qv-ebay-tile shrink-0">
            <a
              href={ebayAffiliateUrl(l.url, "card-panel")}
              target="_blank"
              rel={outboundRel()}
              data-retailer="ebay_carousel"
              data-page={page}
              data-card={card}
              data-surface="ebay_carousel"
              className="flex h-full flex-col rounded-lg border border-ink-700 bg-ink-900 p-2 transition-colors hover:border-ink-600 hover:bg-ink-800"
            >
              <span className="relative block aspect-[5/4] w-full overflow-hidden rounded bg-ink-950">
                {l.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.imageUrl} alt="Live eBay listing" loading="lazy" decoding="async" className="h-full w-full object-contain" />
                ) : null}
                <CaseTag name={l.title} />
              </span>
              <span className="mt-1.5 line-clamp-2 min-h-8 text-xs leading-4 text-slate-300">{panelTitle(l.title, 80)}</span>
              <span className="num mt-1 block text-base font-extrabold leading-5 text-white">{money(l.priceCents, country)}</span>
              <span className="block min-h-4 text-xs leading-4 text-slate-400">
                {l.shippingCents === 0 ? "Free postage" : l.shippingCents != null ? `+ ${money(l.shippingCents, country)} postage` : ""}
              </span>
              <span className="mt-1.5 flex h-8 items-center justify-center whitespace-nowrap rounded-md bg-[#0064d2] text-xs font-bold text-[#ffffff]">View on eBay</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The "Search eBay" link's look, for the page's own tagged anchor. */
export const QUICK_SEARCH_LINK = MORE;

export function QuickTcgListings({ ads, page, className = "" }: { ads: QuickTcgAds | null | undefined; page: string; className?: string }) {
  if (!ads?.tiles.length) return null;
  const tag = ads.tag ?? "tcgplayer_quickview";
  return (
    <section data-ad-placement="" aria-label="Ad: TCGplayer listings" className={`min-w-0 ${className}`}>
      <div className="mb-1.5 flex items-center gap-2 whitespace-nowrap">
        <span className="text-sm font-black tracking-tight text-white">
          TCG<span className="text-sky-400">player</span>
        </span>
        <span className={LABEL}>Ad · live listings</span>
        <a href={ads.searchHref} target="_blank" rel={outboundRel()} data-retailer={tag} data-page={page} data-surface="tcg_quickview" className={MORE}>
          See all →
        </a>
      </div>
      <ul className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {ads.tiles.map((t) => (
          <li key={t.slug} className="w-60 shrink-0 lg:w-full">
            <a
              href={t.href}
              target="_blank"
              rel={outboundRel()}
              data-retailer={tag}
              data-page={page}
              data-card={t.slug}
              data-surface="tcg_quickview"
              className="flex h-full items-center gap-2.5 rounded-lg border border-ink-700 bg-ink-900 p-1.5 pr-2.5 transition-colors hover:border-ink-600 hover:bg-ink-800"
            >
              <span className="relative block h-14 w-12 shrink-0 overflow-hidden rounded bg-ink-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.imageUrl} alt={`${t.name} on TCGplayer`} loading="lazy" decoding="async" className="h-full w-full object-contain" />
                <CaseTag name={t.name} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-xs leading-4 text-slate-300">{t.name}</span>
                <span className="mt-0.5 block whitespace-nowrap text-xs text-slate-400">
                  <span className="num text-sm font-extrabold text-white">{money(t.marketUsd, "US")}</span> market price
                </span>
              </span>
              <span aria-hidden className="shrink-0 rounded-md bg-[#1f6fe5] px-3 py-1.5 text-xs font-bold text-[#ffffff]">
                View
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The eBay block's place while the popup loads: the block's own height, so nothing jumps when the listings arrive. */
export function QuickEbayShimmer({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`qv-ebay-wait animate-pulse rounded-lg bg-ink-800/70 ${className}`} />;
}
