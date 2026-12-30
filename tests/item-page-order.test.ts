import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Owner, 2026-12-30: the item pages have the quick view's format. Left: photo and name, TCGplayer's listings, the alert. Right: eBay's
// listings, the price history, the price rows. No best-price box.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const inOrder = (s: string, words: string[]) => {
  let at = -1;
  for (const w of words) {
    const i = s.indexOf(w, at + 1);
    assert.ok(i > at, `${w} comes next`);
    at = i;
  }
};

test("the layout: listings and photo on the left; eBay, history, rows on the right; a phone reads them in one column", () => {
  const s = read("src/components/ItemLayout.tsx");
  inOrder(s, ['data-item="head"', 'data-item="tcg"', 'data-item="actions"', 'data-item="ebay"', 'data-item="history"', 'data-item="rows"']);
});

test("every item page uses it", () => {
  for (const f of ["src/app/card/[slug]/page.tsx", "src/app/sealed/[slug]/page.tsx"]) {
    inOrder(read(f).slice(read(f).indexOf("<ItemLayout")), ["head={", "tcg={", "ebay={", "history={", "rows={"]);
  }
});

test("no best-price box on an item page", () => {
  for (const f of ["src/app/card/[slug]/page.tsx", "src/app/sealed/[slug]/page.tsx"]) assert.doesNotMatch(read(f), /TopBuy|SealedBuyHero|EbayTopButton|Cheapest · /);
  assert.doesNotMatch(read("src/components/card/CardMarket.tsx"), /Cheapest · /);
});
