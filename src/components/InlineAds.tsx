"use client";
import { ADS_ON } from "@/lib/traffic-gate";

import { useEffect, useState } from "react";
import { applyAdLook } from "@/lib/ad-look";
import { affiliateUrl, ebaySearchUrl, onePieceEbayQuery, outboundRel } from "@/lib/affiliate";
import type { ChaseTile } from "@/lib/listing-panel";
import type { Country } from "@/lib/country";
import { useCountry } from "./CountryProvider";
import { railTiles, TCG_SEARCH, type Tile } from "./PhoneDockAds";
import { GUTTER_ADS_ON, GUTTER_MIN, loadSealed } from "./GutterAds";
import { PHONE_TOP_ON } from "./PhoneTopAd";
import { adPriceUsd, AD_USD_NOTE } from "@/lib/fx";
import type { RailSealed } from "@/lib/rail-sealed";
import { CORE_QUIET } from "@/lib/core-quiet";

// The two big ad banners (owner, 2026-11-14: "separate big ad banners for TCGplayer and eBay", replacing the one mixed block of
// 2026-11-13): one banner for eBay and one for TCGplayer, side by side from lg and stacked below it, each with its own "Ad" label, a
// big "Browse on …" button and up to four real cards (a live eBay listing in the visitor's market; TCGplayer's market price), labelled
// and tagged ebay_inline / tcgplayer_inline, surface `inline_ads`.
//
//   • At the TOP of every page: directly under the hero on the home page, under the page's header elsewhere (owner, 2026-11-14).
//   • Browser only: nothing in the server HTML (no SEO change). It asks /api/chase (the CDN-held answer the phone dock uses) after
//     hydration, and both banners' height is reserved from the first client paint (CLS 0). A side with fewer than two tiles keeps its
//     banner and shows the button alone.
//   • Calm and native: the site's own card surface, hairline border and slate text; no brand colours, no pop-up, nothing fixed.
//   • Plus and Premium see it like everyone else (owner, 2026-12-02: Premium sees all ads).
//   • Only these two retailers, every link rel sponsored. Never a store row, a best price, a deal or an alert. One of each per page:
//     pages place the pair once; articles and the quick views never carry it.

export const INLINE_MAX = 4;

/** The banners' tiles: up to four live eBay listings in the visitor's market and up to four TCGplayer cards; a side with fewer than two is empty. Pure. */
export function inlineTiles(chase: ChaseTile[], country: string): { ebay: Tile[]; tcg: Tile[] } {
  const all = railTiles(chase, country, "inline");
  const ebayAll = all.ebay.filter((t) => t.retailer === "ebay_inline" && t.image);
  const tcgAll = all.tcg.filter((t) => t.image);
  return { ebay: ebayAll.length >= 2 ? ebayAll.slice(0, INLINE_MAX) : [], tcg: tcgAll.length >= 2 ? tcgAll.slice(0, INLINE_MAX) : [] };
}

// One fetch per page view.
let inflight: Promise<ChaseTile[] | null> | null = null;
export function load(): Promise<ChaseTile[] | null> {
  if (!inflight) {
    inflight = fetch("/api/chase")
      .then((r) => (r.ok ? (r.json() as Promise<ChaseTile[]>) : null))
      .then((t) => (Array.isArray(t) ? t : null))
      .catch(() => null);
  }
  return inflight;
}

/** One banner's height: padding 32 + head 44 + tiles 176 + note 14 (+ gap). */
export const BANNER_H = 280;

