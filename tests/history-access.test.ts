// Who sees how much price history (owner, 2026-12-30): 1 day and 7 days for everyone, 7 days first; 30 days, 3 months and All are
// Premium's, shown with a padlock, and never sent to a visitor's page.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEFAULT_RANGE, FREE_HISTORY_DAYS, HISTORY_RANGES, isFreeRange, rangesFor, recordedDays, windowDated, windowPoints } from "../src/lib/history-access";
import type { StoreHistory } from "../src/lib/gold-file";
import { quickViewHistory } from "../src/lib/quick-view";
import { dailyPoints } from "../src/lib/store-series";
import { storeSeriesFile, storeSeriesFiles, withEarlier } from "../src/lib/store-series-file";

const read = (p: string) => readFileSync(p, "utf8");

test("1D and 7D are free, 7D is the default, the rest is Premium's", () => {
  assert.equal(FREE_HISTORY_DAYS, 7);
  assert.equal(DEFAULT_RANGE, "7D");
  assert.deepEqual(HISTORY_RANGES.filter((r) => isFreeRange(r.key)).map((r) => r.key), ["1D", "7D"]);
  assert.deepEqual(HISTORY_RANGES.filter((r) => !isFreeRange(r.key)).map((r) => r.key), ["30D", "3M", "All"]);
});

test("a longer range is offered only where that many days were recorded", () => {
  const keys = (n: number) => rangesFor(n).map((r) => r.key);
  assert.deepEqual(keys(0), ["1D", "7D"]);
  assert.deepEqual(keys(8), ["1D", "7D"]);
  assert.deepEqual(keys(20), ["1D", "7D", "All"]);
  assert.deepEqual(keys(76), ["1D", "7D", "30D", "All"]);
  assert.deepEqual(keys(200), ["1D", "7D", "30D", "3M", "All"]);
});

test("the free window is the day 7 days ago up to today, opened by the value that held then", () => {
  assert.deepEqual(windowPoints([[10, 500], [90, 400], [98, 300]], 100), [[93, 400], [98, 300]]);
  assert.deepEqual(windowPoints([[97, 500]], 100), [[97, 500]], "a new series starts where it starts");
  assert.deepEqual(windowPoints([], 100), []);
  assert.equal(recordedDays([[25, 1]], 100), 76);
  const days = Array.from({ length: 30 }, (_, i) => [`2026-12-${String(i + 1).padStart(2, "0")}`, i] as const);
  assert.equal(windowDated(days).length, 8);
  assert.equal(windowDated(days)[0][0], "2026-12-23");
});

test("a padlock opens the offer in place, counts the press and links straight to /premium", () => {
  const gate = read("src/components/HistoryGate.tsx");
  assert.match(gate, /track\("premium_locked_click", \{ feature: "price_history" \}\)/);
  assert.match(gate, /href="\/premium\?from=price_history"/);
  assert.match(gate, /planCents\("premium", "month"\)/, "the price is the plan's own, never typed here");
});

test("a page and a quick view send the free week only; the rest comes from its own route", () => {
  const day = (i: number) => new Date(Date.parse("2026-12-30") - i * 86_400_000).toISOString().slice(0, 10);
  const h = Array.from({ length: 90 }, (_, i) => ({ day: day(89 - i), marketUsd: 100, lowUsd: 90 }));
  assert.equal(quickViewHistory(h, "2026-12-30").length, 8);
  for (const f of ["src/app/card/[slug]/page.tsx", "src/app/sealed/[slug]/page.tsx", "src/app/api/sealed/[slug]/route.ts"]) assert.match(read(f), /await freeHistory\(/, f);
  assert.match(read("src/app/api/price-history/[id]/route.ts"), /"X-Robots-Tag": "noindex"/);
});

const hist = (since: number, through: number, us: Record<string, StoreHistory["series"][string][string]>): StoreHistory => ({ v: 1, since, through, series: { US: us } });

test("the paid series is the shops' own: a change of price is a point, a change of store count is not, sold out is a gap", () => {
  const f = storeSeriesFiles(hist(10, 20, { "7": [[10, 500, 2], [12, 500, 3], [14, null, 0], [16, 450, 1]], "8": [[10, null, 0]] }));
  assert.deepEqual(f.get(storeSeriesFile(7))!.p, { "7": { US: [[10, 500], [14, null], [16, 450]] } }, "a product no store ever sold has no line");
  const pts = dailyPoints([[10, 500], [14, null], [16, 450]], 20);
  assert.equal(pts.length, 11);
  assert.deepEqual(pts.map((p) => p.y), [500, 500, 500, 500, null, null, 450, 450, 450, 450, 450]);
  assert.deepEqual(dailyPoints([[10, 500], [16, 450]], 20, 5).map((p) => p.y), [500, 450, 450, 450, 450, 450], "a window opens on the price that held then");
});

test("the days before the record began are joined in front, once, and never change what was recorded", () => {
  const now = hist(20, 30, { "7": [[20, 500, 2]], "9": [[25, 100, 1]] });
  const old = hist(10, 29, { "7": [[10, 600, 1], [22, 1, 1]], "8": [[12, 50, 1]] });
  const all = withEarlier(now, old);
  assert.equal(all.since, 10);
  assert.deepEqual(all.series.US, { "7": [[10, 600, 1], [20, 500, 2]], "8": [[12, 50, 1]], "9": [[25, 100, 1]] });
  assert.equal(withEarlier(all, old), all, "a second run adds nothing");
});
