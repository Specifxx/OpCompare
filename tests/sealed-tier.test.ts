import { test } from "node:test";
import assert from "node:assert/strict";
import { casesFirst, sealedTier } from "../src/lib/sealed-tier";

test("takeover tiles: cases first, then boxes, then collections; packs only to reach four (owner, 2026-12-18)", () => {
  assert.equal(sealedTier("Case"), 0);
  assert.equal(sealedTier("Booster Box"), 1);
  assert.equal(sealedTier("Starter Deck Display"), 1);
  assert.equal(sealedTier("Collection"), 2);
  assert.equal(sealedTier("Illumineer's Trove"), 2);
  assert.equal(sealedTier("Booster Pack"), 3);
  assert.equal(sealedTier(null), 3);
  const t = (type: string, id: number) => ({ id, type });
  const got = casesFirst([t("Booster Pack", 1), t("Booster Box", 2), t("Collection", 3), t("Case", 4), t("Booster Box", 5)]);
  assert.deepEqual(got.map((x) => x.id), [4, 2, 5, 3]);
  assert.deepEqual(casesFirst([t("Booster Pack", 1), t("Booster Box", 2)]).map((x) => x.id), [2, 1]);
});
