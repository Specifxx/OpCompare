import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { computeEv, derivedRates, poolStatsFromPools, type PoolKey } from "../src/lib/box-ev";
import { CARDS_PER_PACK, PACKS_PER_BOX } from "../src/lib/pack-composition";
import { canDeal, packSlots, simPools, simRates, type SimPools } from "../src/lib/pack-sim";
import { deal, packValue, rng as seededRng } from "../src/components/rip/kit";
import { opSource } from "../src/lib/rip-source";

// The pack simulator deals the Box EV calculator's pack at the Box EV
// calculator's rates (lib/pack-sim.ts), so the two never disagree about a set.

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

let nextId = 1;
const cards = (printing: string, rarity: string | null, n: number, usdCents: number | null = 10) =>
  Array.from({ length: n }, () => {
    const id = nextId++;
    return { id, slug: `c-${id}`, name: `Card ${id}`, number: null, printing, rarity, usdCents, hasImage: true };
  });

const fullSet = () =>
  simPools([
    ...cards("standard", "C", 40),
    ...cards("standard", "UC", 30),
    ...cards("standard", "R", 20, 50),
    ...cards("standard", "L", 6, 100),
    ...cards("standard", "SR", 12, 500),
    ...cards("standard", "SEC", 3, 5000),
    ...cards("alt", "SR", 10, 2000),
    ...cards("sp", "SR", 3, 8000),
    ...cards("manga", "SEC", 1, 50000),
    ...cards("promo", "P", 5, 999),
    ...cards("don", null, 5, 999),
  ]);

const source = (pools: SimPools) => opSource({ code: "OP-09", name: "Test", packs: PACKS_PER_BOX, pools, priceCents: 10_000, currency: "USD" });

test("promos and DON!! are not pack pulls; chase printings get their own pools", () => {
  const pools = fullSet();
  assert.equal(pools.Common?.length, 40);
  assert.equal(pools.Parallel?.length, 10);
  assert.equal(pools.Manga?.length, 1);
  assert.equal(Object.values(pools).flat().some((c) => c!.usdCents === 999), false);
});

test("a pack is 12 cards: 7 C, 3 UC, the extra slot, then the rare slot last, with no card twice", () => {
  const src = source(fullSet());
  for (let seed = 1; seed <= 200; seed++) {
    const pack = deal(src, src.slots, seededRng(seed));
    assert.equal(pack.length, CARDS_PER_PACK);
    assert.deepEqual(pack.slice(0, 7).map((c) => c.pool), Array(7).fill("Common"));
    assert.deepEqual(pack.slice(7, 10).map((c) => c.pool), Array(3).fill("Uncommon"));
    assert.ok(["Common", "Leader", "Parallel", "SP", "Treasure", "Manga"].includes(pack[10]!.pool), pack[10]!.pool);
    assert.ok(["Rare", "SuperRare", "SecretRare"].includes(pack[11]!.pool), pack[11]!.pool);
    assert.equal(new Set(pack.map((c) => c.card.id)).size, pack.length, "no duplicates in one pack");
  }
});

test("the simulator's per-pack rates are the Box EV calculator's", () => {
  const pools = fullSet();
  const counts = new Map(Object.entries(pools).map(([k, v]) => [k as PoolKey, v!.length]));
  assert.deepEqual(simRates(pools, PACKS_PER_BOX), derivedRates({ counts, packs: PACKS_PER_BOX }));
});

test("over many packs, hits land near the community-estimate rates", () => {
  const pools = fullSet();
  const src = source(pools);
  const rng = seededRng(42);
  const N = 24 * 2000;
  const seen = new Map<PoolKey, number>();
  for (let i = 0; i < N; i++) for (const c of deal(src, src.slots, rng)) seen.set(c.pool as PoolKey, (seen.get(c.pool as PoolKey) ?? 0) + 1);
  const rates = simRates(pools, PACKS_PER_BOX);
  for (const k of ["SuperRare", "Leader", "Parallel"] as PoolKey[]) {
    const got = (seen.get(k) ?? 0) / N;
    assert.ok(Math.abs(got - rates[k]) < rates[k] * 0.1, `${k}: ${got} vs ${rates[k]}`);
  }
  assert.equal(seen.get("Treasure") ?? 0, 0, "a pool the set does not have never pays out");
});

test("a set that cannot fill a pack deals nothing", () => {
  const thin: SimPools = simPools([...cards("standard", "C", 3), ...cards("standard", "UC", 3), ...cards("standard", "R", 1)]);
  assert.equal(canDeal(thin), false);
});

