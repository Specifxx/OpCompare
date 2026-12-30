// The files behind the members' price charts (lib/store-series.ts), written by scripts/gold.ts and read by lib/data.ts. Server side only.
import type { Country } from "./country";
import type { StoreHistory } from "./gold-file";
import { rangeOf } from "./price-snapshot";
import type { StoreChange, StoreSeries } from "./store-series";

export interface StoreSeriesFile {
  v: 1;
  through: number;
  p: Record<string, StoreSeries["markets"]>;
}

export const storeSeriesFile = (productId: number) => `h/${rangeOf(productId)}.json.gz`;

/** The whole store history as files by product-id range; a change in the number of stores alone is no point here. */
export function storeSeriesFiles(h: StoreHistory): Map<string, StoreSeriesFile> {
  const out = new Map<string, StoreSeriesFile>();
  for (const [m, all] of Object.entries(h.series)) {
    for (const [id, pts] of Object.entries(all)) {
      const line = pts.filter((p, i) => i === 0 || p[1] !== pts[i - 1][1]).map((p): StoreChange => [p[0], p[1]]);
      if (!line.some((p) => p[1] != null)) continue;
      const rel = storeSeriesFile(Number(id));
      const f = out.get(rel) ?? out.set(rel, { v: 1, through: h.through, p: {} }).get(rel)!;
      (f.p[id] ??= {})[m as Country] = line;
    }
  }
  return out;
}

/** The store history before `h` began, joined in front of it (data/gold/backfill.json.gz, read once from the old snapshots of this repository). */
export function withEarlier(h: StoreHistory, earlier: StoreHistory): StoreHistory {
  if (h.since <= earlier.since) return h;
  const series: StoreHistory["series"] = { ...h.series };
  for (const [m, all] of Object.entries(earlier.series)) {
    const own = { ...(series[m] ?? {}) };
    for (const [id, pts] of Object.entries(all)) {
      const first = own[id]?.[0]?.[0] ?? h.through + 1;
      const before = pts.filter((p) => p[0] < first);
      if (before.length) own[id] = [...before, ...(own[id] ?? [])];
    }
    series[m] = own;
  }
  return { ...h, since: earlier.since, series };
}
