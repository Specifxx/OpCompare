// "Buy the case" (owner, 2026-12-31: "More booster boxes and cases need buy click links pls … Cases first as well"; "a big push for big
// ticket items worth $600+ like cases"): what the band above a booster box's price rows needs (components/CaseBuy.tsx), on its page and in
// its quick view. The SAME set's sealed case only, matched by set and kind, never by a guess at a name. TCGplayer's half is its own US$
// market price; eBay's is a listing the daily pass already stored and that is still fresh (no eBay call), else a tagged search. A count of
// boxes is said only when the case's own title states one (lib/sealed-rank.ts). Pure, client-safe types.
import type { SealedLite } from "./data";
import type { SealedEbayTop, SealedEbayTops } from "./home-ads";
import { PICKS_MAX_AGE_HOURS } from "./listing-panel";
import { caseMaths } from "./sealed-rank";

export interface CaseBuyData {
  id: number;
  slug: string;
  name: string;
  tcg: { url: string; cents: number } | null;
  /** US cents, TCGplayer's price over the count in the case's own title. */
  perBox: number | null;
  /** The case's stored eBay listing per market, in that market's currency. */
  ebay: Partial<Record<string, SealedEbayTop>>;
}

export function caseBuyFor(p: Pick<SealedLite, "id" | "name" | "kind" | "setId">, items: readonly SealedLite[], tops: SealedEbayTops, now: number = Date.now()): CaseBuyData | null {
  if (p.kind !== "Booster Box" || p.setId == null) return null;
  const cases = items.filter((x) => x.kind === "Booster Case" && x.setId === p.setId && x.id !== p.id);
  // Two printings of one set (Romance Dawn's blue and white waves) have a case each: only the one whose name continues the box's.
  const own = cases.length > 1 ? cases.filter((x) => words(x.name) === words(p.name)) : cases;
  if (own.length !== 1) return null;
  const c = own[0]!;
  const since = now - PICKS_MAX_AGE_HOURS * 3_600_000;
  const ebay = Object.fromEntries(Object.entries(tops[String(c.id)] ?? {}).filter(([, l]) => l && l.priceCents > 0 && (l.u == null || l.u >= since)));
  const cents = c.marketUsd && c.marketUsd > 0 && c.tcgplayerUrl ? c.marketUsd : null;
  return { id: c.id, slug: c.slug, name: c.name, tcg: cents ? { url: c.tcgplayerUrl, cents } : null, perBox: cents ? caseMaths({ priceCents: null }, { priceCents: cents, title: c.name })?.perBoxCents ?? null : null, ebay };
}

const words = (n: string) => n.toLowerCase().replace(/\bcase\b/g, "").replace(/[^a-z0-9]+/g, " ").trim();
