import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { caseBuyFor, pickCases } from "../src/lib/case-buy";
import type { SealedLite } from "../src/lib/data";

// "Buy the case" (owner, 2026-12-31) above a booster box's price rows, on its page and in its quick view.
const NOW = Date.parse("2026-12-31T00:00:00Z");
const s = (id: number, name: string, kind: string, setId: number, marketUsd: number | null) => ({ id, slug: `s${id}`, name, kind, setId, marketUsd, tcgplayerUrl: `https://t.test/${id}` }) as unknown as SealedLite;
const box = s(1, "The Dominance of God Booster Box", "Booster Box", 18, 20000);
const kase = s(2, "The Dominance of God Booster Box Case", "Booster Case", 18, 182911);
const top = (u: number) => ({ url: "https://www.ebay.com/itm/1", priceCents: 170000, currency: "USD", u });

test("the same set's case, a fresh stored eBay listing, and no box count the title does not state", () => {
  const c = caseBuyFor(box, [box, kase, s(3, "Other Booster Box Case", "Booster Case", 17, 9)], { "2": { US: top(NOW), UK: top(NOW - 100 * 3_600_000) } }, NOW)!;
  assert.equal(c.id, 2);
  assert.deepEqual(c.tcg, { url: "https://t.test/2", cents: 182911 });
  assert.deepEqual(Object.keys(c.ebay), ["US"]);
  assert.equal(c.perBox, null);
  assert.equal(caseBuyFor(kase, [box, kase], {}, NOW), null);
  assert.equal(caseBuyFor(box, [box], {}, NOW), null);
});

test("a set with two printings pairs each box with its own case, or none", () => {
  const w1 = s(5, "Romance Dawn - Booster Box Case (Wave 1 - Blue)", "Booster Case", 1, null), w2 = s(6, "Romance Dawn - Booster Box Case (Wave 2 - White)", "Booster Case", 1, null);
  assert.equal(caseBuyFor(s(4, "Romance Dawn - Booster Box (Wave 2 - White)", "Booster Box", 1, 1), [w1, w2], {}, NOW)?.id, 6);
  assert.equal(caseBuyFor(s(4, "Romance Dawn - Booster Box", "Booster Box", 1, 1), [w1, w2], {}, NOW), null);
});

test("on the page and in the quick view, under the history and above the rows; TCGplayer first; a tagged ad for everyone", () => {
  const read = (f: string) => readFileSync(f, "utf8");
  const page = read("src/app/sealed/[slug]/page.tsx"), quick = read("src/components/SealedQuickView.tsx"), block = read("src/components/CaseBuy.tsx");
  assert.ok(page.indexOf("<ProductHistoryChart ") < page.indexOf("<CaseBuy ") && page.indexOf("<CaseBuy ") < page.indexOf("<PriceBoard"));
  assert.ok(quick.indexOf("<ProductHistoryChart ") < quick.indexOf("<CaseBuy ") && quick.indexOf("<CaseBuy ") < quick.indexOf(">Price comparison<"));
  assert.match(block, /data-ad="case-buy" data-tier="case"/);
  assert.match(block, /rel: outboundRel\(\)/);
  assert.ok(block.indexOf("<span>TCGplayer") < block.indexOf("<span>eBay"));
  assert.doesNotMatch(block, /bx-only|amazon|className="[^"]*fixed/i);
});

test("the cases to push: sealed cases with a price, the US$600+ ones first, then what most stores have; none past US$4,000", () => {
  const c = (id: number, kind: string, marketUsd: number | null, stores: number, setId = 1) => ({ ...s(id, `C${id}`, kind, setId, marketUsd), stores: { US: stores } }) as unknown as SealedLite;
  const all = [c(1, "Booster Case", 40000, 9), c(2, "Booster Case", 90000, 1), c(3, "Display Case", 64000, 5), c(4, "Booster Case", 900000, 9), c(5, "Booster Case", null, 3), c(6, "Booster Box", 70000, 9), c(7, "Booster Case", 70000, 3, 2)];
  assert.deepEqual(pickCases(all, 9).map((x) => x.id), [3, 7, 2, 1]);
  assert.deepEqual(pickCases(all, 1, 2).map((x) => x.id), [7]);
});

test("the cases list and the set pages open with a shelf of cases", () => {
  const list = readFileSync("src/app/sealed/page.tsx", "utf8"), set = readFileSync("src/app/sets/[slug]/page.tsx", "utf8");
  assert.ok(list.indexOf("<CaseShelf ") > 0 && list.indexOf("<CaseShelf ") < list.indexOf("shown.map("));
  assert.match(set, /sealed products`\} \/>\s*<CaseShelf /);
});
