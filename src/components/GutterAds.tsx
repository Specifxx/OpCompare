"use client";
import { CaseTag } from "./CaseTag";
import { ADS_ON } from "@/lib/traffic-gate";
// The side rails (owner, 2026-12-06: "two TCGplayer cards on the left and two on the right of the page, in the empty side space,
// blending into the background, the Ad label in extremely small fine print"). eBay on the left and TCGplayer on the right of a wide
// window (owner, 2026-12-30: "get more eBay ads more attention"): SEALED products, most popular first at the top of both sides (owner, 2026-12-08: "all be sealed products instead of cards"),
// from /api/rail-sealed (lib/rail-sealed.ts; one CDN-held request a page view); eBay's prices from ebay-turn.ts.
// On a home page they start under the hero and its two shop ads (lib/use-rail-top.ts). They stand still, never following the scroll.
//
//   • Only where it fits: from GUTTER_MIN px wide, sized to the empty space either side of the page (globals.css `.gutter-ads`), never
//     over the page, the menu, the header or the footer. Absolutely placed in the layout's content wrapper, so nothing moves when it
//     mounts (CLS 0).
//   • Browser only: nothing in the server HTML (no SEO change). No card, no border, no background, no pop-up: the tiles take the page's
//     own text colour, and the "Ad" label is tiny print.
//   • Outbound links through outboundRel, tagged gutter_<market> and tcgplayer_gutter, surface gutter_ads. Never Amazon. Plus and Premium see it too.
//   • Static: nothing animates, opens or covers anything.
import { useEffect, useState } from "react";
import { affiliateUrl, outboundRel } from "@/lib/affiliate";
import { adPriceUsd, AD_USD_NOTE } from "@/lib/fx";
import { usePathname } from "next/navigation";
import { useRailTop } from "@/lib/use-rail-top";
import { useCountry } from "./CountryProvider";
import type { HomePick } from "@/lib/home-ads";
import { loadHomePicks } from "@/lib/home-picks-client";
import type { RailSealed } from "@/lib/rail-sealed";
import { dealPairs, ebayTurn, type TurnTile } from "./ebay-turn";
import type { Tile } from "./PhoneDockAds";

/** The narrowest window the rails are mounted at: two rails of about 92px beside the 1352px content, with 22px clear gaps (1880 while
 *  the page had a side menu). Under it the strip below the title (TitleAds.tsx) shows instead. */
export const GUTTER_MIN = 1640;
/** Tiles per side. */
export const PER_SIDE = 5;

/**
 * Most popular first at the top of BOTH rails (owner, 2026-12-08): the tiles come ranked and are dealt alternately, the best top
 * left, the second top right, the third second left, and so on, up to PER_SIDE each. Pure, for the tests.
 */
export function splitSides<T>(tiles: T[]): { left: T[]; right: T[] } {
  const left: T[] = [];
  const right: T[] = [];
  tiles.forEach((t, i) => {
    const side = i % 2 === 0 ? left : right;
    if (side.length < PER_SIDE) side.push(t);
  });
  return { left, right };
}

/** The rails' tiles from /api/rail-sealed (already most popular first): TCGplayer's market price, tagged tcgplayer_gutter. Pure. */
export function sealedRailTiles(items: RailSealed[], country = "US"): Tile[] {
  return items
    .filter((s) => s.imageUrl && s.marketUsd > 0)
    .map((s) => ({ key: s.id, href: affiliateUrl(s.tcgplayerUrl, "tcgplayer_gutter", "/gutter-ads"), image: s.imageUrl, name: s.name, price: adPriceUsd(s.marketUsd), retailer: "tcgplayer_gutter", card: s.slug }));
}

const inflight = new Map<number, Promise<RailSealed[] | null>>();
/** One CDN-held request a page view, shared by the rails and the in-page strip (InlineAds.tsx). `set`: that set's products first. */
export function loadSealed(set = 0): Promise<RailSealed[] | null> {
  let hit = inflight.get(set);
  if (!hit) {
    hit = fetch(set ? `/api/rail-sealed?set=${set}` : "/api/rail-sealed")
      .then((r) => (r.ok ? (r.json() as Promise<RailSealed[]>) : null))
      .catch(() => null);
    inflight.set(set, hit);
  }
  return hit;
}

/** ON again since 2026-12-30 (owner: the listings "should be higher up or on the sides", homes too), after being off from 21 December
 *  (6-20 Dec they earned A$128 tagged). Off again only by the owner's word. */
export const GUTTER_ADS_ON = (false) && ADS_ON; // off (owner, 1 Jan 2027: 4 clicks of ~720 on five sites); traffic gate (owner, 19 Dec 2026)

export function GutterAds() {
  if (!GUTTER_ADS_ON) return null;
  return <GutterAdsOn />;
}

function GutterAdsOn() {
  const { country } = useCountry();
  const [wide, setWide] = useState(false);
  const [items, setItems] = useState<{ of: string; sealed: RailSealed[]; held: HomePick[] } | null>(null);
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
    Promise.all([loadSealed(), loadHomePicks(country)]).then(([t, h]) => live && t && setItems({ of: country, sealed: t, held: h.ebay }));
    return () => {
      live = false;
    };
  }, [wide, country]);
  const top = useRailTop(wide, usePathname());
  if (!wide || !items || items.of !== country || top === null) return null;
  // The products are dealt between the two, so none shows twice: eBay takes the left rail, TCGplayer the right.
  const sellable = items.sealed.filter((s) => s.imageUrl && s.marketUsd > 0).slice(0, PER_SIDE * 2);
  const { left, right } = splitSides(dealPairs(sellable, items.held));
  if (left.length < 1 || right.length < 1) return null;
  return (
    <>
      <Rail side="left" shop="eBay" tiles={left.map((s) => ebayTurn(s, items.held, country, "gutter"))} top={top} />
      <Rail side="right" shop="TCGplayer" tiles={sealedRailTiles(right, country)} note={country !== "US" ? AD_USD_NOTE : undefined} top={top} />
    </>
  );
}

function Rail({ side, shop, tiles, note, top }: { side: "left" | "right"; shop: "eBay" | "TCGplayer"; tiles: (Tile | TurnTile)[]; note?: string; top: number }) {
  return (
    <div className={`gutter-ads gutter-ads-${side}`} data-ad-placement="gutter-ads" style={top ? { top } : undefined}>
      <p className="gutter-ad-label" title={note}>Ad · {shop}</p>
      <ul role="list" className="gutter-list">
        {tiles.map((t) => (
          <li key={`${t.retailer}-${t.key}`}>
            <a href={t.href} target="_blank" rel={outboundRel()} data-retailer={t.retailer} data-card={t.card} data-surface="gutter_ads" aria-label={`${t.name}${t.price ? `, ${t.price}` : ""}, on ${shop} (sponsored)`} className="group block">
              <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.image} alt={t.name} width={160} height={213} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain opacity-90 transition-opacity group-hover:opacity-100" />
                <CaseTag name={t.name} />
              </span>
              <span className="mt-1 line-clamp-1 block text-[11px] leading-4 opacity-70">{t.name}</span>
              {t.price && <span className="block text-xs font-semibold tabular-nums opacity-80">{t.price}</span>}
              {shop === "eBay" && <span className="mt-1 block rounded bg-[#0064d2] py-0.5 text-center text-[10px] font-bold leading-4 text-[#ffffff]">View on eBay</span>}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
