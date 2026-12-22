// The shops a visitor cannot order from (2026-12-22): their own pages say "no online orders" or "in-store pickup only", while their feeds
// still say in stock. DexCompare's and MTG Compare's price runs open a page of every shop they read and publish the ones that say so
// (data/public/closed-shops.json: shop key -> when its pages last said it). This import reads those lists instead of asking the shops
// again, as TCG Prices does. By host, because a shop's key differs between sites. An entry over 72 hours old is forgotten, and a list
// that cannot be read closes nobody. Script-side only: never import from src/app.
import { hostOf } from "./denylist";

const RAW = "https://raw.githubusercontent.com/Specifxx";
const SISTERS = [`${RAW}/CompareEmpire/main/apps/dexcompare-sealed`, `${RAW}/mtgcompare/main`];
const MAX_AGE_MS = 72 * 3_600_000;

async function readJson(url: string): Promise<unknown> {
  const r = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  return r.ok ? r.json() : null;
}

/** The hosts of the shops that take no online order or post nothing, from both sisters' lists. */
export async function loadClosedShops(now = new Date(), read: (url: string) => Promise<unknown> = readJson): Promise<Set<string>> {
  const out = new Set<string>();
  for (const root of SISTERS) {
    try {
      const closed = (await read(`${root}/data/public/closed-shops.json`)) as Record<string, string> | null;
      if (!closed) continue;
      const stores = (await read(`${root}/src/data/stores.json`)) as { key: string; base: string }[] | null;
      const base = new Map((stores ?? []).map((s) => [s.key, s.base]));
      for (const [key, at] of Object.entries(closed)) {
        const host = hostOf(base.get(key) ?? "");
        if (host && now.getTime() - Date.parse(at) <= MAX_AGE_MS) out.add(host);
      }
    } catch {
      /* that sister's list cannot be read: its shops are believed today */
    }
  }
  return out;
}

/** The keys of our stores on that list. */
export function closedKeys<T extends { key: string; base: string }>(stores: readonly T[], closed: ReadonlySet<string>): string[] {
  return stores.filter((s) => closed.has(hostOf(s.base))).map((s) => s.key);
}
