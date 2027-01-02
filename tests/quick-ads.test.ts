import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { QUICK_EBAY_MAX, QUICK_TCG_MAX, cardTcgAds, quickEbayListings, sealedTcgAds } from "../src/lib/quick-ads";
import type { CardLite, SealedLite } from "../src/lib/data";

// The quick views' order and their two ad blocks (owner, 2026-12-28): eBay at the very top of the right, TCGplayer under the photo, then the
// price history, then the price rows; "if they don't have TCG Player or eBay, that's fine. Just don't put it there".
const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const code = (p: string) => readFileSync(join(ROOT, p), "utf8").replace(/\{?\/\*[\s\S]*?\*\/\}?/g, "").replace(/^\s*\/\/.*$/gm, "");
const card = (id: number, o: Partial<CardLite> = {}) => ({ id, slug: `c-${id}`, name: `Card ${id}`, variant: null, number: `OP01-00${id}`, setId: 1, hasImage: true, marketUsd: 100 * id, low: {}, stores: {}, ...o }) as unknown as CardLite;
const sealed = (id: number, o: Partial<SealedLite> = {}) =>
  ({ id, slug: `s-${id}`, name: `Box ${id}`, setId: 1, kind: "Booster Box", imageUrl: `https://x/${id}_in_1000x1000.jpg`, releasedOn: null, presale: false, marketUsd: 1000 * id, low: {}, stores: {}, tcgplayerUrl: `https://www.tcgplayer.com/product/${id}`, ...o }) as unknown as SealedLite;

test("TCGplayer listings: this card first, then its own set's, only priced cards with a photo, in US$", () => {
  const a = cardTcgAds({ id: 2, setId: 1 }, [card(1), card(2), card(3), card(4, { setId: 9 }), card(5, { marketUsd: null }), card(6, { hasImage: false }), card(7), card(8), card(9)])!;
  assert.equal(a.tiles.length, QUICK_TCG_MAX);
  assert.equal(a.tiles[0].slug, "c-2");
  assert.equal(a.tiles[0].marketUsd, 200);
  for (const bad of ["c-4", "c-5", "c-6"]) assert.ok(!a.tiles.some((t) => t.slug === bad), bad);
  for (const h of [a.searchHref, ...a.tiles.map((t) => t.href)]) assert.match(decodeURIComponent(h), /tcgplayer_quickview|tcgplayer-quickview/);
});

test("TCGplayer listings: a sealed product leads its own set's; no price or photo, no tile; none at all, no block", () => {
  const a = sealedTcgAds(sealed(3), [sealed(1), sealed(2), sealed(3), sealed(4, { marketUsd: null })])!;
  assert.equal(a.tiles[0].slug, "s-3");
  assert.deepEqual(new Set(a.tiles.map((t) => t.slug)), new Set(["s-3", "s-1", "s-2"]));
  assert.equal(sealedTcgAds(sealed(3, { marketUsd: null }), []), null);
  assert.equal(cardTcgAds({ id: 1, setId: 1 }, [card(1, { marketUsd: null })]), null);
});

test("eBay listings are the stored panel's, eight a market, in the panel's order", () => {
  const l = (market: string, rank: number) => ({ market, rank, priceCents: 1, shippingCents: null, currency: "USD", url: `https://e/${rank}`, title: "t", imageUrl: null, u: 5 });
  const out = quickEbayListings([...Array.from({ length: 12 }, (_, i) => l("US", 11 - i)), l("AU", 0)]);
  assert.deepEqual(out.filter((x) => x.market === "US").map((x) => x.rank), Array.from({ length: QUICK_EBAY_MAX }, (_, i) => i));
  assert.equal(out.filter((x) => x.market === "AU").length, 1);
  assert.ok(out.every((x) => !("u" in x)));
});

test("both quick views: photo and TCGplayer on the left; eBay, then the history, then the price rows on the right", () => {
  for (const [f, rows] of [["src/components/QuickView.tsx", '<ol className="divide-y divide-ink-800">'], ["src/components/SealedQuickView.tsx", '<ul className="divide-y divide-ink-800">']] as const) {
    const s = code(f);
    const at = ["data-quickview-fullpage", "<QuickTcgListings", "<QuickEbayListings", "<ProductHistoryChart", rows].map((x) => s.indexOf(x));
    assert.ok(at.every((x) => x > 0), `${f} ${at}`);
    assert.deepEqual(at, [...at].sort((a, b) => a - b), f);
    assert.ok(s.indexOf("Cheapest price") < s.indexOf("<QuickTcgListings"), "the cheapest price is beside the name");
    // On a phone: photo, eBay, TCGplayer, history, rows.
    for (const o of ["order-1", "order-2", "order-3", "order-4", "order-5"]) assert.ok(s.includes(o), `${f} ${o}`);
    assert.match(s, /<QuickEbayShimmer \/>/, "the block's height is held while it loads");
  }
});

test("with nothing held, eBay shows searches and TCGplayer nothing; both are labelled, sponsored and tagged, and never carry Amazon", () => {
  const s = code("src/components/QuickAds.tsx");
  assert.match(s, /checkButtonLabel\("ebay"\)/);
  assert.match(s, /if \(!ads\?\.tiles\.length\) return null/);
  assert.doesNotMatch(s, /amazon/i);
  assert.equal((s.match(/Ad · live listings/g) ?? []).length, 2);
  for (const a of s.match(/<a\n?[\s\S]*?>\n/g) ?? []) assert.match(a, /rel=\{outboundRel\(\)\}/);
  assert.match(s, /money\(t\.marketUsd, "US"\)/);
});

test("the quick-view routes read stored data only", () => {
  for (const f of ["src/app/api/card/[slug]/route.ts", "src/app/api/sealed/[slug]/route.ts"]) {
    const s = code(f);
    assert.match(s, /getEbayPanel/);
    assert.doesNotMatch(s, /api\.ebay|fetch\(/);
  }
});
