import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { listPriceCents } from "../src/lib/blog/list-prices";

// The list prices in the pack and starter deck guides (2 Jan 2027) are Bandai's own, by product; no page of ours may make one up.
test("a list price is known by product id only", () => {
  assert.equal(listPriceCents(712904), 499); // OP-18 pack
  assert.equal(listPriceCents(704885), 1199); // ST-31
  assert.equal(listPriceCents(735362), null, "ST-37: Bandai's page shows no price");
  assert.equal(listPriceCents(1), null);
});

test("both guides show the list price beside today's and say where it comes from", () => {
  for (const f of ["starter-decks", "booster-pack-prices"]) {
    const src = fs.readFileSync(`src/lib/blog/posts/${f}.tsx`, "utf8");
    assert.match(src, /listPriceCents\(s\.id\)/, f);
    assert.match(src, /LIST_PRICE_SOURCE/, f);
    assert.match(src, /What is the MSRP of a One Piece/, f);
  }
});
