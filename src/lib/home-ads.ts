// The products in the home page's two ad places (components/HomeAds.tsx) and in "Suggested for you" (components/SuggestedForYou.tsx);
// owner, 2026-12-28. Pure, for the tests. Sealed product only. TCGplayer's half is its own US market price, always US$. eBay's half is
// ONLY listings the daily pass already stored for the visitor's own market and that are still fresh (lib/listing-panel.ts), with the
// price that seller asks: no eBay call, and a product with no stored listing is left out rather than guessed at.
// Cases first, a box between each (owner, 2026-12-31: "Cases first … Big ticket items"; lib/case-first.ts).
import { casesFirst, isCaseName, leadCase } from "./case-first";
import type { SealedLite } from "./data";
import { PICKS_MAX_AGE_HOURS } from "./listing-panel";
import { railSealedS0, type RailSealed } from "./rail-sealed";
import { sealedTier } from "./sealed-tier";

/** A sealed product's first stored eBay listing in each market. */
export interface SealedEbayTop {
  url: string;
  priceCents: number;
  currency: string;
  /** When the eBay pass captured it (ms). */
  u?: number;
}
export type SealedEbayTops = Record<string, Partial<Record<string, SealedEbayTop>>>;

export interface HomePick {
  /** The sealed page's slug. */
  key: string;
  name: string;
  imageUrl: string;
  url: string;
  priceCents: number;
  currency: string;
  isCase: boolean;
  /** The set's code as card addresses write it ("op18"), for "Suggested for you". */
  set: string | null;
}
export interface HomePicks {
  tcg: HomePick[];
  ebay: HomePick[];
}

export const BROWSE_MAX = 6; // the kit reads it (HomeAdsKit.tsx)
export const PICKS_MAX = 20;

/** "OP14-EB04" -> "op14", "ST-28" -> "st28": what stands in a card's or set's address. */
export const setKey = (code: string | null | undefined): string | null => code?.toLowerCase().replace(/^st-/, "st").split(/[^a-z0-9]/)[0] || null;

/** What /api/home-picks answers for one market. */
export function homePicks(items: readonly SealedLite[], tops: SealedEbayTops, market: string, codeOf: (setId: number) => string | null | undefined, now: number = Date.now()): HomePicks {
  const since = now - PICKS_MAX_AGE_HOURS * 3_600_000;
  const live = (id: number): SealedEbayTop | null => {
    const l = tops[String(id)]?.[market];
    return l && l.priceCents > 0 && (l.u == null || l.u >= since) ? l : null;
  };
  const pick = (s: RailSealed, url: string, priceCents: number, currency: string): HomePick => ({
    key: s.slug, name: s.name, imageUrl: s.imageUrl.replace("_in_1000x1000", "_400w"), url, priceCents, currency, isCase: sealedTier(`${s.type ?? ""} ${s.name}`) === 0, set: s.set != null ? setKey(codeOf(s.set)) : null,
  });
  return {
    tcg: railSealedS0(items, PICKS_MAX).map((s) => pick(s, s.tcgplayerUrl, s.marketUsd, "USD")),
    ebay: railSealedS0(items.filter((s) => live(s.id)), PICKS_MAX).map((s) => {
      const l = live(s.id)!;
      return pick(s, l.url, l.priceCents, l.currency);
    }),
  };
}

const nameOf = (p: HomePick) => p.name;
const centsOf = (p: HomePick) => p.priceCents;

/** `hero`: one product per shop, never the same one twice. `browse`: a row per shop that opens with other products than the hero's. */
export function homeAdTiles(picks: HomePicks): { hero: { tcg: HomePick | null; ebay: HomePick | null }; browse: HomePicks } {
  const tcg = casesFirst(picks.tcg, nameOf, centsOf);
  const ebay = casesFirst(picks.ebay, nameOf, centsOf);
  // One shop shows a case, the other a box: eBay's case where we hold a listing of one, else TCGplayer's.
  const box = (rows: HomePick[], not?: HomePick | null) => rows.find((p) => !isCaseName(p.name) && p.key !== not?.key) ?? rows.find((p) => p.key !== not?.key) ?? rows[0] ?? null;
  const ebayCase = leadCase(ebay, nameOf, centsOf);
  const heroTcg = ebayCase ? box(tcg, ebayCase) : (leadCase(tcg, nameOf, centsOf) ?? tcg[0] ?? null);
  const heroEbay = ebayCase ?? box(ebay, heroTcg);
  const row = (rows: HomePick[], used: HomePick | null) => {
    const rest = rows.filter((p) => p.key !== used?.key);
    const out = (rest.length >= 3 ? rest : rows).slice(0, BROWSE_MAX);
    return out.length >= 3 ? out : [];
  };
  return { hero: { tcg: heroTcg, ebay: heroEbay }, browse: { tcg: row(tcg, heroTcg), ebay: row(ebay, heroEbay) } };
}
