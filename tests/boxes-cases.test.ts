import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { SealedLite } from "../src/lib/data";
import { caseCount, caseMaths, sealedTier, tierName } from "../src/lib/sealed-rank";
import { boxFirst, setOfQuery } from "../src/lib/search-box-first";
import { guideSetPair, postSetId } from "../src/lib/guide-set-box";
import { BX_BOOT_SCRIPT, BX_START } from "../src/lib/bx-boot";

// The boxes and cases programme on OP Compare (DECISIONS.md 2026-12-21): S0 tiers on OP's own product kinds, search to the box
// (W3), the guide strip's set pair (W6), the holdout boot and CSS.
const S = (id: number, name: string, kind: string, setId: number | null, usLow: number | null, over: Partial<SealedLite> = {}): SealedLite => ({
  id, slug: `s${id}`, name, setId, kind, packCount: 24, imageUrl: null, releasedOn: null, presale: false, marketUsd: null,
  low: { US: usLow, AU: null, UK: null, SG: null, CA: null, EU: null }, stores: { US: usLow ? 2 : 0, AU: 0, UK: 0, SG: 0, CA: 0, EU: 0 }, change7d: null, tcgplayerUrl: "", ...over,
});
const sets = [
  { id: 13, code: "OP-13", name: "Carrying On His Will", slug: "carrying-on-his-will" },
  { id: 12, code: "OP-12", name: "Legacy of the Master", slug: "legacy-of-the-master" },
];
const after = Date.parse(BX_START) + 1000;

test("OP's product kinds fall in the programme's tiers", () => {
  assert.equal(sealedTier("Booster Case One Piece Card Game Carrying On His Will Booster Case"), 0);
  assert.equal(sealedTier("Booster Box Carrying On His Will Booster Box"), 1);
  assert.equal(sealedTier("Premium Collection Uta Collection"), 2);
  assert.equal(sealedTier("Booster Pack Carrying On His Will Booster Pack"), 3);
  assert.equal(tierName("Starter Deck Straw Hat Crew"), "other");
});

test("the boxes per case come only from the case's own title", () => {
  assert.equal(caseCount("Carrying On His Will Booster Case (12 Boxes)"), 12);
  assert.equal(caseCount("OP-13 Booster Case"), null); // a set code is never a count
  assert.deepEqual(caseMaths({ priceCents: 12000 }, { priceCents: 132000, title: "Case of 12" }), { casePriceCents: 132000, count: 12, perBoxCents: 11000, saves: true });
});

test("a query names a set by code, spaced code or name; 'op' alone names nothing", () => {
  assert.equal(setOfQuery("OP13 booster box", sets), 13);
  assert.equal(setOfQuery("op 13", sets), 13);
  assert.equal(setOfQuery("op-12", sets), 12);
  assert.equal(setOfQuery("carrying on his will", sets), 13);
  assert.equal(setOfQuery("op", sets), null);
  assert.equal(setOfQuery("luffy", sets), null);
});

test("search: the named set's case then box lead, only with a live price; other queries keep their order", () => {
  const m = [
    S(1, "Carrying On His Will Booster Pack", "Booster Pack", 13, 500),
    S(2, "Carrying On His Will Booster Box", "Booster Box", 13, 12000),
    S(3, "Carrying On His Will Booster Case", "Booster Case", 13, 140000),
    S(4, "Legacy of the Master Booster Box", "Booster Box", 12, 11000),
  ];
  const r = boxFirst(m, "op13", { sets, country: "US", now: after });
  assert.deepEqual(r.sealed.map((s) => s.id), [3, 2, 1, 4]);
  assert.equal(r.lead, 2);
  // A dead case (no store here, no market price) is skipped, never shown first.
  const dead = [S(3, "Carrying On His Will Booster Case", "Booster Case", 13, null), S(2, "Carrying On His Will Booster Box", "Booster Box", 13, 12000)];
  assert.deepEqual(boxFirst(dead, "op13", { sets, country: "US", now: after }).sealed.map((s) => s.id), [2, 3]);
  assert.equal(boxFirst(m, "luffy", { sets, country: "US", now: after }).lead, 0);
  // Before the programme starts, nothing moves.
  assert.deepEqual(boxFirst(m, "op13", { sets, country: "US", now: Date.parse(BX_START) - 1 }).sealed.map((s) => s.id), [1, 2, 3, 4]);
});

test("guide strip: a post about one set leads with its case then box; a tie or no set adds nothing", () => {
  const all = [S(2, "Carrying On His Will Booster Box", "Booster Box", 13, 12000), S(3, "Carrying On His Will Booster Case", "Booster Case", 13, 140000), S(1, "Carrying On His Will Booster Pack", "Booster Pack", 13, 500)];
  assert.equal(postSetId([{ setId: 13 }, { setId: 13 }, { setId: 12 }], []), 13);
  assert.equal(postSetId([{ setId: 13 }, { setId: 12 }], []), null);
  assert.deepEqual(guideSetPair(13, all, "US").map((s) => s.id), [3, 2]);
  assert.deepEqual(guideSetPair(null, all, "US"), []);
});

test("the holdout: boot script in <head>, .bx-only hidden outside the on arm, events inside the consent gate", () => {
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  assert.match(layout, /BX_BOOT_SCRIPT/);
  assert.match(BX_BOOT_SCRIPT, /data-bx/);
  assert.match(readFileSync("src/app/globals.css", "utf8"), /html:not\(\[data-bx="on"\]\) \.bx-only \{ display: none !important; \}/);
  const gate = readFileSync("src/components/ConsentGatedAnalytics.tsx", "utf8");
  assert.match(gate, /bxClick\(/);
  assert.match(gate, /"buy_tier"/);
});
