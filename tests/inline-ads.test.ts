import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8");
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const tile = (i: number, withListing = true) => ({
  id: i,
  slug: `c${i}`,
  name: `Card ${i}`,
  number: null,
  variant: null,
  marketUsd: 100 - i,
  imageUrl: `https://img/${i}.jpg`,
  listings: withListing ? { US: { url: `https://www.ebay.com/itm/${i}`, imageUrl: `https://i.ebayimg.com/${i}.jpg`, priceCents: 1000 + i, shippingCents: 0, currency: "USD" } } : {},
});

test("each banner takes up to four tiles of its own, and a side with fewer than two is empty", async () => {
  const { inlineTiles } = await import("../src/components/InlineAds");
  const many = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => tile(i));
  const r = inlineTiles(many as never, "US");
  assert.equal(r.ebay.length, 4);
  assert.equal(r.tcg.length, 4);
  assert.equal(r.ebay[0].retailer, "ebay_inline");
  assert.equal(r.tcg[0].retailer, "tcgplayer_inline");
  // No live eBay listing in this market: eBay searches are not tiles, TCGplayer's banner keeps its own.
  const none = inlineTiles(many as never, "UK");
  assert.equal(none.ebay.length, 0);
  assert.equal(none.tcg.length, 4);
  assert.deepEqual(inlineTiles([tile(1)] as never, "UK"), { ebay: [], tcg: [] }, "fewer than two tiles show none");
});

test("the block is eBay and TCGplayer only, labelled, sponsored, browser only", () => {
  const s = code("src/components/InlineAds.tsx");
  assert.match(s, /^"use client";/);
  assert.match(s, /data-ad-placement="inline-ads"/, "the phone dock yields to it");
  assert.doesNotMatch(s, /data-adfree/, "members see the block too");
  assert.match(s, />Ad<\/span>/);
  assert.match(s, /data-surface="inline_ads"/);
  assert.match(s, /outboundRel\(\)/);
  assert.doesNotMatch(s, /amazon|fetch ?tcg|\bfixed\b|sticky/i, "no Amazon, no Fetch, nothing floating");
  assert.ok(s.indexOf('brand="eBay"') < s.indexOf('brand="TCGplayer"'), "two separate banners, eBay first");
  assert.match(s, /height: BANNER_H/, "height reserved (CLS 0)");
  assert.match(s, /fetch\("\/api\/chase"\)/);
});

test("the side rails and the small strips are gone; the phone dock stays", () => {
  assert.ok(!fs.existsSync(path.join(ROOT, "src/components/SideRails.tsx")));
  assert.ok(!fs.existsSync(path.join(ROOT, "src/components/MiniChaseAds.tsx")));
  assert.match(read("src/app/layout.tsx"), /<PhoneDockAds \/>/);
  assert.doesNotMatch(read("src/app/globals.css"), /rail-scroll|side-rail/);
  for (const f of ["src/components/QuickView.tsx", "src/components/SealedQuickView.tsx"]) assert.doesNotMatch(code(f), /MiniChaseAds|InlineAds/, `${f}: no ad in a quick view`);
});

test("one block per page, in the right place, never on an article", async () => {
  const once = (f: string) => assert.equal(code(f).match(/<InlineAds\b/g)?.length, 1, f);
  for (const f of ["src/app/page.tsx", "src/app/card/[slug]/page.tsx", "src/app/sealed/[slug]/page.tsx"]) once(f);
  // The lists carry it under their title since 2026-12-30 (TitleAds; tests/phone-tcg-ads.test.ts).
  for (const f of ["src/app/page.tsx", "src/app/card/[slug]/page.tsx", "src/app/sealed/[slug]/page.tsx", "src/app/sealed/page.tsx", "src/app/sets/page.tsx", "src/app/sets/[slug]/page.tsx", "src/app/browse/page.tsx", "src/app/price-guide/page.tsx", "src/app/movers/page.tsx", "src/app/market/page.tsx"]) {
    assert.doesNotMatch(code(f), /<(EbayChase|EbayPicks|MiniChaseAds)\b/, `${f}: the old strips are replaced`);
  }
  assert.doesNotMatch(code("src/components/blog/ArticleView.tsx"), /<InlineAds\b/, "no new block on articles");
  const card = read("src/app/card/[slug]/page.tsx");
  assert.ok(card.indexOf("<InlineAds") > card.indexOf("<MarketTiles"), "below the card page's prices (2026-11-19, core-update quality pass)");
  const sealed = read("src/app/sealed/[slug]/page.tsx");
  assert.ok(sealed.indexOf("<InlineAds") > sealed.indexOf("<PriceBoard"), "below the sealed page's price board");
  const layout = read("src/app/layout.tsx");
  assert.ok(layout.indexOf("<FooterAds />") > layout.indexOf("{children}"), "the zone that places the block follows the page's content");
  const { footerMiniAllowed } = await import("../src/components/FooterMiniChase");
  for (const p of ["/", "/au", "/card/x", "/sealed/x", "/sets/x", "/browse", "/blog/x", "/guides/x", "/admin"]) assert.equal(footerMiniAllowed(p), false, p);
  for (const p of ["/trade", "/tools/best-basket"]) assert.equal(footerMiniAllowed(p), true, p);
});

test("the old footer leaderboards are gone: the footer zone holds only the one InlineAds block", () => {
  const src = code("src/components/AffiliateAds.tsx");
  assert.doesNotMatch(src, /AdBox|ebay_search|tcgplayer_footer|ebaySearchUrl|affiliateUrl/, "no eBay or TCGplayer leaderboard box in the footer zone");
  assert.match(src, /<FooterMiniChase\b/, "the zone still places the block on pages that do not mount it");
  assert.match(src, /BANNER_FREE/, "the policy and trust pages stay ad-free");
  assert.match(src, /data-ad-placement="footer"/, "the footer zone still places the block");
});
