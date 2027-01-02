"use client";
import { CaseTag } from "./CaseTag";
import { ADS_ON } from "@/lib/traffic-gate";
// TCGplayer's and eBay's listings, taking turns with TCGplayer first (owner, 2027-01-02: "number 1 TCG Player, number 2 would be eBay"), right under a
// page's title (owner, 2026-12-30: "Why are the TCGPlayer ads listings at the bottom of every page. They
// should be higher up or on the sides"). From GUTTER_MIN up they stand down both sides (GutterAds); at every narrower width, phones,
// tablets and laptops, this one compact strip leads the page, and the page has no second block below its content (FooterMiniChase looks
// for [data-title-ads]). Never above the title: the banner there went for good on 21 December.
//
//   • The rails' own sealed picks (/api/rail-sealed, the same shared request), most popular first, or the page's own set first (`about`).
//   • Small "Ad" label, rel sponsored, tagged title_<market> and tcg_phone_top. TCGplayer's prices in US$; eBay's only from a stored
//     listing, else a search with no price (ebay-turn.ts). Not a pop-up, never pinned to the screen.
//   • Browser only: the server HTML holds an empty box of its exact height, so nothing moves (CLS 0) and no crawler reads an ad.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { affiliateUrl, outboundRel } from "@/lib/affiliate";
import { CORE_QUIET } from "@/lib/core-quiet";
import type { Country } from "@/lib/country";
import type { HomePick } from "@/lib/home-ads";
import { loadHomePicks } from "@/lib/home-picks-client";
import type { RailSealed } from "@/lib/rail-sealed";
import { useCountry } from "./CountryProvider";
import { GUTTER_ADS_ON, GUTTER_MIN, loadSealed } from "./GutterAds";
import { phoneTcgHeadline, phoneTcgHide, phoneTcgTiles, PHONE_TCG_MAX, type AdAbout } from "./InlineAds";
import { dealPairs, ebayTurn, type TurnTile } from "./ebay-turn";

/** The off switch: with it false the block below the content draws again. */
export const TITLE_ADS_ON = (true) && ADS_ON; // traffic gate (owner, 19 Dec 2026)
/** Padding 16 + head 20 + gap 6 + tiles 120. */
export const TITLE_ADS_H = 162;

/** The in-page block's tiles (same picks, same order, none under two), linked under this strip's own tag, tcg_phone_top. Pure. */
export function titleTiles(items: RailSealed[], country = "US") {
  const shown = items.filter((s) => s.imageUrl && s.marketUsd > 0);
  return phoneTcgTiles(items, country).map((t, i) => ({ ...t, href: affiliateUrl(shown[i].tcgplayerUrl, "tcg_phone_top", "/phone-top"), retailer: "tcgplayer_phone_top" }));
}

/** TCGplayer and eBay take turns, TCGplayer first: one product, one shop. Pure. */
export function stripTiles(items: RailSealed[], held: HomePick[], country: Country): (TurnTile & { shop: "eBay" | "TCGplayer" })[] {
  const dealt = dealPairs(items.filter((s) => s.imageUrl && s.marketUsd > 0).slice(0, PHONE_TCG_MAX), held);
  const tcg = titleTiles(dealt, country);
  return tcg.map((t, i) => (i % 2 === 1 ? { ...ebayTurn(dealt[i], held, country, "title"), shop: "eBay" } : { ...t, key: dealt[i].id, card: dealt[i].slug, shop: "TCGplayer" }));
}

export function TitleAds({ about, className = "mt-5" }: { about?: AdAbout | null; className?: string }) {
  const { country } = useCountry();
  const path = usePathname() || "/";
  const [narrow, setNarrow] = useState<boolean | null>(null);
  const [items, setItems] = useState<{ of: string; sealed: RailSealed[] | null; held: HomePick[] } | undefined>(undefined);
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
    Promise.all([loadSealed(setId), loadHomePicks(country)]).then(([t, h]) => live && setItems({ of: country, sealed: t, held: h.ebay }));
    return () => {
      live = false;
    };
  }, [narrow, setId, country]);
  if (!TITLE_ADS_ON || CORE_QUIET) return null;
  const tiles = items?.sealed ? stripTiles(items.sealed, items.held, country) : [];
  if (narrow === false || (items && tiles.length === 0)) return null;
  const box = `phone-tcg-top ${phoneTcgHide()} ${className}`;
  if (!items?.sealed) return <div data-title-ads="" className={box} style={{ height: TITLE_ADS_H }} aria-hidden="true" />;
  const pg = `phone-top${path.split("/").slice(0, 2).join("-") || ""}`;
  return (
    <aside data-title-ads="" data-ad-placement="phone-tcg-top" aria-label="Ad: One Piece sealed on TCGplayer and eBay" className={`${box} card-surface flex min-w-0 flex-col overflow-hidden p-2`} style={{ height: TITLE_ADS_H }}>
      <div className="flex h-5 shrink-0 items-center gap-1.5">
        <span className="text-[10px] leading-3 text-slate-500">Ad</span>
        <span className="min-w-0 flex-1 truncate text-xs font-bold tracking-tight text-white">
          {phoneTcgHeadline(items.sealed, about)} on TCGplayer and eBay
        </span>
      </div>
      <ul role="list" className="mt-1.5 flex h-[120px] shrink-0 snap-x gap-2 overflow-x-auto overflow-y-hidden">
        {tiles.map((t, i) => (
          <li key={`top-${t.key}`} className="w-[92px] shrink-0 snap-start sm:w-auto sm:min-w-[92px] sm:flex-1">
            <a href={t.href} target="_blank" rel={outboundRel()} data-retailer={t.retailer} data-page={pg} data-card={t.card} data-surface="phone_tcg_top" title={t.name} aria-label={`${t.name}${t.price ? `, ${t.price}` : ""}, on ${t.shop} (sponsored)`} className="group flex h-[120px] flex-col rounded-md border border-ink-700 p-1 hover:border-slate-500">
              <span className="relative block h-[58px] w-full shrink-0 overflow-hidden rounded bg-ink-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image} alt={t.name} width={84} height={58} loading={i < 3 ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-contain p-0.5" />
                <CaseTag name={t.name} />
              </span>
              <span className="mt-1 block h-[14px] truncate text-[10px] font-semibold leading-[14px] text-slate-200 group-hover:text-white">{t.name}</span>
              <span className="num block h-4 truncate text-xs font-bold leading-4 text-white">{t.price ?? "See price"}</span>
              <span className={`mt-0.5 block h-[14px] shrink-0 truncate rounded-sm text-center text-[10px] font-bold leading-[14px] ${t.shop === "eBay" ? "border border-ink-700 text-white" : "bg-[#1f6fe5] text-[#ffffff]"}`}>{t.shop}</span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
