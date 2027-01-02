// Amazon, eBay and TCGplayer share one green button, a store's is grey (owner, 2027-01-02), and the quick views carry a real "See full page" button.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8");

test("one green button for the three, one grey for stores, white ink fixed in both themes", () => {
  const css = read("src/app/globals.css");
  assert.match(css, /\.btn-buy \{\s*@apply btn bg-\[#15803d\] text-\[#ffffff\]/);
  assert.match(css, /\.btn-store \{\s*@apply btn border border-ink-600 bg-ink-700 text-white/);
  assert.doesNotMatch(css, /\.btn-(amazon|tcg|ebay)\b/);
});

test("the Amazon row wears the green button, keeps rel and tracking", () => {
  const src = read("src/components/AmazonLiveSlot.tsx");
  assert.match(src, /btn-buy/);
  assert.doesNotMatch(src, /btn-primary|btn-amazon|btn-ghost/);
  assert.match(src, /rel=\{AMAZON_REL\}/);
  assert.match(src, /data-retailer/);
});

test("both quick views have a prominent See full page button (#226 reverted)", () => {
  for (const f of ["src/components/QuickView.tsx", "src/components/SealedQuickView.tsx"]) {
    const src = read(f);
    assert.match(src, /data-quickview-fullpage className="btn-primary[^"]*min-h-12 w-full/, f);
    assert.match(src, /See full page: price history and details/, f);
  }
});
