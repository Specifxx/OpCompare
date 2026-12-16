// Owner, 2026-11-12: "we just want eBay and TCGplayer as the paid links at the top". Source guards: fail the build if an
// unpriced Amazon row comes back.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (f: string) => readFileSync(new URL(`../src/components/${f}`, import.meta.url), "utf8");

test("Amazon draws a row only with a real price", () => {
  assert.match(read("AmazonLiveSlot.tsx"), /if \(!live\) return null;/);
  assert.match(read("AmazonCheck.tsx"), /:not\(:has\(\[data-amazon-priced\]\)\)\]:hidden/);
  assert.doesNotMatch(read("AmazonLiveSlot.tsx"), /Check Amazon|Also check on Amazon/);
  assert.doesNotMatch(read("SealedQuickView.tsx"), /data-amazon-row/);
});

test("Fetch TCG is a paid row (owner, 2026-12-14), unpinned until it earns (2026-12-16, FETCH_PINNED): Ad tag, referral link, never Cheapest", () => {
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
  assert.match(q, /tcgSlot,\n[\s\S]{0,200}FETCH_PINNED \? fetchHere\.map\(fetchLi\)/);
  assert.match(q, /affiliateUrl\(r\.url, "fetchtcg"/);
});
