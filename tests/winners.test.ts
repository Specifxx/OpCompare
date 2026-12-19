// Winners & losers (owner, 2026-12-19; lib/winners.ts): one dated post a week of the biggest TCGplayer market price moves.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { editionIsos, editionIndexable, editionName, editionPath, isEditionIso, marketPrices, weekBefore, weekMoves } from "../src/lib/winners";

test("a week ends on a Thursday the history holds, with the Thursday before", () => {
  assert.equal(isEditionIso("2026-12-17"), true);
  assert.equal(isEditionIso("2026-12-18"), false);
  assert.equal(isEditionIso("2026-02-30"), false);
  assert.equal(weekBefore("2026-12-17"), "2026-12-10");
  assert.deepEqual(editionIsos(["2026-12-03", "2026-12-10", "2026-12-11", "2026-12-17", "2026-12-31"]), ["2026-12-17", "2026-12-10"]);
  assert.equal(editionName("2026-12-17"), "Week to 17 Dec 2026");
  assert.equal(editionPath("2026-12-17"), "/winners-losers/2026-12-17");
});

test("moves: cards only, both days priced, 10%+, no outlier jump, US$3+", () => {
  const before = marketPrices({ "1": [1000, 900], "2": [2000], "3": [1000], "4": [100], "5": [1000], "6": [10000], "7": [null, 500], "8": [1000] });
  const after = marketPrices({ "1": [1500], "2": [1500], "3": [1050], "4": [200], "5": [5000], "6": [1000], "7": [800], "8": [2000] });
  const m = weekMoves(before, after, new Set([1, 2, 3, 4, 5, 6, 7]));
  assert.deepEqual(m.winners.map((x) => x.id), [1]);
  assert.deepEqual(m.losers.map((x) => x.id), [2]);
  assert.equal(m.compared, 6, "no market price (7) and not a card (8) are not compared");
  assert.equal(editionIndexable(m), false);
});

test("pages: loaders only, 404 off a Thursday, noindex when thin, a real card photo as the preview", () => {
  const week = readFileSync("src/app/winners-losers/[week]/page.tsx", "utf8");
  const index = readFileSync("src/app/winners-losers/page.tsx", "utf8");
  for (const s of [week, index]) {
    assert.doesNotMatch(s, /cookies\(|headers\(|getCountry\(|@\/lib\/db"|unstable_cache/);
  }
  assert.match(week, /if \(!isEditionIso\(week\)\) notFound\(\)/);
  assert.match(week, /e\.held && editionIndexable\(e\) \? \{\} : \{ robots: \{ index: false, follow: true \} \}/);
  assert.match(week, /cardImage\.large\(lead\.card\.id\)/);
});
