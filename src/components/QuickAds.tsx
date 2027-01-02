"use client";
// The quick views' two ad blocks (owner, 2026-12-28, from the owner's sketch): eBay's live listings first on the right, TCGplayer's
// listings under the photo on the left. "if they don't have TCG Player or eBay, that's fine. Just don't put it there": an empty block
// draws nothing, not even a heading. Display only: never a price row, a rank or "the cheapest". The data is the quick-view routes'
// (lib/quick-ads.ts): stored listings and market prices, no call to eBay or TCGplayer.
// Each tile ends in the green button (owner, 2027-01-02: "View deal", or "Check on eBay" where a tile has no price).
import type { ReactNode } from "react";
import { ebayAffiliateUrl, ebaySearchUrl, onePieceEbayQuery, outboundRel } from "@/lib/affiliate";
import { COUNTRIES, type Country } from "@/lib/country";
import { money } from "@/lib/format";
import { panelTitle, type PanelListing } from "@/lib/listing-panel";
import type { QuickTcgAds } from "@/lib/quick-ads";
import { DEAL_LABEL, checkButtonLabel } from "@/lib/buy-button";
import { CaseTag } from "./CaseTag";
import { EbayWordmark } from "./AffiliateAds";

/** The buy buttons' green (`.btn-buy`), for a span inside a linked tile. */
const GREEN = "bg-[#15803d] text-[#ffffff]";
const LABEL = "text-xs font-semibold uppercase tracking-wide text-slate-400";
const MORE = "ml-auto inline-flex min-h-8 items-center text-xs font-semibold text-brand-400 hover:underline";

/** The visitor's market's stored listings, in the panel's order. Only ones priced in that market's own currency. */
export function ebayListingsFor(listings: readonly PanelListing[] | undefined, country: Country): PanelListing[] {
  return (listings ?? [])
    .filter((l) => l.market === country && l.currency === COUNTRIES[country].currency)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 8);
}

/** A tagged eBay search drawn as a tile: no price, no listing, no API call. */
export interface EbaySearchTile {
  name: string;
  imageUrl: string | null;
}

/**
 * eBay tiles for a product we hold no listing of (owner, 2027-01-02: "EVEN IF THE PRICE IS UNDER THE EBAY BARRIER, WE SHOULD STILL HAVE SOME
 * EBAY ADS … JUST NOT USING THE API"): searches of the product itself, then of what TCGplayer's block names beside it.
 */
export function ebaySearchTiles(o: { name: string; image: string | null; more?: readonly { name: string; imageUrl: string }[] }): EbaySearchTile[] {
  return [{ name: o.name, imageUrl: o.image }, ...(o.more ?? []).filter((t) => t.imageUrl !== o.image && t.name !== o.name)].slice(0, 6);
}

export function QuickEbayListings({
  listings,
  searches = [],
  country,
  search,
  page,
  card,
  className = "",
}: {
  listings: PanelListing[];
  /** Drawn only while there is no listing (ebaySearchTiles). */
  searches?: readonly EbaySearchTile[];
  country: Country;
  /** The "Search eBay" link, with the page's own tag. */
  search: ReactNode;
  page: string;
  card: string;
  className?: string;
}) {
  if (!listings.length && !searches.length) return null;
  return (
    <section data-ad-placement="" aria-label={listings.length ? "Ad: live listings on eBay" : "Ad: search eBay"} className={`qv-ebay min-w-0 ${className}`}>
      <div className="mb-1.5 flex items-center gap-2 whitespace-nowrap">
        <EbayWordmark className="text-base leading-none" />
        <span className={LABEL}>{listings.length ? "Ad · live listings" : "Ad"}</span>
        {search}
      </div>
      <ul className="flex gap-2 overflow-x-auto pb-1">
        {(listings.length ? [] : searches).map((t) => (
          <li key={t.name} className="qv-ebay-tile shrink-0">
            <a
              href={ebaySearchUrl(country, onePieceEbayQuery(t.name), `${page}-tile`)}
              target="_blank"
              rel={outboundRel()}
              data-retailer="ebay_search"
              data-page={page}
              data-card={card}
              data-surface="ebay_carousel"
              className="flex h-full flex-col rounded-lg border border-ink-700 bg-ink-900 p-2 transition-colors hover:border-ink-600 hover:bg-ink-800"
            >
              <span className="relative block aspect-[5/4] w-full overflow-hidden rounded bg-ink-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {t.imageUrl ? <img src={t.imageUrl} alt={`${t.name}: search eBay`} loading="lazy" decoding="async" className="h-full w-full object-contain" /> : null}
                <CaseTag name={t.name} />
              </span>
              <span className="mt-1.5 line-clamp-2 min-h-8 text-xs leading-4 text-slate-300">{t.name}</span>
              <span className="mt-1 block min-h-9 text-xs leading-5 text-slate-400">Live prices on eBay</span>
              <span className={`mt-1.5 flex h-8 items-center justify-center whitespace-nowrap rounded-md text-xs font-bold ${GREEN}`}>{checkButtonLabel("ebay")}</span>
            </a>
          </li>
        ))}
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
              <span className={`mt-1.5 flex h-8 items-center justify-center whitespace-nowrap rounded-md text-xs font-bold ${GREEN}`}>{DEAL_LABEL}</span>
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
              <span aria-hidden className={`shrink-0 rounded-md px-2.5 py-1.5 text-xs font-bold ${GREEN}`}>
                View deal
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
