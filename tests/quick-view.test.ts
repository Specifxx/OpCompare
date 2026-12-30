// The card QuickView's payload and the card page's phone buy path
// (src/lib/quick-view.ts, GET /api/card/[slug], CardQuickLink, CardTopBuy,
// CardStickyBuyBar): the board's ranking, every market, tagged links, and the
// wiring rules (provider in the layout, no session, links everywhere).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { CardDetail, OfferRow } from "../src/lib/data";
import { cardDisplayName, cheapestBuyRow, cheapestPaidRow, isPreRelease, marketRows, paidAlternativeRow, quickViewHistory, quickViewPayload, QUICKVIEW_ROWS } from "../src/lib/quick-view";
import { planBasket } from "../src/lib/basket";

const ROOT = path.resolve(__dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8");

const offer = (o: Partial<OfferRow> & Pick<OfferRow, "source" | "market" | "priceCents">): OfferRow => ({
  currency: { US: "USD", AU: "AUD", UK: "GBP", SG: "SGD", CA: "CAD", EU: "EUR" }[o.market] ?? "USD",
  url: `https://shop.example/${o.source}`,
  inStock: true,
  condition: null,
  shippingCents: null,
  updatedAt: "2026-10-03T00:00:00.000Z",
  ...o,
});

function card(offers: OfferRow[], over: Partial<CardDetail> = {}): CardDetail {
  return {
    id: 453506,
    slug: "shanks-op01-120-parallel",
    name: "Shanks",
    tcgName: "Shanks (Parallel)",
    number: "OP01-120",
    rarity: "SEC",
    variant: "Parallel",
    printing: "alt",
    colors: ["Red"],
    cardType: "Character",
    cost: 10,
    power: 12000,
    counter: null,
    life: null,
    attribute: "Slash",
    subtypes: ["Red-Haired Pirates"],
    effect: "Long effect text that the popup never needs.",
    finish: null,
    hasImage: true,
    tcgplayerUrl: "https://www.tcgplayer.com/product/453506",
    marketUsd: 9999,
    change7d: 4.2,
    change30d: null,
    set: { id: 1, slug: "romance-dawn", code: "OP01", name: "Romance Dawn", kind: "booster", releasedOn: "2022-12-02", cardCount: 121, sealedCount: 4 },
    offers,
    ...over,
  };
}

test("marketRows: in stock, the market's own currency, cheapest by delivered total (the board's rule)", () => {
  const rows = marketRows(
    [
      offer({ source: "store:a", market: "AU", priceCents: 900 }),
      offer({ source: "store:b", market: "AU", priceCents: 700, inStock: false }),
      offer({ source: "store:c", market: "AU", priceCents: 500, currency: "USD" }),
      offer({ source: "ebay", market: "AU", priceCents: 800, shippingCents: 900 }),
      offer({ source: "store:d", market: "US", priceCents: 100 }),
    ],
    "AU",
  );
  // Mobile test report, 2026-12-02, BUG-05: eBay's $8.00 + $9.00 postage ($17.00 delivered) now ranks below store:a's $9.00.
  assert.deepEqual(rows.map((r) => r.source), ["store:a", "ebay"]);
});

test("the payload covers all six markets, top rows only, with tagged links and per-market eBay searches", () => {
  const offers = [
    ...Array.from({ length: 8 }, (_, i) => offer({ source: `store:s${i}`, market: "US", priceCents: 1000 + i * 10 })),
    offer({ source: "tcgplayer", market: "US", priceCents: 950, url: "https://www.tcgplayer.com/product/453506" }),
    offer({ source: "ebay", market: "UK", priceCents: 4000, url: "https://www.ebay.co.uk/itm/123", shippingCents: 250 }),
  ];
  const p = quickViewPayload(card(offers), "2026-10-03");
  assert.deepEqual(Object.keys(p.markets).sort(), ["AU", "CA", "EU", "SG", "UK", "US"]);
  const us = p.markets.US;
  assert.equal(us.count, 9);
  assert.equal(us.rows.length, QUICKVIEW_ROWS);
  assert.equal(us.rows[0].source, "tcgplayer");
  assert.equal(us.rows[0].label, "TCGplayer");
  assert.match(us.rows[0].href, /partner\.tcgplayer\.com\/c\/[^?]*\?.*sharedid=oc-tcgplayer-card/);
  assert.equal(us.rows[1].href, "https://shop.example/store:s0?utm_source=opcompare&utm_medium=referral&utm_campaign=card", "a store's own URL, with only our utm_source");
  assert.equal(us.pinned, 1);
  assert.equal(us.ebayRow, false);
  const uk = p.markets.UK;
  assert.equal(uk.ebayRow, true);
  assert.equal(uk.rows[0].retailer, "ebay_uk");
  assert.equal(uk.rows[0].postage, "+ £2.50 postage · ≈ £42.50 delivered");
  assert.match(uk.rows[0].href, /campid=/);
  assert.equal(new URL(p.markets.AU.ebaySearch).hostname, "www.ebay.com.au");
  assert.equal(new URL(p.markets.EU.ebaySearch).hostname, "www.ebay.es");
  assert.match(new URL(p.markets.AU.ebaySearch).searchParams.get("customid") ?? "", /^oc-au-quickview-search$/);
  assert.equal(new URL(p.markets.AU.ebaySearch).searchParams.get("_nkw"), "One Piece Shanks OP01-120 Parallel");
  assert.equal(p.markets.AU.count, 0);
  assert.match(p.tcgHref, /partner\.tcgplayer\.com\/c\/[^?]*\?u=/);
  assert.equal(p.preRelease, false);
});

test("the payload is small: no card text, no stale or out-of-stock rows", () => {
  const offers = Array.from({ length: 40 }, (_, i) => offer({ source: `store:s${i}`, market: (["US", "AU", "UK", "SG", "CA", "EU"] as const)[i % 6], priceCents: 500 + i }));
  const p = quickViewPayload(card([...offers, offer({ source: "store:gone", market: "US", priceCents: 1, inStock: false })]));
  const json = JSON.stringify(p);
  assert.ok(!json.includes("Long effect text"));
  assert.ok(!json.includes("store:gone"));
  assert.ok(json.length < 16_000, `payload ${json.length} B`);
});

test("stale fallback (owner, 2026-12-02): the payload carries the last-known eBay and TCGplayer prices, never as live rows", () => {
  const old = "2026-09-30T00:00:00.000Z";
  const p = quickViewPayload(
    card([
      offer({ source: "store:a", market: "US", priceCents: 900 }),
      offer({ source: "ebay", market: "US", priceCents: 50, inStock: false, stale: true, updatedAt: old }),
      offer({ source: "tcgplayer", market: "US", priceCents: 60, inStock: false, stale: true, updatedAt: old }),
      offer({ source: "store:gone", market: "US", priceCents: 1, inStock: false }),
    ]),
    "2026-10-03",
  );
  const us = p.markets.US;
  assert.deepEqual(us.rows.map((r) => r.source), ["store:a"], "only the live row is a buy row");
  assert.deepEqual(us.stale?.map((r) => [r.source, r.stale]), [["ebay", true], ["tcgplayer", true]], "cheapest first, marked stale");
  assert.equal(us.stale?.[0].updatedAt, old, "the last-checked time rides along");
  assert.equal(us.rows[0].source, "store:a", "the stale rows can never be the cheapest");
  assert.equal(us.ebayRow, false);
  // A live row of the same source wins: no stale slot for it.
  const live = quickViewPayload(
    card([offer({ source: "ebay", market: "US", priceCents: 50 }), offer({ source: "ebay", market: "US", priceCents: 40, inStock: false, stale: true, updatedAt: old })]),
    "2026-10-03",
  ).markets.US;
  assert.equal(live.stale, undefined);
});

test("pre-release: a set dated after today", () => {
  assert.equal(isPreRelease("2026-11-07", "2026-10-03"), true);
  assert.equal(isPreRelease("2026-10-03", "2026-10-03"), false);
  assert.equal(isPreRelease(null, "2026-10-03"), false);
  const p = quickViewPayload(card([], { set: { id: 9, slug: "op-14", code: "OP14", name: "Next", kind: "booster", releasedOn: "2026-11-07", cardCount: 0, sealedCount: 0 } }), "2026-10-03");
  assert.equal(p.preRelease, true);
});

test("cheapestBuyRow is the board's cheapest STORE row: eBay and Amazon are never the card page's Cheapest", () => {
  const offers = [offer({ source: "store:a", market: "CA", priceCents: 1200 }), offer({ source: "ebay_us", market: "CA", priceCents: 1100 })];
  const best = cheapestBuyRow(offers, "CA", "/card/x");
  assert.equal(best?.source, "store:a");
  assert.equal(best?.ebay, false);
  assert.equal(cheapestBuyRow([offer({ source: "ebay_us", market: "CA", priceCents: 1100 })], "CA", "/card/x"), null, "eBay alone: no Cheapest box");
  assert.equal(cheapestBuyRow([offer({ source: "tcgplayer", market: "CA", priceCents: 900, stale: true }), offer({ source: "store:a", market: "CA", priceCents: 1200 })], "CA", "/card/x")?.source, "store:a", "a stale row is never the cheapest");
  // eBay cheaper than the store: it is the paid line under the box, at its real price, never the box itself.
  const alt = paidAlternativeRow([offer({ source: "store:a", market: "CA", priceCents: 1200 }), offer({ source: "ebay_us", market: "CA", priceCents: 1150, url: "https://www.ebay.com/itm/1" })], "CA", "/card/x");
  assert.equal(alt?.row.ebay, true);
  assert.equal(cheapestBuyRow(offers, "SG", "/card/x"), null);
  assert.equal(cardDisplayName({ name: "Shanks", variant: "Parallel", number: "OP01-120" }), "Shanks (Parallel) OP01-120");
});

test("paidAlternativeRow: the cheapest paid row within 20% when a non-paying store is cheapest, never otherwise", () => {
  const tcg = (priceCents: number) => offer({ source: "tcgplayer", market: "US", priceCents, url: "https://www.tcgplayer.com/product/1" });
  const store = (priceCents: number) => offer({ source: "store:a", market: "US", priceCents });
  const alt = paidAlternativeRow([store(1000), tcg(1080)], "US", "/card/x");
  assert.equal(alt?.row.source, "tcgplayer");
  assert.equal(alt?.pctMore, 8);
  assert.match(alt?.row.href ?? "", /partner\.tcgplayer\.com\/c\/[^?]*\?u=/);
  assert.equal(paidAlternativeRow([store(1000), tcg(1201)], "US", "/card/x"), null, "past the band");
  assert.equal(paidAlternativeRow([tcg(900), store(1000)], "US", "/card/x"), null, "the cheapest already pays");
  assert.equal(paidAlternativeRow([store(1000)], "US", "/card/x"), null, "nothing paid in the market");
  // item 2 (2026-11-17): an eBay listing within 8% of the unpaid cheapest is the one named, even beside a cheaper TCGplayer row
  const ebay = (priceCents: number) => offer({ source: "ebay", market: "US", priceCents, url: "https://www.ebay.com/itm/1" });
  const named = paidAlternativeRow([store(1000), tcg(1020), ebay(1070)], "US", "/card/x");
  assert.equal(named?.row.ebay, true);
  assert.equal(named?.pctMore, 7);
  assert.equal(paidAlternativeRow([store(1000), tcg(1020), ebay(1090)], "US", "/card/x")?.row.source, "tcgplayer", "eBay past 8%: the cheapest paid row, as before");
  const top = read("src/components/CardTopBuy.tsx");
  assert.match(top, /data-surface="card_top_alt"/);
  assert.match(top, />Paid link</);
});

test("Best Basket links: TCGplayer through Impact, stores with only our utm_source", () => {
  const post = (cents: number) => () => ({ cents, label: "Standard", tracked: true, basis: "measured" as const, free: false, upTo: false });
  const { plan } = planBasket(
    [
      { cardId: "1", name: "A", slug: "a", qty: 1, listings: [{ retailer: "tcgplayer", priceCents: 100, url: "https://www.tcgplayer.com/product/1" }] },
      { cardId: "2", name: "B", slug: "b", qty: 1, listings: [{ retailer: "x", priceCents: 200, url: "https://x.example/p/b" }] },
    ],
    { tcgplayer: { name: "TCGplayer", postage: post(100) }, x: { name: "X", postage: post(100) } },
    { loc: "/tools/best-basket" },
  );
  const urls = plan.stores.flatMap((s) => s.lines.map((l) => l.url));
  assert.ok(urls.some((u) => /partner\.tcgplayer\.com\/c\/[^?]*\?u=/.test(u)), urls.join(" "));
  assert.ok(urls.some((u) => u.startsWith("https://x.example/p/b?utm_source=opcompare&")), urls.join(" "));
});

test("wiring: the provider sits in the root layout, which still reads no session", () => {
  const layout = read("src/app/layout.tsx");
  assert.match(layout, /<QuickViewProvider providers=\{enabledProviders\(\)\}>/);
  assert.doesNotMatch(layout, /getCurrentUser|cookies\(\)/);
  const provider = read("src/components/QuickViewProvider.tsx");
  assert.doesNotMatch(provider, /useMe|\/api\/me|document\.cookie/);
  assert.match(provider, /history\.pushState/);
  assert.match(read("src/app/api/card/[slug]/route.ts"), /getCardDetail/);
});

test("wiring: the card tile opens QuickView on a plain click and keeps the card page as its href", () => {
  // RiftCompare's CardTile (design track): its own click handler, with the drag
  // and modifier-key guards, instead of a CardQuickLink wrapper.
  const tile = read("src/components/CardTileClient.tsx");
  assert.match(tile, /href=\{`\/card\/\$\{card\.slug\}`\}/);
  assert.match(tile, /e\.metaKey \|\| e\.ctrlKey \|\| e\.shiftKey \|\| e\.altKey \|\| e\.button !== 0/);
  assert.match(tile, /qv\.open\(card\.slug/);
});

test("wiring: every card surface this track owns links through CardQuickLink", () => {
  for (const f of [
    "src/components/MoverList.tsx",
    "src/app/price-guide/page.tsx",
    "src/app/sets/[slug]/page.tsx",
    "src/app/cards/all/page.tsx",
    "src/app/colors/[color]/page.tsx",
    // /leaders rows open each Leader's own page (tools track); its card links are CardQuickLinks.
    "src/app/leaders/[slug]/page.tsx",
    "src/components/BoxEvCalculator.tsx",
    "src/components/blog/ArticleView.tsx",
    "src/components/blog/BlogBits.tsx",
  ]) {
    const src = read(f);
    assert.match(src, /<CardQuickLink/, f);
    assert.doesNotMatch(src, /href=\{`\/card\/\$\{/, `${f} still has a plain /card/ link`);
  }
});

test("outbound links on the card page carry affiliate tagging and the click attributes", () => {
  const page = read("src/app/card/[slug]/page.tsx");
  assert.doesNotMatch(page, /href=\{card\.tcgplayerUrl\}/, "the card-details TCGplayer link goes through affiliateUrl");
  for (const f of ["src/components/TcgMarketPrice.tsx", "src/components/CardTopBuy.tsx", "src/components/CardStickyBuyBar.tsx", "src/components/QuickView.tsx", "src/components/EbayBuyCta.tsx", "src/app/price-guide/GuideBuyLinks.tsx"] ) {
    const src = read(f);
    const anchors = src.match(/<a\s[^>]*target="_blank"[^>]*>/gs) ?? [];
    assert.ok(anchors.length > 0, f);
    for (const a of anchors) {
      assert.match(a, /rel=\{outboundRel\(\)\}/, `${f}: ${a.slice(0, 60)}`);
      assert.match(a, /data-retailer=/, f);
      assert.match(a, /data-page=/, f);
    }
  }
  // The card page's two ad banners are gone (2026-11-13): one InlineAds block per page.
  assert.ok(!fs.existsSync(path.join(process.cwd(), "src/components/EbayCardBanner.tsx")));
  assert.ok(!fs.existsSync(path.join(process.cwd(), "src/components/TcgplayerBanner.tsx")));
});

test("quickViewHistory: the free week, no-data days dropped", () => {
  const h = [
    { day: "2026-06-01", marketUsd: 100, lowUsd: 90 },
    { day: "2026-07-05", marketUsd: 110, lowUsd: null },
    { day: "2026-07-06", marketUsd: null, lowUsd: null },
    { day: "2026-10-02", marketUsd: null, lowUsd: 95 },
  ];
  assert.deepEqual(quickViewHistory(h, "2026-10-03").map((p) => p.day), ["2026-10-02"]);
  assert.deepEqual(quickViewHistory(h, "2026-10-03", 90).map((p) => p.day), ["2026-07-05", "2026-10-02"]);
  assert.deepEqual(quickViewHistory(h, "2026-10-03", 1).map((p) => p.day), ["2026-10-02"]);
  assert.deepEqual(quickViewHistory([], "2026-10-03"), []);
});

test("the payload carries the trimmed history, and none when the loader gave none", () => {
  const c = card([]);
  assert.deepEqual(quickViewPayload(c, "2026-10-03").history, []);
  const p = quickViewPayload(c, "2026-10-03", [
    { day: "2025-01-01", marketUsd: 1, lowUsd: 1 },
    { day: "2026-10-01", marketUsd: 9999, lowUsd: 9000 },
  ]);
  assert.deepEqual(p.history, [{ day: "2026-10-01", marketUsd: 9999, lowUsd: 9000 }]);
  assert.match(read("src/app/api/card/[slug]/route.ts"), /getProductHistory/);
});

test("card search opens a card hit in the QuickView; the card page's banners are gone", () => {
  const search = read("src/components/CardSearch.tsx");
  // Each card row is a CardQuickLink; Enter clicks the row's own anchor, so a
  // card hit opens QuickView whenever the provider is mounted.
  assert.match(search, /<CardQuickLink slug=\{h\.slug\}/);
  assert.match(search, /querySelector\("a"\)/);
  // A mouse click must reach CardQuickLink's onClick: closing a list in the
  // CAPTURE phase unmounts it first and the browser follows the href instead.
  for (const f of ["src/components/CardSearch.tsx", "src/components/RecentlyViewed.tsx", "src/components/Watchlist.tsx"]) {
    assert.doesNotMatch(read(f), /onClickCapture/, `${f} closes in the capture phase`);
  }
  // The ISR card page no longer draws the house TCGplayer or eBay banners (2026-11-13).
  assert.doesNotMatch(read("src/app/card/[slug]/page.tsx"), /tcgBanner|ebayBanner|BannerHref/);
  assert.doesNotMatch(read("src/components/card/CardMarket.tsx"), /TcgplayerBanner|EbayCardBanner/);
});

test("the popup pins the board's eBay and TCGplayer rows above cheaper stores, the cheaper of the two first (OP-2, 2026-11-10; owner 2026-11-17)", () => {
  const offers = [
    ...Array.from({ length: 6 }, (_, i) => offer({ source: `store:s${i}`, market: "US", priceCents: 500 + i * 10 })),
    offer({ source: "tcgplayer", market: "US", priceCents: 950, url: "https://www.tcgplayer.com/product/453506" }),
    offer({ source: "ebay", market: "US", priceCents: 1200, url: "https://www.ebay.com/itm/123" }),
  ];
  const us = quickViewPayload(card(offers), "2026-10-03").markets.US;
  assert.deepEqual(us.rows.map((r) => r.source), ["ebay", "tcgplayer", "store:s0", "store:s1", "store:s2"]);
  assert.equal(us.pinned, 2);
  assert.equal(us.rows.length, QUICKVIEW_ROWS);
  assert.equal(us.count, 8);
});

test("cheapestPaidRow (the buy bar test's paid arm): the cheapest eBay or TCGplayer row, any gap, only when the cheapest pays nothing", () => {
  const tcg = (priceCents: number) => offer({ source: "tcgplayer", market: "US", priceCents, url: "https://www.tcgplayer.com/product/1" });
  const store = (priceCents: number) => offer({ source: "store:a", market: "US", priceCents });
  assert.equal(cheapestPaidRow([store(1000), tcg(1500)], "US", "/card/x")?.source, "tcgplayer", "past the 20% band still counts");
  assert.equal(cheapestPaidRow([tcg(900), store(1000)], "US", "/card/x"), null, "the cheapest already pays");
  assert.equal(cheapestPaidRow([store(1000)], "US", "/card/x"), null, "nothing paid in the market");
});
