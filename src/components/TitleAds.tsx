"use client";
import { ADS_ON } from "@/lib/traffic-gate";
// TCGplayer's listings right under a page's title (owner, 2026-12-30: "Why are the TCGPlayer ads listings at the bottom of every page. They
// should be higher up or on the sides"). From GUTTER_MIN up they stand down both sides (GutterAds); at every narrower width, phones,
// tablets and laptops, this one compact strip leads the page, and the page has no second block below its content (FooterMiniChase looks
// for [data-title-ads]). Never above the title: the banner there went for good on 21 December.
//
//   • The rails' own sealed picks (/api/rail-sealed, the same shared request), most popular first, or the page's own set first (`about`).
//   • Small "Ad" label, rel sponsored, tagged tcg_phone_top. TCGplayer only, prices in US$. Not a pop-up, never pinned to the screen.
//   • Browser only: the server HTML holds an empty box of its exact height, so nothing moves (CLS 0) and no crawler reads an ad.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { affiliateUrl, outboundRel } from "@/lib/affiliate";
import { CORE_QUIET } from "@/lib/core-quiet";
import type { RailSealed } from "@/lib/rail-sealed";
import { useCountry } from "./CountryProvider";
import { GUTTER_ADS_ON, GUTTER_MIN, loadSealed } from "./GutterAds";
import { phoneTcgHeadline, phoneTcgHide, phoneTcgTiles, type AdAbout } from "./InlineAds";
import { TCG_SEARCH } from "./PhoneDockAds";

/** The off switch: with it false the block below the content draws again. */
export const TITLE_ADS_ON = (true) && ADS_ON; // traffic gate (owner, 19 Dec 2026)
/** Padding 16 + head 20 + gap 6 + tiles 120. */
export const TITLE_ADS_H = 162;

/** The in-page block's tiles (same picks, same order, none under two), linked under this strip's own tag, tcg_phone_top. Pure. */
export function titleTiles(items: RailSealed[], country = "US") {
  const shown = items.filter((s) => s.imageUrl && s.marketUsd > 0);
  return phoneTcgTiles(items, country).map((t, i) => ({ ...t, href: affiliateUrl(shown[i].tcgplayerUrl, "tcg_phone_top", "/phone-top"), retailer: "tcgplayer_phone_top" }));
}

export function TitleAds({ about, className = "mt-5" }: { about?: AdAbout | null; className?: string }) {
  const { country } = useCountry();
  const path = usePathname() || "/";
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
  if (!TITLE_ADS_ON || CORE_QUIET) return null;
  const tiles = items ? titleTiles(items, country) : [];
  if (narrow === false || items === null || (items && tiles.length === 0)) return null;
  const box = `phone-tcg-top ${phoneTcgHide()} ${className}`;
  if (!items) return <div data-title-ads="" className={box} style={{ height: TITLE_ADS_H }} aria-hidden="true" />;
  const pg = `phone-top${path.split("/").slice(0, 2).join("-") || ""}`;
  return (
    <aside data-title-ads="" data-ad-placement="phone-tcg-top" aria-label="Ad: One Piece sealed on TCGplayer" className={`${box} card-surface flex min-w-0 flex-col overflow-hidden p-2`} style={{ height: TITLE_ADS_H }}>
      <div className="flex h-5 shrink-0 items-center gap-1.5">
        <span className="text-[10px] leading-3 text-slate-500">Ad</span>
        <span className="min-w-0 flex-1 truncate text-xs font-bold tracking-tight text-white">
          {phoneTcgHeadline(items, about)} on TCGplayer{country !== "US" ? <span className="font-normal text-slate-400"> · in US$</span> : null}
        </span>
        <a href={affiliateUrl(TCG_SEARCH, "tcg_phone_top", `/${pg}`)} target="_blank" rel={outboundRel()} data-retailer="tcgplayer_phone_top" data-page={pg} data-surface="phone_tcg_top" className="shrink-0 text-xs font-semibold text-white hover:underline">
          Browse →
        </a>
      </div>
      <ul role="list" className="mt-1.5 flex h-[120px] shrink-0 snap-x gap-2 overflow-x-auto overflow-y-hidden">
        {tiles.map((t, i) => (
          <li key={`top-${t.key}`} className="w-[92px] shrink-0 snap-start sm:w-auto sm:min-w-[92px] sm:flex-1">
            <a href={t.href} target="_blank" rel={outboundRel()} data-retailer="tcgplayer_phone_top" data-page={pg} data-card={t.card} data-surface="phone_tcg_top" title={`${t.name} · ${t.price}`} aria-label={`${t.name}, ${t.price}, on TCGplayer (sponsored)`} className="group flex h-[120px] flex-col rounded-md border border-ink-700 p-1 hover:border-slate-500">
              <span className="relative block h-[74px] w-full shrink-0 overflow-hidden rounded bg-ink-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image} alt={t.name} width={84} height={74} loading={i < 3 ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-contain p-0.5" />
              </span>
              <span className="mt-1 block h-[14px] truncate text-[10px] font-semibold leading-[14px] text-slate-200 group-hover:text-white">{t.name}</span>
              <span className="num block h-4 truncate text-xs font-bold leading-4 text-white">{t.price}</span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
