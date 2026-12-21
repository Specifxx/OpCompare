"use client";
import { ADS_ON } from "@/lib/traffic-gate";
// The phone top strip (owner, 2026-12-10: "Mobile phone ads for our websites must be near the top … not near the bottom … should appear
// without having to scroll"). Below md (768px) the phone TCGplayer strip of 2026-12-08 sat under each page's content, so a phone saw it
// only after scrolling past everything. It now sits at the top of every page, directly under the header (app/layout.tsx):
//
//   • ONE compact TCGplayer row: the rails' sealed picks (/api/rail-sealed, the same shared request), most popular first, up to
//     PHONE_TCG_MAX, scrolling sideways; each tile a small photo, name and price. 116px tall, so the page's own heading still starts in
//     the first screen.
//   • Small "Ad" label; rel sponsored (outboundRel); tagged tcg_phone_top, data-retailer tcgplayer_phone_top, surface phone_tcg_top, so
//     its clicks read on their own.
//   • Not a pop-up, never pinned, no prompt, no Amazon. Its height is reserved in the server HTML (an empty box, no content: no SEO
//     change) and hidden from md up by CSS, so nothing moves when it draws (CLS 0). The lower strip (InlineAds PhoneTcgAds) now starts
//     at md, so a phone sees one TCGplayer block, not two.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { affiliateUrl, outboundRel } from "@/lib/affiliate";
import type { RailSealed } from "@/lib/rail-sealed";
import { useCountry } from "./CountryProvider";
import { loadSealed } from "./GutterAds";
import { PHONE_TCG_ON, phoneTcgTiles } from "./InlineAds";
import { TCG_SEARCH } from "./PhoneDockAds";

/** OFF for good (owner, 2026-12-21: "The top banner ad … adds nothing … we probably should just get rid of it completely"; a visitor's
 *  phone showed a search bar and 21 things to tap before any product). Not moved: phones keep the price rows' paid links. */
export const PHONE_TOP_ON: boolean = false && ADS_ON; // traffic gate (owner, 19 Dec 2026)
/** The strip's height: padding 16 + head 20 + gap 6 + row 74. */
export const PHONE_TOP_H = 116;
const PHONE_MAX = 767;

/** The lower strip's tiles (same picks, same order, none under two), linked under this strip's own tag, tcg_phone_top. Pure. */
export function phoneTopTiles(items: RailSealed[], country = "US") {
  const shown = items.filter((s) => s.imageUrl && s.marketUsd > 0);
  return phoneTcgTiles(items, country).map((t, i) => ({ ...t, href: affiliateUrl(shown[i].tcgplayerUrl, "tcg_phone_top", "/phone-top") }));
}

export function PhoneTopAd() {
  const { country } = useCountry();
  const path = usePathname() || "/";
  const [phone, setPhone] = useState<boolean | null>(null);
  const [items, setItems] = useState<RailSealed[] | null | undefined>(undefined);
  useEffect(() => {
    if (document.documentElement.matches(".capacitor-native")) return setPhone(false);
    const mq = window.matchMedia(`(max-width: ${PHONE_MAX}px)`);
    const update = () => setPhone(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!phone) return;
    let live = true;
    loadSealed().then((t) => live && setItems(t));
    return () => {
      live = false;
    };
  }, [phone]);
  // Never on /premium (owner, 2026-12-11: the plan, its price and the price-rise note are "at the very top so people can see it
  // without scrolling"): on a phone this strip pushed the plan card's price and button off the first screen.
  if (!PHONE_TOP_ON || !PHONE_TCG_ON || path.startsWith("/admin") || /^\/premium(\/|$)/.test(path)) return null;
  const tiles = items ? phoneTopTiles(items, country) : [];
  if (phone === false || items === null || (items && tiles.length === 0)) return null;
  const box = "phone-tcg-top mb-4 md:hidden";
  if (!items) return <div className={box} style={{ height: PHONE_TOP_H }} aria-hidden="true" />;
  const pg = `phone-top${path.split("/").slice(0, 2).join("-") || ""}`;
  return (
    <aside data-ad-placement="phone-tcg-top" aria-label="Ad: One Piece sealed on TCGplayer" className={`${box} card-surface flex min-w-0 flex-col overflow-hidden p-2`} style={{ height: PHONE_TOP_H }}>
      <div className="flex h-5 shrink-0 items-center gap-1.5">
        <span className="text-[10px] leading-3 text-slate-500">Ad</span>
        <span className="min-w-0 flex-1 truncate text-xs font-bold tracking-tight text-white">
          Popular sealed on TCGplayer{country !== "US" ? <span className="font-normal text-slate-400"> · ≈ from US$</span> : null}
        </span>
        <a href={affiliateUrl(TCG_SEARCH, "tcg_phone_top", `/${pg}`)} target="_blank" rel={outboundRel()} data-retailer="tcgplayer_phone_top" data-page={pg} data-surface="phone_tcg_top" className="shrink-0 text-xs font-semibold text-white hover:underline">
          Browse →
        </a>
      </div>
      <ul role="list" className="mt-1.5 flex h-[74px] shrink-0 snap-x gap-2 overflow-x-auto overflow-y-hidden">
        {tiles.map((t, i) => (
          <li key={`top-${t.key}`} className="w-[188px] shrink-0 snap-start">
            <a href={t.href} target="_blank" rel={outboundRel()} data-retailer="tcgplayer_phone_top" data-page={pg} data-card={t.card} data-surface="phone_tcg_top" aria-label={`${t.name}, ${t.price}, on TCGplayer (sponsored)`} className="group flex h-full items-center gap-2 rounded-md border border-ink-700 p-1.5 hover:border-slate-500">
              <span className="relative block h-[60px] w-[60px] shrink-0 overflow-hidden rounded bg-ink-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image} alt={t.name} width={60} height={60} loading={i < 2 ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-contain p-0.5" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="line-clamp-2 text-[11px] font-semibold leading-4 text-slate-200 group-hover:text-white">{t.name}</span>
                <span className="num mt-0.5 truncate text-sm font-bold text-white">{t.price}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
