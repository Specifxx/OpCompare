// What the free price file may hand on (/prices.json, lib/price-api.ts): each product's cheapest in-stock price per market
// at an independent store ("store:" sources only: never eBay, TCGplayer or Amazon, whose prices are not ours to hand on). The pages'
// own `low` cannot be used there: it takes the cheapest row of any source. Pure; the snapshot writer runs it over the offers it publishes (shop-lows.json.gz). DECISIONS.md, 2026-12-28 and 2026-12-29.
import { MARKETS, type Country } from "./country";

/** market to product id to cents */
export type ShopLowsFile = Record<Country, Record<string, number>>;

export interface ShopLowRow {
  productId: number;
  source: string;
  market: string;
  priceCents: number;
  inStock: boolean;
  updatedAt: Date;
}

export function shopLowsOf(rows: Iterable<ShopLowRow>, freshSinceMs: number): ShopLowsFile {
  const out = Object.fromEntries(MARKETS.map((m) => [m, {}])) as ShopLowsFile;
  for (const r of rows) {
    const market = out[r.market as Country];
    if (!market || !r.source.startsWith("store:") || !r.inStock || !(r.priceCents > 0) || r.updatedAt.getTime() <= freshSinceMs) continue;
    const cur = market[r.productId];
    if (cur == null || r.priceCents < cur) market[r.productId] = r.priceCents;
  }
  return out;
}
