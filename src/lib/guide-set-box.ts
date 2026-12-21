// "OPEN THE SET" on OP's guides and posts (owner, 2026-12-18: "we need boxes and cases everywhere"; boxes and cases plan W6). OP's
// posts already end with one shop strip (components/BlogShopStrip.tsx); a post about one set now leads that strip with the set's
// CASE, then its BOOSTER BOX (lib/sealed-rank.ts order), each only with a live price (a store in stock in the reader's market, or
// TCGplayer's market price) and never a pre-order without a store. No second block and no new ad: the strip, its eBay search buttons
// and its labels are unchanged. A post that names no set, or several equally, gets nothing new. Pure.
import type { Country } from "./country";
import type { CardLite, SealedLite } from "./data";
import { orderSealed } from "./sealed-rank";

/** The set a post is about: the set most of its hero cards and named sealed products belong to; null on a tie or none. Pure. */
export function postSetId(heroCards: readonly Pick<CardLite, "setId">[], sealed: readonly Pick<SealedLite, "setId">[]): number | null {
  const n = new Map<number, number>();
  for (const x of [...heroCards, ...sealed]) if (x.setId != null) n.set(x.setId, (n.get(x.setId) ?? 0) + 1);
  const top = [...n.entries()].sort((a, b) => b[1] - a[1]);
  if (!top.length || (top[1] && top[1][1] === top[0][1])) return null;
  return top[0][0];
}

const live = (s: SealedLite, country: Country) => s.low[country] != null || (!s.presale && (s.marketUsd ?? 0) > 0);

/** The set's case, then its booster box (at most one of each), with a live price. Pure. */
export function guideSetPair(setId: number | null, sealed: readonly SealedLite[], country: Country): SealedLite[] {
  if (setId == null) return [];
  const mine = sealed.filter((s) => s.setId === setId);
  const pop = (s: SealedLite) => (s.stores[country] ?? 0) * 1000 + Math.round((s.marketUsd ?? 0) / 100);
  const ranked = orderSealed(mine, (s) => ({ set: String(setId), type: `${s.kind} ${s.name}`, pop: pop(s), live: live(s, country) }), { limit: 6, tiers: [0, 1] });
  const kase = ranked.find((s) => /\bcase\b/i.test(`${s.kind} ${s.name}`));
  const box = ranked.find((s) => s !== kase && /\bbooster box\b/i.test(`${s.kind} ${s.name}`));
  return [kase, box].filter((s): s is SealedLite => !!s);
}
