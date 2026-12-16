// Owner, 2026-12-05: "MAKE SURE EVERY SINGLE WEBSITE HAS EBAY/AMAZON/TCGPLAYER ROWS AT THE TOP". The quick view draws its paid
// rows (eBay, then TCGplayer) in the one price list, above the stores, styled as store rows: no Sponsored box and no block of
// links below the stores.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const qv = readFileSync(join(process.cwd(), "src/components/QuickView.tsx"), "utf8");

test("the quick view has no Sponsored box", () => {
  assert.doesNotMatch(qv, /aria-label="Sponsored/);
  assert.doesNotMatch(qv, /stale marketplace rows[\s\S]{0,40}below/i);
});

test("the eBay and TCGplayer slots come before the store rows in the same list", () => {
  const list = qv.indexOf("<ol className=\"divide-y divide-ink-800\">");
  const ebay = qv.indexOf("const ebaySlot =");
  const tcg = qv.indexOf("const tcgSlot =");
  const stores = qv.indexOf("...m.rows.flatMap((r, i) => [...fetchAt(i), i < pinnedN ? null : renderRow(r, i)])");
  assert.ok(list > 0 && ebay > list && tcg > ebay && stores > tcg, "eBay, then TCGplayer, then the stores, in one list");
  assert.ok(qv.indexOf("</ol>") > stores, "the list closes after the store rows");
  assert.ok(qv.indexOf('data-surface="ebay_fallback"') < qv.indexOf("</ol>"), "the eBay search row is inside the list");
});