test("the simulator's average box is the Box EV calculator's, and every slot is one card", () => {
  const pools = fullSet();
  const src = source(pools);
  for (const s of src.slots) assert.ok(Math.abs(s.picks.reduce((a, p) => a + p.w, 0) - 1) < 1e-12);
  const rates = simRates(pools, PACKS_PER_BOX);
  assert.equal(packSlots(rates).length, CARDS_PER_PACK);
  const stats = poolStatsFromPools(Object.entries(pools).map(([k, v]) => ({ pool: k as PoolKey, avgUsdCents: v!.reduce((a, c) => a + (c.usdCents ?? 0), 0) / v!.length, topUsdCents: 0, priced: v!.length, total: v!.length })));
  const ev = computeEv({ stats, rates, packs: PACKS_PER_BOX, boxPriceCents: 0 });
  assert.ok(Math.abs(packValue(src, src.slots, src.floor) * PACKS_PER_BOX - ev.evBoxCents) <= 1);
});

test("the set pages are CDN-cached, never ISR or prewarmed, and the hub is ISR like /tools/box-ev", () => {
  const set = read("src/app/tools/pack-sim/[set]/page.tsx");
  assert.match(set, /export const dynamic = "force-dynamic"/);
  assert.doesNotMatch(set, /generateStaticParams|export const revalidate|cookies\(|headers\(|getCountry/);
  assert.match(read("next.config.js"), /"\/tools\/pack-sim\/:set"/);
  assert.match(read("src/app/tools/pack-sim/page.tsx"), /export const revalidate = 86400/);
  for (const f of ["src/app/tools/pack-sim/load.ts", "src/app/tools/pack-sim/view.tsx", "src/components/PackSim.tsx"]) {
    assert.doesNotMatch(read(f), /cookies\(|headers\(|getCountry|@\/lib\/db"/, f);
  }
});

test("the real box link opens the box's own price rows, never one store (owner, 2026-12-30)", () => {
  const ui = read("src/components/PackSim.tsx");
  assert.match(ui, /href=\{`\/sealed\/\$\{offer\.boxSlug\}`\}/);
  assert.doesNotMatch(ui, /offer\.(href|retailer)/);
});

// ── The pull tracker (lib/pull-tracker.ts) ───────────────────────────────────
import { decodePulls, encodePulls, parseFragment, parsePaid, shareFragment, summarisePulls } from "../src/lib/pull-tracker";

test("pulls round-trip through a share fragment, merged and bounded", () => {
  const frag = shareFragment([{ id: 5, qty: 1 }, { id: 7, qty: 2 }, { id: 5, qty: 2 }], 14230, "AUD");
  const back = parseFragment(`#${frag}`);
  assert.deepEqual(back, { lines: [{ id: 5, qty: 3 }, { id: 7, qty: 2 }], paidCents: 14230, currency: "AUD" });
  assert.equal(encodePulls([{ id: -1, qty: 1 }, { id: 3, qty: 0 }]), "");
  assert.deepEqual(decodePulls("x:1,4:abc,9:500,<script>"), [{ id: 9, qty: 99 }]);
  assert.equal(parseFragment("#p="), null);
  assert.equal(parsePaid("-3"), null);
  assert.equal(parsePaid("1e9"), null);
});

test("a pull summary counts unpriced cards as bulk and names the best one", () => {
  const usd = new Map<number, number | null>([[1, 500], [2, null], [3, 2500]]);
  const s = summarisePulls([{ id: 1, qty: 2 }, { id: 2, qty: 3 }, { id: 3, qty: 1 }], (id) => usd.get(id) ?? null);
  assert.deepEqual(s, { totalUsdCents: 3500, copies: 6, unpriced: 3, bestId: 3 });
});

test("the pull tracker's set pages are CDN-cached and nothing it shares reaches the server", () => {
  const set = read("src/app/tools/pull-tracker/[set]/page.tsx");
  assert.match(set, /export const dynamic = "force-dynamic"/);
  assert.doesNotMatch(set, /generateStaticParams|export const revalidate|searchParams|cookies\(|headers\(/);
  assert.match(read("next.config.js"), /"\/tools\/pull-tracker\/:set"/);
  const ui = read("src/components/PullTracker.tsx");
  assert.match(ui, /window\.location\.hash/);
  assert.doesNotMatch(ui, /fetch\(/, "the tracker posts nothing");
  assert.match(ui, /href=\{`\/sealed\/\$\{offer\.boxSlug\}`\}/);
});