function Banner({ brand, tag, headline, cta, ctaHref, ctaRetailer, tiles, note, page }: { brand: string; tag: "ebay" | "tcg"; headline: string; cta: string; ctaHref: string; ctaRetailer: string; tiles: Tile[]; note: string; page: string }) {
  return (
    <aside data-ad-placement="inline-ads" data-banner={tag} aria-label={`Sponsored: ${headline}`} className="card-surface flex min-w-0 flex-col overflow-hidden p-3 sm:p-4" style={{ height: BANNER_H }}>
      <div className="flex h-11 shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2">
            <span className="rounded border border-ink-700 px-1.5 text-[11px] font-bold leading-[18px] text-slate-400">Ad</span>
            <span className="text-base font-bold tracking-tight text-white">{brand}</span>
          </p>
          <p className="mt-0.5 truncate text-xs text-slate-400">{headline}</p>
        </div>
        <a href={ctaHref} target="_blank" rel={outboundRel()} data-retailer={ctaRetailer} data-page={page} data-surface="inline_ads" className="shrink-0 whitespace-nowrap rounded-full bg-white px-4 py-2 text-xs font-semibold text-ink-950 hover:bg-slate-200 sm:text-sm">
          {cta} →
        </a>
      </div>
      <ul role="list" className="mt-3 flex h-[176px] shrink-0 snap-x gap-3 overflow-x-auto overflow-y-hidden">
        {tiles.map((t) => (
          <li key={`${t.retailer}-${t.key}`} className="w-[120px] shrink-0 snap-start">
            <a href={t.href} target="_blank" rel={outboundRel()} data-retailer={t.retailer} data-page={page} data-card={t.card} data-surface="inline_ads" title={`${t.name} · ${t.price}`} className="group flex h-full flex-col">
              <span className="relative block h-[100px] w-full overflow-hidden rounded-md border border-ink-700 bg-ink-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image} alt={t.name} width={120} height={100} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-0.5" />
              </span>
              <span className="mt-1.5 line-clamp-2 block h-8 text-[11px] font-semibold leading-4 text-slate-200 group-hover:text-white">{t.name}</span>
              <span className="num block h-[18px] truncate text-sm font-bold leading-[18px] text-white">{t.price}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-auto h-3.5 truncate text-[11px] leading-[14px] text-slate-400">{note}</p>
    </aside>
  );
}

/** OFF since 2026-12-03 (owner: "remove any of the other ads that aren't getting clicks"): under the bar of 2 clicks per 100 viewers or A$20 a week outside a sale; across the family these blocks drew about 1 click per 1,000 visitors. DECISIONS.md, 2026-12-03. */
export const INLINE_ADS_ON = (false) && ADS_ON; // traffic gate (owner, 19 Dec 2026)

export function InlineAds(props: { page: string; className?: string; boxing?: boolean; about?: AdAbout | null }) {
  // The Boxing Day band (owner, 2026-12-25: "more ads … we dont want to miss it") draws its tiles while the other mounts stay off.
  if (props.boxing && ADS_ON) return <InlineAdsOn {...props} />;
  if (!INLINE_ADS_ON) return PHONE_TCG_ON ? <PhoneTcgAds page={props.page} className={props.className} about={props.about} /> : null;
  return <InlineAdsOn {...props} />;
}

function InlineAdsOn({ page, className = "" }: { page: string; className?: string }) {
  useEffect(() => applyAdLook(), []);
  const { country } = useCountry();
  const [chase, setChase] = useState<ChaseTile[] | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    load().then((t) => live && setChase(t));
    return () => {
      live = false;
    };
  }, []);
  if (chase === null) return null;
  if (chase === undefined) {
    return (
      <div className={`grid gap-3 lg:grid-cols-2 ${className}`} aria-hidden="true" data-ad-placement="inline-ads">
        <div style={{ height: BANNER_H }} />
        <div style={{ height: BANNER_H }} />
      </div>
    );
  }
  const { ebay, tcg } = inlineTiles(chase, country);
  const ebayHref = ebaySearchUrl(country as Country, onePieceEbayQuery("chase card"), "inline-ads");
  const tcgHref = affiliateUrl(TCG_SEARCH, "tcgplayer_inline", `/${page}`);
  return (
    <div className={`grid gap-3 lg:grid-cols-2 ${className}`}>
      <Banner
        brand="eBay"
        tag="ebay"
        headline="One Piece cards on eBay · live listings"
        cta="Browse on eBay"
        ctaHref={ebayHref}
        ctaRetailer="ebay_inline_search"
        tiles={ebay}
        note="Affiliate links: OP Compare may earn a commission, at no extra cost to you."
        page={page}
      />
      <Banner
        brand="TCGplayer"
        tag="tcg"
        headline="One Piece cards on TCGplayer · market prices"
        cta="Browse on TCGplayer"
        ctaHref={tcgHref}
        ctaRetailer="tcgplayer_inline"
        tiles={tcg}
        note={`Affiliate links: OP Compare may earn a commission, at no extra cost to you.${country !== "US" ? ` ${AD_USD_NOTE}` : ""}`}
        page={page}
      />
    </div>
  );
}

// The phone TCGplayer strip (owner, 2026-12-08: "TCGplayer earnings have dropped … the ads aren't showing on mobile phone"). The side
// rails (GutterAds) need GUTTER_MIN px, so phones, tablets and laptops saw no TCGplayer ad block at all once the banners and the dock
// went off on 2026-12-03. Under GUTTER_MIN this renders, in the banners' own mount points (below the page's content, never above it):
//
//   • ONE TCGplayer block: SEALED products on TCGplayer, most popular first (the rails' own picks, /api/rail-sealed, lib/rail-sealed.ts,
//     the same shared request), up to PHONE_TCG_MAX, scrolling sideways, and a "Browse" button.
//   • Small "Ad" label; rel sponsored (outboundRel); tagged tcg_phone, data-retailer tcgplayer_phone, surface phone_tcg_ads, so its
//     clicks read on their own (read 22 Dec).
//   • Not a pop-up, not fixed, never over the page, no prompt. Its height is reserved in the server HTML (an empty box, no content, no
//     SEO change) and hidden from GUTTER_MIN up by CSS, so nothing moves (CLS 0). Nothing is fetched on a wide window.
//   • TCGplayer only: no eBay, no Amazon. Plus and Premium see it like everyone (owner, 2026-12-02).
export const PHONE_TCG_ON = (true) && ADS_ON; // traffic gate (owner, 19 Dec 2026)
export const PHONE_TCG_MAX = 8;
/** The block's height: padding 24 + head 40 + gap 10 + tiles 164 + gap 6 + note 14. */
export const PHONE_TCG_H = 262;

/** The strip's tiles: sealed TCGplayer picks with a photo and a price, most popular first, tagged tcg_phone; none under two. Pure. */
export function phoneTcgTiles(items: RailSealed[], country = "US"): Tile[] {
  const tiles = items
    .filter((s) => s.imageUrl && s.marketUsd > 0)
    .map((s) => ({ key: s.id, href: affiliateUrl(s.tcgplayerUrl, "tcg_phone", "/phone-ads"), image: s.imageUrl, name: s.name, price: adPriceUsd(s.marketUsd), retailer: "tcgplayer_phone", card: s.slug }));
  return tiles.length >= 2 ? tiles.slice(0, PHONE_TCG_MAX) : [];
}

/** Whose page a mount is on (owner, 2026-12-27: "smarter ad placements"): that set's own products lead (/api/rail-sealed?set=), the popular
 *  ones fill the row up, and the headline names the set once ABOUT_MIN of the tiles really are from it. `skip`: the page's own product. */
export type AdAbout = { id: number; name: string; skip?: string };
export const ABOUT_MIN = 3;
export function phoneTcgHeadline(items: readonly RailSealed[], about?: AdAbout | null): string {
  return about && items.slice(0, PHONE_TCG_MAX).filter((s) => s.set === about.id).length >= ABOUT_MIN ? about.name : "Popular sealed";
}
/** Hidden only where another TCGplayer block really shows. The rails and the phone top strip went off on 21 Dec 2026 but this one still gave
 *  way to both, so phones and wide windows had no in-page ad at all (found 2026-12-27). Literals, so Tailwind's scanner sees the classes. */
export const phoneTcgHide = (): string => [PHONE_TOP_ON && !CORE_QUIET ? "max-md:hidden" : "", GUTTER_ADS_ON ? "min-[1880px]:hidden" : ""].filter(Boolean).join(" ");

function PhoneTcgAds({ page, className = "", about }: { page: string; className?: string; about?: AdAbout | null }) {
  const { country } = useCountry();
  const [narrow, setNarrow] = useState<boolean | null>(null);
  const [items, setItems] = useState<RailSealed[] | null | undefined>(undefined);
  useEffect(() => {
    if (document.documentElement.matches(".capacitor-native")) return setNarrow(false);
    const mq = window.matchMedia(`(min-width: ${GUTTER_MIN}px)`);
    const update = () => setNarrow(!GUTTER_ADS_ON || !mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const setId = about?.id;
  useEffect(() => {
    if (!narrow) return;
    let live = true;
    loadSealed(setId).then((t) => live && setItems(t));
    return () => {
      live = false;
    };
  }, [narrow, setId]);
  const shown = (items ?? []).filter((s) => s.slug !== about?.skip);
  const tiles = phoneTcgTiles(shown, country);
  const headline = phoneTcgHeadline(shown, about);
  if (narrow === false || items === null || (items && tiles.length === 0)) return null;
  const box = `phone-tcg-ads ${phoneTcgHide()} ${className}`;
  if (!items) return <div className={box} style={{ height: PHONE_TCG_H }} aria-hidden="true" />;
  const pg = `phone-${page}`;
  return (
    <aside data-ad-placement="phone-tcg-ads" aria-label="Ad: One Piece sealed on TCGplayer" className={`${box} card-surface flex min-w-0 flex-col overflow-hidden p-3`} style={{ height: PHONE_TCG_H }}>
      <div className="flex h-10 shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5">
            <span className="text-[10px] leading-3 text-slate-500">Ad</span>
            <span className="min-w-0 truncate text-sm font-bold tracking-tight text-white">{headline} on TCGplayer</span>
          </p>
          <p className="truncate text-[11px] text-slate-400">{headline === "Popular sealed" ? "Most popular first" : "This set first"} · TCGplayer{country !== "US" ? " · prices in US$" : " prices"}</p>
        </div>
        <a href={affiliateUrl(TCG_SEARCH, "tcg_phone", `/${pg}`)} target="_blank" rel={outboundRel()} data-retailer="tcgplayer_phone" data-page={pg} data-surface="phone_tcg_ads" className="shrink-0 whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink-950 hover:bg-slate-200">
          Browse →
        </a>
      </div>
      <ul role="list" className="mt-2.5 flex h-[164px] shrink-0 snap-x gap-3 overflow-x-auto overflow-y-hidden">
        {tiles.map((t, i) => (
          <li key={`phone-${t.key}`} className="w-[112px] shrink-0 snap-start">
            <a href={t.href} target="_blank" rel={outboundRel()} data-retailer={t.retailer} data-page={pg} data-card={t.card} data-surface="phone_tcg_ads" aria-label={`${t.name}, ${t.price}, on TCGplayer (sponsored)`} className="group flex h-full flex-col">
              <span className="relative block h-[104px] w-full overflow-hidden rounded-md border border-ink-700 bg-ink-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image} alt={t.name} width={112} height={104} loading={i < 3 ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-contain p-0.5" />
              </span>
              <span className="mt-1 line-clamp-2 block h-8 text-[11px] font-semibold leading-4 text-slate-200 group-hover:text-white">{t.name}</span>
              <span className="num block h-[18px] truncate text-sm font-bold leading-[18px] text-white">{t.price}</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-auto h-3.5 truncate text-[10px] leading-[14px] text-slate-500">Affiliate links: OP Compare may earn a commission.</p>
    </aside>
  );
}
