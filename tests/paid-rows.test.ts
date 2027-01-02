// Owner, 2026-11-12: "we just want eBay and TCGplayer as the paid links at the top". Source guards: fail the build if an
// unpriced Amazon row comes back.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(new URL(`../src/components/${f}`, import.meta.url), "utf8");

test("Amazon always has its row: a price only from its API, else \"Check on Amazon\" (owner, 2027-01-02)", () => {
  assert.match(read("AmazonLiveSlot.tsx"), /checkButtonLabel\("amazon"\)/);
  assert.doesNotMatch(read("AmazonCheck.tsx"), /:hidden/);
  assert.doesNotMatch(read("AmazonLiveSlot.tsx"), /Check Amazon|Also check on Amazon/);
  assert.match(read("SealedQuickView.tsx"), /amazon/);
});

test("Fetch TCG is a paid row (owner, 2026-12-14), not pinned since 2027-01-02 (FETCH_PINNED): Ad tag, referral link, never Cheapest", () => {
  const s = read("PriceBoardView.tsx");
  const m = s.match(/function fetchRowLis[\s\S]*$/);
  assert.ok(m);
  assert.match(m[0], />Ad</);
  assert.match(m[0], /affiliateUrl\(r\.url, "fetchtcg"/);
  assert.match(m[0], /FETCH_PINNED \? "board_pinned" : "board_row"/);
  assert.doesNotMatch(m[0], /BestPriceTag|>Cheapest</);
  assert.match(s, /o === pins\[pins\.length - 1\] \? fetchLis : \[\]/);
  assert.match(s, /fetchBefore\.get\(at\)/);
  const q = read("QuickView.tsx");
  assert.match(q, /ebaySlot, amazonRow, \.\.\.\(FETCH_PINNED \? fetchHere\.map\(fetchLi\)/);
  assert.match(q, /affiliateUrl\(r\.url, "fetchtcg"/);
});
