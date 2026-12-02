import { test } from "node:test";
import assert from "node:assert/strict";
import { RARITY_FACETS, rarityMeta } from "../src/lib/facets";

test("rarityMeta: commons and uncommons lead with most valuable, others keep the list title", () => {
  const c = rarityMeta(RARITY_FACETS.find((f) => f.key === "C")!);
  assert.equal(c.title, "One Piece Common Cards: Most Valuable Commons & Prices");
  assert.match(c.description, /most valuable first/);
  const sr = rarityMeta(RARITY_FACETS.find((f) => f.key === "SR")!);
  assert.match(sr.title, /Prices & Full List$/);
});
