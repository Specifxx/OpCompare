import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mixStores } from "../src/lib/suggest-panel";

// Owner, 2026-12-30: "Why are we sending triple the buy clicks to TCGPlayer than eBay can we fix that pls - get more eBay ads more attention".
const read = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const before = (s: string, a: string, b: string) => assert.ok(s.includes(a) && s.includes(b) && s.indexOf(a) < s.indexOf(b), `${a} comes before ${b}`);

test("every eBay tile in the quick view and on the product page has a solid green button", () => {
  assert.match(read("src/components/QuickAds.tsx"), /#15803d[\s\S]*checkButtonLabel\("ebay"\)/);
});

test("TCGplayer comes first in the home page's ads and in Suggested for you, and the two take turns", () => {
  const home = read("src/components/HomeAdsKit.tsx");
  before(home, '["tcg", tcg]', '["ebay", ebay]');
  before(home, '<Case shop="tcg"', '<Case shop="ebay"');
  assert.deepEqual(mixStores([{ key: "t" }, { key: "t2" }], [{ key: "e" }]).map((x) => x.store), ["tcgplayer", "ebay", "tcgplayer"]);
});

test("side rails: eBay on the left with a solid button, TCGplayer on the right; the strip under the title takes turns, TCGplayer first", async () => {
  const rails = read("src/components/GutterAds.tsx");
  before(rails, 'side="left" shop="eBay"', 'side="right" shop="TCGplayer"');
  assert.match(rails, /View on eBay/);
  const { stripTiles } = await import("../src/components/TitleAds");
  const { dealPairs, ebayTurn } = await import("../src/components/ebay-turn");
  const item = (n: number) => ({ id: n, slug: `b${n}`, name: `Box ${n}`, imageUrl: `https://img/${n}.jpg`, marketUsd: 1000, tcgplayerUrl: `https://www.tcgplayer.com/product/${n}` });
  const held = [{ key: "b2", name: "Box 2", imageUrl: "", url: "https://www.ebay.com/itm/123456789012", priceCents: 900, currency: "USD", isCase: false, set: null }];
  assert.deepEqual(dealPairs([1, 2, 3, 4].map(item), held).map((s) => s.id), [1, 2, 3, 4], "eBay takes the one of a pair it has a listing for");
  const out = stripTiles([1, 2, 3, 4].map(item), held, "US");
  assert.deepEqual(out.map((t) => [t.shop, t.card]), [["TCGplayer", "b1"], ["eBay", "b2"], ["TCGplayer", "b3"], ["eBay", "b4"]]);
  assert.match(out[1].href, /\/itm\/123456789012.*title_us/);
  assert.match(out[1].price!, /9\.00/);
  const search = ebayTurn(item(3), held, "UK", "gutter");
  assert.equal(search.price, null, "no stored listing: a search with no price");
  assert.match(search.href, /ebay\.co\.uk\/sch\/.*One\+Piece\+Box\+3.*gutter_uk/);
});
