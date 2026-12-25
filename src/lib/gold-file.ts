// The Gold and Diamond tools' prepared files (lib/gold-tools.ts), on the `snapshot` branch beside the prices they come from:
//   gold-<MARKET>.json.gz     one market's rows, read by a member's browser through /api/gold/<market>
//   gold-preview.json.gz      every tool's first rows in every market: all a tool page needs (/premium/<tool>)
//   gold-history.json.gz      each product's cheapest store price and store count day by day (this job's own memory)
// Written by scripts/gold.ts in the import and eBay workflows, from the OFFERS OF INDEPENDENT STORES ONLY. TCGplayer and eBay are left
// out: their terms do not allow a paid tool built on their data, which is also why lib/history.ts's series (made from both) is not
// used here (tests/gold.test.ts). Prices stay in the market's own currency. The pure half has no file or network access.
import { MARKETS, currencyOf, type Country } from "./country";
import { goldFile, goldRows, isGoldFile, type GoldFile, type GoldKind, type GoldMeta, type ToolId, type ToolView } from "./gold-tools";
import type { Point } from "./insights";
import { snapshotFile } from "./price-snapshot";

export const GOLD_HISTORY = "gold-history.json.gz";
export const GOLD_PREVIEW = "gold-preview.json.gz";
export const goldFileName = (market: string) => `gold-${market}.json.gz`;
/** The tools look back 60 days; the rest is kept for the lowest and highest price on record. */
const KEEP_DAYS = 400;
const FRESH_MS = 72 * 3_600_000;
const MIN: Record<GoldKind, number> = { single: 200, sealed: 500 };

export interface StoreHistory {
  v: 1;
  since: number;
  through: number;
  /** market, then product id: one point per change, oldest first. */
  series: Record<string, Record<string, Point[]>>;
}
/** One row of the snapshot's `o/<range>.json.gz`. */
export interface GoldOffer {
  source: string;
  market: string;
  priceCents: number;
  inStock: boolean;
  condition?: string | null;
  updatedAt: string;
}
export interface GoldProduct {
  id: number;
  kind: GoldKind;
  name: string;
  href: string;
  image: string | null;
  set: string | null;
  offers: readonly GoldOffer[];
}
/** What a tool page draws: each tool's first rows per market. */
export interface GoldPreview {
  v: 1;
  markets: Partial<Record<Country, { through: string; tools: Partial<Record<ToolId, ToolView>> }>>;
}

export const isStoreHistory = (j: unknown): j is StoreHistory => {
  const h = j as StoreHistory | null;
  return !!h && h.v === 1 && !!h.series && typeof h.since === "number" && typeof h.through === "number";
};

/** One market's price per store for a product: in stock, read in the last 72 hours, near mint, an independent store's own page. */
export function storePrices(offers: readonly GoldOffer[], market: string, now = Date.now()): Map<string, number> {
  const by = new Map<string, number>();
  for (const o of offers) {
    if (o.market !== market || !o.inStock || !o.source.startsWith("store:") || !Number.isInteger(o.priceCents) || o.priceCents <= 0) continue;
    // A played copy's price would read as a gap or a new low.
    if ((o.condition && o.condition !== "NM") || !(now - Date.parse(o.updatedAt) < FRESH_MS)) continue;
    by.set(o.source, Math.min(by.get(o.source) ?? Infinity, o.priceCents));
  }
  return by;
}

/** Today folded into the history: a point only where something changed; a product no store has is written as sold out. */
export function foldDay(h: StoreHistory | null, day: number, products: readonly GoldProduct[], now = Date.now()): StoreHistory {
  const next: StoreHistory = h ?? { v: 1, since: day, through: day, series: {} };
  if (day < next.through) return next;
  next.through = day;
  for (const m of MARKETS) {
    const all = (next.series[m] ??= {});
    const seen = new Set<string>();
    const put = (id: string, cents: number | null, stores: number) => {
      const pts = (all[id] ??= []);
      if (pts.length && pts[pts.length - 1][0] === day) pts.pop();
      const last = pts[pts.length - 1];
      if (!last || last[1] !== cents || last[2] !== stores) pts.push([day, cents, stores]);
    };
    for (const p of products) {
      const by = storePrices(p.offers, m, now);
      if (!by.size) continue;
      seen.add(String(p.id));
      put(String(p.id), Math.min(...by.values()), by.size);
    }
    for (const [id, pts] of Object.entries(all)) {
      if (!seen.has(id)) put(id, null, 0);
      // Older points go, except the one that still says what the price was on the first day kept.
      while (pts.length > 1 && pts[1][0] <= day - KEEP_DAYS) pts.shift();
      if (pts.length === 1 && pts[0][1] == null && pts[0][0] < day - KEEP_DAYS) delete all[id];
    }
    if (!Object.keys(all).length) delete next.series[m];
  }
  next.since = Math.max(next.since, day - KEEP_DAYS);
  return next;
}

/** Every market's file from today's products. A market with almost nothing gets none. */
export function buildGold(h: StoreHistory, products: readonly GoldProduct[], storeName: (source: string) => string, now = Date.now()): GoldFile[] {
  const meta = new Map<string, GoldMeta>(products.map((p) => [String(p.id), { name: p.name, href: p.href, img: p.image, set: p.set, kind: p.kind }]));
  return MARKETS.flatMap((m) => {
    const today = new Map<string, Map<string, number>>();
    for (const p of products) {
      const by = storePrices(p.offers, m, now);
      if (by.size) today.set(String(p.id), new Map([...by].map(([k, c]) => [storeName(k), c])));
    }
    const rows = goldRows(h, m, (id) => meta.get(id) ?? null, today, MIN);
    if (rows.length < 5) return [];
    return [goldFile(m, currencyOf(m), new Date(h.through * 86_400_000).toISOString().slice(0, 10), h.through - h.since + 1, rows, today)];
  });
}

/** One market's file, or null when there is none. */
export async function readGold(market: string): Promise<GoldFile | null> {
  if (!(MARKETS as string[]).includes(market)) return null;
  const f = await snapshotFile<unknown>(goldFileName(market));
  return isGoldFile(f) ? f : null;
}
export async function readGoldPreview(): Promise<GoldPreview | null> {
  const f = await snapshotFile<GoldPreview>(GOLD_PREVIEW);
  return f?.v === 1 && f.markets ? f : null;
}
