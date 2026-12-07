"use client";
// The side rails (owner, 2026-12-06: "two TCGplayer cards on the left and two on the right of the page, in the empty side space,
// blending into the background, the Ad label in extremely small fine print"). Two of the import's own TCGplayer tiles on the left and
// two on the right of a wide window: the same /api/chase answer the banners and the dock read (one CDN-held request a page view, shared).
// The left rail sits in the gap between the menu (SideNav) and the page, never over the menu.
//
//   • Only where it fits: from GUTTER_MIN px wide, sized to the empty space either side of the page (globals.css `.gutter-ads`), never
//     over the page, the menu, the header or the footer. Absolutely placed in the layout's content wrapper, so nothing moves when it
//     mounts (CLS 0).
//   • Browser only: nothing in the server HTML (no SEO change). No card, no border, no background, no pop-up: the tiles take the page's
//     own text colour, and the "Ad" label is tiny print.
//   • Outbound links through outboundRel, tagged tcgplayer_gutter, surface gutter_ads. TCGplayer only, never Amazon. Plus and Premium see it too.
//   • Static: nothing animates, opens or covers anything.
import { useEffect, useState } from "react";
import { outboundRel } from "@/lib/affiliate";
import type { ChaseTile } from "@/lib/listing-panel";
import { useCountry } from "./CountryProvider";
import { load } from "./InlineAds";
import { railTiles, type Tile } from "./PhoneDockAds";

/** The narrowest window the rails are mounted at: the menu, two rails of about 110px and the 1400px page with its 14px clear gaps. */
export const GUTTER_MIN = 1880;
const BANNER = 4;
const MAX = 10;
/** Tiles per side. */
export const PER_SIDE = 5;

/** The tiles after the banner's four, so a page never shows the same card twice side by side; all of them when too few are left. Pure. */
export function pastBanner<T>(tiles: T[]): T[] {
  const rest = tiles.slice(BANNER);
  return (rest.length >= MAX / 2 ? rest : tiles).slice(0, MAX);
}

/** Left then right, sharing the tiles evenly (the left takes the extra one) up to PER_SIDE each, so a short pool never leaves one side empty. Pure, for the tests. */
export function splitSides<T>(tiles: T[]): { left: T[]; right: T[] } {
  const left = Math.min(PER_SIDE, Math.ceil(tiles.length / 2));
  return { left: tiles.slice(0, left), right: tiles.slice(left, left + PER_SIDE) };
}

/** ON since 2026-12-06 (owner Bill: the two-and-two side rails on the empty wide-screen sides). Off again only by the owner's word. */
export const GUTTER_ADS_ON = true;

export function GutterAds() {
  if (!GUTTER_ADS_ON) return null;
  return <GutterAdsOn />;
}

function GutterAdsOn() {
  const { country } = useCountry();
  const [wide, setWide] = useState(false);
  const [chase, setChase] = useState<ChaseTile[] | null>(null);
  useEffect(() => {
    if (document.documentElement.matches(".capacitor-native")) return;
    const mq = window.matchMedia(`(min-width: ${GUTTER_MIN}px)`);
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!wide) return;
    let live = true;
    load().then((t) => live && setChase(t));
    return () => {
      live = false;
    };
  }, [wide]);
  if (!wide || !chase) return null;
  const tcg = pastBanner(railTiles(chase, country, "gutter").tcg.filter((t) => t.image));
  const { left, right } = splitSides(tcg);
  if (left.length < 1 || right.length < 1) return null;
  return (
    <>
      <Rail side="left" tiles={left} />
      <Rail side="right" tiles={right} />
    </>
  );
}

function Rail({ side, tiles }: { side: "left" | "right"; tiles: Tile[] }) {
  return (
    <div className={`gutter-ads gutter-ads-${side}`} data-ad-placement="gutter-ads" >
      <p className="gutter-ad-label">Ad</p>
      <ul role="list" className="gutter-list">
        {tiles.map((t) => (
          <li key={`${t.retailer}-${t.key}`}>
            <a href={t.href} target="_blank" rel={outboundRel()} data-retailer={t.retailer} data-card={t.card} data-surface="gutter_ads" aria-label={`${t.name}, ${t.price}, on TCGplayer (sponsored)`} className="group block">
              <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image} alt={t.name} width={160} height={213} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain opacity-90 transition-opacity group-hover:opacity-100" />
              </span>
              <span className="mt-1 line-clamp-1 block text-[11px] leading-4 opacity-70">{t.name}</span>
              <span className="block text-xs font-semibold tabular-nums opacity-80">{t.price}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
