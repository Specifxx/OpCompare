// THE FULL PRICE HISTORY A MEMBER SEES (owner, 2026-12-30): each product's cheapest price at an independent store, day by day, in every
// market's own currency. Cut from the Gold tools' store history (lib/gold-file.ts) into one small file per product-id range,
// `h/<range>.json.gz` on the snapshot branch, by scripts/gold.ts (lib/store-series-file.ts; this half is safe in the browser). Shops' own prices only: lib/history.ts's series also holds
// TCGplayer's and eBay's, whose terms do not let them be sold, so it draws only the free 7 days (lib/history-access.ts).
import type { Country } from "./country";

/** One point per change: [day number since 1970, cents or null for sold out]. */
export type StoreChange = [day: number, cents: number | null];
export interface StoreSeries {
  /** The last day recorded. */
  through: number;
  markets: Partial<Record<Country, StoreChange[]>>;
}
/** A change-point series as one dated point a day, the last `days` of them. */
export function dailyPoints(pts: readonly StoreChange[] | undefined, through: number, days = Infinity): { x: string; y: number | null }[] {
  if (!pts?.length) return [];
  const out: { x: string; y: number | null }[] = [];
  let i = 0;
  for (let d = Math.max(pts[0][0], Number.isFinite(days) ? through - days : -Infinity); d <= through; d++) {
    while (i + 1 < pts.length && pts[i + 1][0] <= d) i++;
    out.push({ x: new Date(d * 86_400_000).toISOString().slice(0, 10), y: pts[i][1] });
  }
  return out;
}
