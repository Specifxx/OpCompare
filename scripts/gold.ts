// The Gold and Diamond tools' files (lib/gold-file.ts), written into the snapshot just built, before it is published. Run by the
// import and eBay workflows after scripts/price-snapshot.ts. It always exits 0: a day without fresh tools must never cost the prices.
//
// THE HISTORY IS THIS JOB'S OWN MEMORY and the snapshot branch keeps no old commits, so it is never started again by accident:
//   1. the published gold-history.json.gz is read (three tries);
//   2. only a plain "not there" (404) starts from the seed in data/gold/seed.json.gz (sealed prices since 16 Nov 2026, single cards
//      from the first run);
//   3. any other answer, or any fault before the files are written, sends yesterday's files out again and says so.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { GOLD_HISTORY, GOLD_PREVIEW, buildGold, foldDay, goldFileName, isStoreHistory, type GoldOffer, type GoldPreview, type GoldProduct, type StoreHistory } from "../src/lib/gold-file";
import { previewOf } from "../src/lib/gold-tools";
import { storeSeriesFiles, withEarlier } from "../src/lib/store-series-file";
import { GOLD_TOOLS } from "../src/lib/plan-tiers";
import { MARKETS } from "../src/lib/country";
import { SNAPSHOT_BRANCH, pack, unpack } from "../src/lib/price-snapshot";
import { sourceLabel } from "../src/lib/stores";

const DIR = process.env.SNAPSHOT_DIR || ".snapshot-out";
const RAW = (process.env.SNAPSHOT_RAW_BASE || "https://raw.githubusercontent.com/Specifxx/OpCompare").replace(/\/+$/, "");
const image = (id: number) => `https://tcgplayer-cdn.tcgplayer.com/product/${id}_200w.jpg`;
const local = <T>(rel: string): T => unpack<T>(fs.readFileSync(path.join(DIR, rel)));
const write = (rel: string, value: unknown) => fs.writeFileSync(path.join(DIR, rel), pack(value));

/** The published file, from GitHub's raw CDN, then with git itself. Null for "not there"; throws when neither can be asked. */
async function published(rel: string): Promise<Uint8Array | null> {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(`${RAW}/${SNAPSHOT_BRANCH}/${rel}`, { signal: AbortSignal.timeout(30_000), cache: "no-store" });
      if (r.status === 404) return null;
      if (r.ok) return new Uint8Array(await r.arrayBuffer());
    } catch {}
    await new Promise((ok) => setTimeout(ok, 3_000 * (i + 1)));
  }
  execFileSync("git", ["fetch", "--quiet", "--depth", "1", "origin", SNAPSHOT_BRANCH]);
  if (!execFileSync("git", ["ls-tree", "--name-only", "FETCH_HEAD", rel]).length) return null;
  return execFileSync("git", ["show", `FETCH_HEAD:${rel}`], { maxBuffer: 1 << 28 });
}

/** Nothing new today: yesterday's files go out again, the history above all. */
async function keepYesterday(why: string) {
  console.warn(`::warning::Gold tools: ${why}; yesterday's files are kept`);
  for (const rel of [GOLD_HISTORY, GOLD_PREVIEW, ...MARKETS.map(goldFileName)]) {
    const b = await published(rel).catch(() => null);
    if (b) fs.writeFileSync(path.join(DIR, rel), b);
    if (b && rel === GOLD_HISTORY) {
      const h = unpack<unknown>(b);
      if (isStoreHistory(h)) writeSeries(h);
    }
  }
}

async function history(): Promise<StoreHistory> {
  const bytes = process.env.GOLD_FROM_SEED ? null : await published(GOLD_HISTORY);
  const h = unpack<unknown>(bytes ?? fs.readFileSync(path.join("data", "gold", "seed.json.gz")));
  if (!isStoreHistory(h)) throw new Error("the history could not be read");
  // The days before this record began, once: read from this repository's own old snapshots on 30 Dec 2026 (every shop price since 8 Oct).
  const earlier = unpack<unknown>(fs.readFileSync(path.join("data", "gold", "backfill.json.gz")));
  return isStoreHistory(earlier) ? withEarlier(h, earlier) : h;
}

/** The members' price charts (lib/store-series.ts): the same history cut into one small file per product-id range. */
function writeSeries(h: StoreHistory) {
  fs.mkdirSync(path.join(DIR, "h"), { recursive: true });
  for (const [rel, f] of storeSeriesFiles(h)) write(rel, f);
}

type Core = { cards: [id: number, slug: string, name: string, number: string, setId: number, rarity: string | null, variant: string | null, ...rest: unknown[]][]; sets: { id: number; name: string }[] };
type Sealed = { id: number; slug: string; name: string; setId: number; imageUrl: string | null }[];

function products(): GoldProduct[] {
  const offers = new Map<number, GoldOffer[]>();
  for (const f of fs.readdirSync(path.join(DIR, "o"))) for (const [id, rows] of Object.entries(local<Record<string, GoldOffer[]>>(`o/${f}`))) offers.set(Number(id), rows);
  const core = local<Core>("core.json.gz");
  const set = new Map(core.sets.map((s) => [s.id, s.name]));
  return [
    // The number and the art in the name: one character has many cards.
    ...core.cards.map((c): GoldProduct => ({ id: c[0], kind: "single", name: `${c[2]} ${c[3]}${c[6] ? ` (${c[6]})` : ""}`, href: `/card/${c[1]}`, image: image(c[0]), set: set.get(c[4]) ?? null, offers: offers.get(c[0]) ?? [] })),
    ...local<Sealed>("sealed.json.gz").map((p): GoldProduct => ({ id: p.id, kind: "sealed", name: p.name, href: `/sealed/${p.slug}`, image: image(p.id), set: set.get(p.setId) ?? null, offers: offers.get(p.id) ?? [] })),
  ];
}

async function main() {
  const old = await history();
  const list = products();
  if (list.filter((p) => p.offers.some((o) => o.source.startsWith("store:"))).length < 500) throw new Error("almost no store price in the snapshot, nothing written");
  const h = foldDay(old, Math.floor(Date.now() / 86_400_000), list);
  // First, so a fault further down never loses the day.
  write(GOLD_HISTORY, h);
  writeSeries(h);
  const files = buildGold(h, list, (s) => sourceLabel(s));
  const preview: GoldPreview = { v: 1, markets: {} };
  for (const f of files) {
    write(goldFileName(f.market), f);
    preview.markets[f.market as keyof GoldPreview["markets"]] = { through: f.through, tools: Object.fromEntries(GOLD_TOOLS.map((t) => [t.id, previewOf(t.id, f)])) };
  }
  write(GOLD_PREVIEW, preview);
  console.log(`gold: ${files.map((f) => `${f.market} ${f.rows.length} rows, ${f.stores.length} stores`).join("; ")}; history ${h.through - h.since + 1} days`);
}

main()
  .catch((e) => keepYesterday((e as Error).message))
  .catch((e) => console.warn(`::warning::Gold tools skipped: ${(e as Error).message}`))
  .finally(() => process.exit(0));
