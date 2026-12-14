// How searchers name a set (2026-12-15, "op18 booster pack"): they type the set CODE ("op18", "op-18"), and our sealed
// pages were titled by TCGplayer's product name alone ("The Dominance of God Booster Pack Price"), so the code was in
// neither the title nor the H1. These helpers put the code in front of a product name that lacks it and give the
// hyphenated spelling the box itself prints ("OP-18") for the description and the answer line. Pure: no data reads.
import type { OfferRow } from "./data";

const CODE_RE = /^([A-Z]{2,4})-?(\d{1,3})$/;

/** A set code a searcher would type ("OP18", "EB05", "PRB02", "ST37"), or null for codes that are not (promos, "OP18 RE"). */
export function searchCode(code: string | null | undefined): { plain: string; hyphen: string } | null {
  const m = code ? CODE_RE.exec(code.trim()) : null;
  return m ? { plain: `${m[1]}${m[2]}`, hyphen: `${m[1]}-${m[2]}` } : null;
}

const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** The product name with its set code in front, unless the name already carries it (in any spelling). */
export function sealedHeading(name: string, code: string | null | undefined): string {
  const c = searchCode(code);
  if (!c) return name;
  return squash(name).includes(squash(c.plain)) ? name : `${c.plain} ${name}`;
}

/** The sealed page's <title>: the coded name and the buying question, kept to 60 characters. */
export function sealedTitle(name: string, code: string | null | undefined): string {
  const base = sealedHeading(name, code);
  for (const t of [`${base} Price & Where to Buy`, `${base} Price`]) if (t.length <= 60) return t;
  return `${base.slice(0, 54).trimEnd()} Price`;
}

/** A real store's row: not eBay, TCGplayer, Amazon or Fetch (marketplaces and partners are never "the cheapest store"). */
export const isRealStore = (source: string) => !/^(ebay|tcgplayer|amazon|fetch)/.test(source);

/** The cheapest in-stock STORE row in a market (never eBay, TCGplayer or Amazon, never a stale row), or null. */
export function cheapestStoreOffer(offers: OfferRow[], market: string): OfferRow | null {
  let best: OfferRow | null = null;
  for (const o of offers) {
    if (o.market !== market || !o.inStock || o.stale || !isRealStore(o.source)) continue;
    if (!best || o.priceCents < best.priceCents) best = o;
  }
  return best;
}
