// Price history as files on the `data` branch (lib/history.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { HISTORY_MARKETS, POINT_LEN, normPoint, addDays, bucketOf, changeOver, chartSeries, dayIso, dayNum, highOver, moveOver, nextIndex, withPoint, type Point } from "../src/lib/history";

test("buckets and day numbers", () => {
  assert.equal(bucketOf(0), "00");
  assert.equal(bucketOf(255), "ff");
  assert.equal(bucketOf(256 + 17), "11");
  assert.equal(dayNum("2026-10-03"), 20261003);
  assert.equal(dayIso(20261003), "2026-10-03");
  assert.equal(addDays(20261003, -7), 20260926);
  assert.equal(addDays(20260301, -1), 20260228);
  assert.equal(addDays(20261231, 1), 20270101);
});

test("a day's point replaces the same day and old points age out", () => {
  let s: Point[] = withPoint(undefined, [20261001, 100, 90]);
  s = withPoint(s, [20261002, 110, 95]);
  s = withPoint(s, [20261002, 120, 99]); // a second import the same day
  assert.deepEqual(s, [[20261001, 100, 90], [20261002, 120, 99]]);
  assert.deepEqual(withPoint(s, [20291001, 1, 1], 730).map((p) => p[0]), [20291001]);
});

test("7- and 30-day changes use the latest price 7–11 / 30–34 days back", () => {
  const s: Point[] = [[20260920, 200, null], [20260925, 100, null], [20261003, 150, null]];
  assert.equal(changeOver(s, 20261003, 7), 50); // vs 2026-09-25 (8 days back, inside the window)
  assert.equal(changeOver(s, 20261003, 30), null); // nothing 30–34 days back
  assert.equal(changeOver([[20261003, 150, null]], 20261003, 7), null);
  assert.equal(changeOver([[20260926, 300, null], [20261003, 100, null]], 20261003, 7), -66.7);
});

// Real rows from the data branch: [day, TCGplayer market, lowest US store], in US cents.
test("a misread price is no move: it came back to where it was, or no store sells near it", () => {
  // OP02-013, the manga Portgas.D.Ace: one wrong sale held the market price at $54.56 for 33 days.
  const ace: Point[] = [[20261003, 205000, 299499], [20261107, 170000, 200000], [20261113, 170000, 200000], [20261114, 5456, 299499], [20261122, 5456, 210430], [20261210, 5456, 180000], [20261215, 5456, 149707], [20261217, 133667, 180000], [20261222, 133667, 120000]];
  assert.equal(changeOver(ace, 20261222, 7), 2349.9);
  assert.equal(moveOver(ace, 20261222, 7), null, "up: $1,336.67 is not a rise on a card that cost $1,700 in November");
  assert.equal(moveOver(ace, 20261222, 30), null, "the 30-day figure read the same wrong price");
  assert.equal(moveOver(ace, 20261114, 7), null, "down: the cheapest store still asked $2,994.99");
  // OP11-010 Hibari, Treasure Cup: $40.00 while the cheapest store asked $999.99.
  assert.equal(moveOver([[20261113, 26775, 99999], [20261120, 4000, 99999]], 20261120, 7), null);
});

test("a real four-fold week stays, up or down, and so does every smaller move", () => {
  // PRB02-005 Monkey.D.Luffy: never near this price before.
  assert.equal(moveOver([[20261031, 239, 169], [20261123, 211, 120], [20261130, 1452, 421]], 20261130, 7), 588.2);
  // OP18-001 Karoo in release week: the stores fell with it.
  assert.equal(moveOver([[20261114, 899, 499], [20261121, 52, 20]], 20261121, 7), -94.2);
  // A price that doubled back to where it was is a move like any other.
  assert.equal(moveOver([[20261101, 1000, 900], [20261123, 400, 390], [20261130, 1000, 950]], 20261130, 7), 150);
  assert.equal(moveOver([[20261130, 1000, 950]], 20261130, 7), null, "nothing to compare with");
});

test("90-day high", () => {
  const s: Point[] = [[20260601, 999, null], [20260801, 300, null], [20261003, 200, null]];
  assert.equal(highOver(s, 20261003, 90), 300);
});

test("the index is chained over cards priced on both days", () => {
  const first = nextIndex(null, [], 5000, 10, "2026-10-01");
  assert.equal(first.value, 1000);
  const second = nextIndex(first, [[110, 100], [220, 200]], 5300, 11, "2026-10-02");
  assert.equal(second.value, 1100);
  assert.equal(nextIndex(second, [], 0, 0, "2026-10-03").value, 1100);
});

test("the chart shows the last year", () => {
  const s: Point[] = [[20250101, 1, 1], [20261001, 2, null]];
  assert.deepEqual(chartSeries(s, 20261003, 365), [{ day: "2026-10-01", marketUsd: 2, lowUsd: null, lows: [null, null, null, null, null, null] }]);
});

test("v2 points carry every market's low; v1 points read as US only", () => {
  const v1: Point[] = [[20261001, 100, 90]];
  assert.deepEqual(chartSeries(v1, 20261003, 30)[0].lows, [90, null, null, null, null, null]);
  const v2: Point[] = [[20261002, 100, 90, 140, 70, null, 120, 85]];
  const c = chartSeries(v2, 20261003, 30)[0];
  assert.deepEqual(c.lows, [90, 140, 70, null, 120, 85]);
  assert.equal(c.lowUsd, 90);
  assert.equal(normPoint([1, 2, 3]).length, POINT_LEN);
  assert.deepEqual(HISTORY_MARKETS, ["US", "AU", "UK", "SG", "CA", "EU"]);
});

test("a day's v2 point replaces a v1 point of the same day and mixed series stay sorted", () => {
  let s: Point[] = [[20261001, 100, 90]];
  s = withPoint(s, [20261001, 110, 95, 150, null, null, null, null]);
  s = withPoint(s, [20260930, 105, 92]);
  assert.deepEqual(s.map((p) => p[0]), [20260930, 20261001]);
  assert.equal(s[1].length, 8);
});

test("marketLows follows MARKETS order", async () => {
  const { marketLows } = await import("../src/lib/import");
  assert.deepEqual(marketLows({ lowUS: 1, lowAU: 2, lowUK: 3, lowSG: 4, lowCA: 5, lowEU: 6 }), [1, 2, 3, 4, 5, 6]);
});

test("no request path reads history from Postgres", () => {
  const schema = fs.readFileSync(path.resolve(__dirname, "../prisma/schema.prisma"), "utf8");
  assert.doesNotMatch(schema, /model (PriceDay|IndexDay)\b/);
  const data = fs.readFileSync(path.resolve(__dirname, "../src/lib/data.ts"), "utf8");
  assert.match(data, /raw\.githubusercontent\.com\/Specifxx\/OpCompare/);
});
