// The shops a visitor cannot order from (2026-12-22): their own pages say "no online orders" or "in-store pickup only", while their feeds
// still say in stock. Three lists, each made from the shops' own words; this import reads them instead of asking the shops again:
//   - RiftCompare's: once a day, the home page and shipping policy of every shop on every card and wargame site (its scripts/closed-shops.ts,
//     the `closed-shops` branch): host -> when, the sentence, and what the shop posts all the same (Game Grid Lehi: single cards only). The
//     one list that covers every shop we have.
//   - DexCompare's and MTG Compare's: their price runs open a product page of every shop they read (data/public/closed-shops.json: shop key
//     -> when its pages last said it).
// By host, because a shop's key differs between sites. An entry over 72 hours old is forgotten, and a list that cannot be read closes
// nobody. Script-side only: never import from src/app.
import { hostOf } from "./denylist";

const RAW = "https://raw.githubusercontent.com/Specifxx";
const EVERY_SHOP = `${RAW}/TCGEmpire/closed-shops/closed-shops.json`;
const SISTERS = [`${RAW}/CompareEmpire/main/apps/dexcompare-sealed`, `${RAW}/mtgcompare/main`];
const MAX_AGE_MS = 72 * 3_600_000;

async function readJson(url: string): Promise<unknown> {
  const r = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  return r.ok ? r.json() : null;
}

/** What a shop may still post: single cards, sealed cards, or kits (miniatures and their paints). */
export type Kind = "singles" | "sealed" | "kits";

/** The shops that take no online order or post nothing, from all three lists, by host, each with what it posts all the same. */
export async function loadClosedShops(now = new Date(), read: (url: string) => Promise<unknown> = readJson): Promise<Map<string, readonly Kind[]>> {
  const out = new Map<string, readonly Kind[]>();
  const fresh = (at: string) => now.getTime() - Date.parse(at) <= MAX_AGE_MS;
  const every = (await read(EVERY_SHOP).catch(() => null)) as { shops?: Record<string, { at: string; posts?: Kind[] }> } | null;
  for (const [host, shop] of Object.entries(every?.shops ?? {})) if (fresh(shop.at)) out.set(host, shop.posts ?? []);
  for (const root of SISTERS) {
    try {
      const closed = (await read(`${root}/data/public/closed-shops.json`)) as Record<string, string> | null;
      if (!closed) continue;
      const stores = (await read(`${root}/src/data/stores.json`)) as { key: string; base: string }[] | null;
      const base = new Map((stores ?? []).map((s) => [s.key, s.base]));
      for (const [key, at] of Object.entries(closed)) {
        const host = hostOf(base.get(key) ?? "");
        if (host && fresh(at) && !out.has(host)) out.set(host, []);
      }
    } catch {
      /* that sister's list cannot be read: its shops are believed today */
    }
  }
  return out;
}

/** The keys of our stores on that list that post nothing of this kind. */
export function closedKeys<T extends { key: string; base: string }>(stores: readonly T[], closed: ReadonlyMap<string, readonly Kind[]>, kind: Kind): string[] {
  return stores.filter((s) => closed.get(hostOf(s.base))?.includes(kind) === false).map((s) => s.key);
}
