"use client";
// THE POP-UP ADVERTISER TEST (owner, 2026-12-03: "change the pop up ad from TCGplayer to eBay listings across all sites and see if
// that gives us more revenue"; an explicit one-off override of the standing "no eBay in pop-ups" rule, for this test only).
//
// A clean 50/50 by visitor, sticky in localStorage `pop-arm` (lib/popup-arm.ts), for the corner card (components/TcgSalePopup.tsx):
//   "tcg"  today's card: TCGplayer's offer and gift ideas.
//   "ebay" the same slot and rules (once a visit, never while typing, the visit's one prompt), but live eBay listings from the site's
//          own day-old chase answer (/api/chase, the one the dock reads: no new eBay call). Labelled Ad, rel sponsored, EPN placement
//          `popup-ads`, data-retailer/surface `ebay_popup` (the document click listener sends the buy_click).
// A market with fewer than two live listings shows the TCGplayer card and is recorded "ebay_empty".
// Events: `popup_shown {arm, site, market}`, `popup_click {arm, site, kind}` (3 properties each). Earnings per arm: EPN custom id
// `popup-ads` is the eBay arm; Impact `bf-popup` / `gift-popup` the TCGplayer arm. Window 3-10 Dec in code (POPUP_TEST).
import { track } from "@vercel/analytics";
import { ebayAffiliateUrl } from "@/lib/affiliate";
import type { ChaseTile } from "@/lib/listing-panel";
import { useCountryMaybe } from "@/components/CountryProvider";
import { fmt } from "@/components/PhoneDockAds";
import { MAX_TILES, POPUP_SITE, type PopupTile } from "@/lib/popup-arm";

export { MIN_TILES, POPUP_ARM_KEY, POPUP_TEST, popupArm, popupTestOn, type PopupArm, type PopupTile } from "@/lib/popup-arm";

export function usePopupMarket(): string {
  return useCountryMaybe()?.country ?? "US";
}

/** Live eBay listings in the visitor's market from /api/chase, most valuable card first. Only real listings, never a bare search. */
export async function loadPopupEbay(market: string): Promise<PopupTile[]> {
  try {
    const r = await fetch("/api/chase");
    if (!r.ok) return [];
    const tiles = (await r.json()) as ChaseTile[];
    if (!Array.isArray(tiles)) return [];
    return [...tiles]
      .sort((a, b) => b.marketUsd - a.marketUsd)
      .flatMap((t) => {
        const live = t.listings[market];
        return live && (live.imageUrl || t.imageUrl) ? [{ t, live }] : [];
      })
      .slice(0, MAX_TILES)
      .map(({ t, live }) => {
        return { key: String(t.slug ?? t.id), href: ebayAffiliateUrl(live.url, "popup-ads"), image: live.imageUrl || t.imageUrl, name: t.name, price: fmt(live.priceCents, live.currency), cents: live.priceCents };
      });
  } catch {
    return [];
  }
}

function send(name: string, props: Record<string, string>): void {
  try {
    track(name, props);
  } catch {
    /* analytics never gets in the way */
  }
}

export function popupShown(arm: string, market: string): void {
  send("popup_shown", { arm, site: POPUP_SITE, market });
}

/** A click anywhere in the card, either arm. The eBay tiles' buy_click comes from the site's document listener (data-retailer). */
export function popupClick(arm: string, a: HTMLAnchorElement | null, _market: string): void {
  const href = a?.href ?? "";
  const kind = /ebay\./i.test(href) ? "ebay" : /tcgplayer|impact\.com|\/out\/tcgplayer/i.test(href) ? "tcgplayer" : href.startsWith(location.origin) ? "store" : "other";
  send("popup_click", { arm, site: POPUP_SITE, kind });
}
