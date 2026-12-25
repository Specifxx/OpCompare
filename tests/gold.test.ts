// Bronze, Silver, Gold, Diamond (owner, 2026-12-25; DECISIONS.md): what the plan page says and what the tools are built on.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { DIAMOND_PRICE, GOLD_PRICE, GOLD_TOOLS, SILVER_NEXT, SILVER_NOW, perMonth } from "../src/lib/plan-tiers";
import { PLAN_CENTS, PLAN_CENTS_RISE, UPPER_CENTS } from "../src/lib/plans";
import { PREVIEW_ROWS, previewOf, viewOf, type GoldFile, type GoldRow } from "../src/lib/gold-tools";
import { buildGold, foldDay, storePrices, type GoldOffer, type GoldProduct } from "../src/lib/gold-file";
import { PLAN_SITE } from "../src/lib/plan-config";

const read = (p: string) => readFileSync(p, "utf8");

test("the page shows what Stripe bills", () => {
  const cents = (p: { month: number; year: number }) => ({ month: Math.round(p.month * 100), year: Math.round(p.year * 100) });
  assert.deepEqual(cents(SILVER_NOW), PLAN_CENTS.premium);
  assert.deepEqual(cents(SILVER_NEXT), PLAN_CENTS_RISE.premium);
  assert.deepEqual(cents(GOLD_PRICE), UPPER_CENTS.gold);
  assert.deepEqual(cents(DIAMOND_PRICE), UPPER_CENTS.diamond);
  assert.match(read("src/app/premium/PremiumPlans.tsx"), /planCents\("premium", "month"\) \/ 100, year: planCents\("premium", "year"\) \/ 100/, "the plan page takes dollars (it once read $333.25 a month)");
  for (const p of [SILVER_NOW, SILVER_NEXT, GOLD_PRICE, DIAMOND_PRICE]) assert.ok(Math.abs(perMonth(p) * 12 - p.year) < 0.13, "the per-month figure of a yearly price is the yearly price");
});

test("OP Compare's terms have no money-back promise, so the plan page makes none", () => {
  assert.doesNotMatch(read("src/app/premium/PremiumPlans.tsx"), /guarantee=/);
  assert.doesNotMatch(read("src/app/premium/page.tsx"), /money.back/i);
});

const row = (i: number, o: Partial<GoldRow> = {}): GoldRow => ({
  id: String(i), name: `Box ${i}`, href: `/sealed/${i}`, img: null, set: "Set", kind: "sealed", now: 3000, p1: 2, p7: 5 + i, p30: 9, stores: 4, s14: 8, lo: 2950, hi: 6000, up: 4, score: 80, med: 3900, spark: [1, 2, 3], ...o,
});
const file: GoldFile = {
  v: 1, market: "US", currency: "USD", through: "2026-12-25", days: 60, rows: Array.from({ length: 12 }, (_, i) => row(i)),
  stores: ["A", "B", "C", "D"].map((name, k) => ({ name, p: Object.fromEntries(Array.from({ length: k ? 12 : 10 }, (_, i) => [i, 3000 + k * 50])) })),
};

test("every tool draws rows, and the free page never carries more than the first few", () => {
  for (const t of GOLD_TOOLS) {
    const all = viewOf(t.id, file);
    assert.ok(all.rows.length > 0, t.id);
    assert.ok(previewOf(t.id, file).rows.length <= PREVIEW_ROWS, t.id);
    for (const r of all.rows) assert.equal(r.cells.length, all.cols.length, t.id);
  }
});

const NOW = Date.parse("2026-12-25T12:00:00Z");
const offer = (source: string, priceCents: number, o: Partial<GoldOffer> = {}): GoldOffer => ({ source, market: "US", priceCents, inStock: true, condition: "NM", updatedAt: "2026-12-25T06:00:00Z", ...o });
const product = (offers: GoldOffer[], id = 1): GoldProduct => ({ id, kind: "sealed", name: `Box ${id}`, href: `/sealed/box-${id}`, image: null, set: null, offers });

test("the tools are built on stores' own prices only: no TCGplayer, eBay or Amazon row, no played, sold-out, foreign or old one", () => {
  const by = storePrices([
    offer("tcgplayer", 100), offer("ebay", 200), offer("amazon", 300), offer("store:shop", 900),
    offer("store:gone", 800, { inStock: false }), offer("store:played", 700, { condition: "LP" }),
    offer("store:abroad", 100, { market: "UK" }), offer("store:old", 100, { updatedAt: "2026-12-20T06:00:00Z" }),
  ], "US", NOW);
  assert.deepEqual([...by], [["store:shop", 900]]);
});

test("the history keeps a point per change, counts the stores, and writes a sold-out product as sold out", () => {
  const a = offer("store:a", 900);
  const b = offer("store:b", 950);
  let h = foldDay(null, 100, [product([a, b])], NOW);
  h = foldDay(h, 101, [product([a, b])], NOW);
  h = foldDay(h, 102, [product([offer("store:a", 890)])], NOW);
  h = foldDay(h, 102, [product([offer("store:a", 880)])], NOW);
  h = foldDay(h, 103, [product([])], NOW);
  assert.deepEqual(h.series.US["1"], [[100, 900, 2], [102, 880, 1], [103, null, 0]]);
  assert.deepEqual([h.since, h.through], [100, 103]);
  assert.deepEqual(buildGold(h, [product([])], (k) => k, NOW), [], "a market with almost nothing gets no file");
});

test("every link the plans list is a page, and the tool pages are noindex, held by the CDN", () => {
  assert.equal(PLAN_SITE.toolHref("movers"), "/premium/movers");
  for (const f of PLAN_SITE.silver) assert.ok(existsSync(`src/app${f.href.split(/[?#]/)[0]}/page.tsx`), f.href);
  assert.match(read("src/app/premium/[tool]/page.tsx"), /robots: \{ index: false/);
  const cdn = /\/premium\/:tool\(([^)]*)\)/.exec(read("next.config.js"))?.[1].split("|");
  assert.deepEqual(cdn, GOLD_TOOLS.map((t) => t.id), "a tool page missing from CDN_PAGES would run a function on every visit");
});

test("both price jobs write the Gold data before the snapshot is published, and can never hold the prices back", () => {
  for (const f of ["import-prices.yml", "ebay-prices.yml"]) {
    const y = read(`.github/workflows/${f}`);
    assert.ok(y.indexOf("scripts/gold.ts") > 0 && y.indexOf("scripts/gold.ts") < y.indexOf("publish-snapshot.sh"), f);
    assert.match(y, /scripts\/gold\.ts \|\| true/);
  }
});
