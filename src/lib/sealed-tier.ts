// The takeover pop-up shows SEALED product, cases first (owner, 2026-12-18: "the pop up ads should show boxes and not cards …
// and cases - cases are important"). Cases, then booster boxes and displays, then collections, bundles and gift sets, each in
// the order given (most popular first); packs, decks and the rest only fill up to the kit's minimum of four tiles. Pure.

/** 0 case, 1 booster box / display, 2 collection / bundle / gift set / box set, 3 the rest. */
export function sealedTier(type: string | null | undefined): number {
  const t = (type ?? "").toLowerCase();
  if (/\bcase\b/.test(t)) return 0;
  if (/\bbooster box\b|\bdisplay\b/.test(t)) return 1;
  if (/\bcollection\b|\bbundle\b|\bgift\b|\bbox set\b|\btrove\b|\bpremium\b|\bchest\b/.test(t)) return 2;
  return 3;
}

export const MIN_TILES = 4;

/** Cases, then boxes, then collections (stable within a tier); the rest only when fewer than MIN_TILES of those exist. */
export function casesFirst<T extends { type?: string | null }>(items: readonly T[]): T[] {
  const ranked = items.map((t, i) => ({ t, tier: sealedTier(t.type), i })).sort((a, b) => a.tier - b.tier || a.i - b.i);
  const main = ranked.filter((r) => r.tier < 3);
  return (main.length >= MIN_TILES ? main : ranked).map((r) => r.t);
}
