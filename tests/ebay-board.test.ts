// eBay rows on the price board (src/lib/board.ts, components/PriceBoard.tsx,
// lib/stores.ts sourceLabel): never re-ranked, honest postage, EPN-tagged links.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { compareBoardRows, ebayJsonLdOffers, ebayRetailer, postageLine, retailerSubId } from "../src/lib/board";
import { affiliateUrl } from "../src/lib/affiliate";
import { sourceLabel } from "../src/lib/stores";
import { SOURCE_RE } from "../src/lib/inbox-rules";

const row = (source: string, priceCents: number, shippingCents: number | null = null) => ({ source, priceCents, shippingCents });

test("rows rank by delivered total; eBay is never moved up or down for being eBay", () => {
  // Mobile test report, 2026-12-02, BUG-05: the list looked out of order — a cheaper-total row sat below a pricier-total one
  // because the rank was the item price. Delivered total first, item price breaks ties.
  const rows = [row("store:a", 1200), row("ebay", 1000, 900), row("store:b", 1100)].sort(compareBoardRows);
  assert.deepEqual(rows.map((r) => r.source), ["store:b", "store:a", "ebay"]);
  const tie = [row("ebay", 1000, 500), row("store:a", 1000, null), row("ebay_us", 1000, 0)].sort(compareBoardRows);
  assert.deepEqual(tie.map((r) => r.source), ["store:a", "ebay_us", "ebay"]);
});

test("postage: unknown is never 'delivered'", () => {
  assert.equal(postageLine(row("ebay", 1000, null), "UK"), "postage at checkout");
  assert.equal(postageLine(row("ebay", 1000, 0), "UK"), "free postage");
  assert.equal(postageLine(row("ebay", 1000, 250), "UK"), "+ £2.50 postage · ≈ £12.50 delivered");
  assert.equal(postageLine(row("ebay_us", 1370, null), "CA"), "ships from the US · postage at checkout");
  assert.equal(postageLine(row("store:a", 1000, null), "US"), "postage at checkout");
});

test("labels name the market's eBay; derived CA rows say eBay US", () => {
  assert.equal(sourceLabel("ebay", "US"), "eBay");
  assert.equal(sourceLabel("ebay", "AU"), "eBay Australia");
  assert.equal(sourceLabel("ebay", "UK"), "eBay UK");
  assert.equal(sourceLabel("ebay", "CA"), "eBay Canada");
  assert.equal(sourceLabel("ebay", "EU"), "eBay Spain");
  assert.equal(sourceLabel("ebay_us", "CA"), "eBay US");
  assert.equal(sourceLabel("tcgplayer"), "TCGplayer");
  assert.notEqual(sourceLabel("ebay"), "ebay");
  assert.match("ebay", SOURCE_RE);
  assert.match("ebay_us", SOURCE_RE);
});

test("links re-tag at render as oc-<mkt>-ebay-<page>-product", () => {
  const stored = "https://www.ebay.co.uk/itm/123?mkevt=1&mkcid=1&mkrid=710-53481-19255-0&campid=5339155912&customid=oc-uk-product&toolid=10001";
  const uk = new URL(affiliateUrl(stored, retailerSubId("ebay"), "card"));
  assert.equal(uk.searchParams.get("customid"), "oc-uk-ebay-card-product");
  assert.equal(uk.searchParams.get("campid"), "5339155912");
  const us = new URL(affiliateUrl("https://www.ebay.com/itm/9", retailerSubId("ebay"), "sealed"));
  assert.equal(us.searchParams.get("customid"), "oc-us-ebay-sealed-product");
  const ca = new URL(affiliateUrl("https://www.ebay.com/itm/9", retailerSubId("ebay_us"), "card"));
  assert.equal(ca.searchParams.get("customid"), "oc-us-ebay_us-card-product");
  assert.equal(ebayRetailer("ebay", "UK"), "ebay_uk");
  assert.equal(ebayRetailer("ebay_us", "CA"), "ebay_us");
});

test("the board: eBay button, basis line, search strip relabel, disclosure on first paint", () => {
  // The markup is PriceBoardView's; the rows are resolved in lib/board-model.ts.
  const src = fs.readFileSync(path.resolve(__dirname, "../src/components/PriceBoardView.tsx"), "utf8");
  const model = fs.readFileSync(path.resolve(__dirname, "../src/lib/board-model.ts"), "utf8");
  // eBay's row wears the stores' red button (owner, 2026-11-01: "blend in").
  assert.doesNotMatch(src, /isEbay \? "btn-ebay"/);
  assert.match(src, /Buy on eBay →/);
  assert.match(src, /Cheapest matching listing we found/);
  assert.match(src, /More listings on \$\{ebayLabel\(country\)\} →/);
  // Stores first, marketplaces below (owner, 2026-11-23 UX review, P1 10): the eBay search sits under the store rows.
  assert.match(src, /data-surface="ebay_fallback"[^>]*>\s*Search eBay →/);
  assert.ok(src.indexOf('data-retailer="ebay_no_listing"') > src.indexOf("{ordered.map("), "the eBay search sits below the store rows");
  assert.match(model, /isPaidLink\(o\.url\)/);
  assert.match(src, /\{o\.paid \? <span[^>]*>Paid link<\/span> : null\}/);
  assert.match(src, /eBay Partner Network affiliate/);
  const disc = src.indexOf("eBay Partner Network affiliate");
  const openDetails = src.lastIndexOf("<details", disc);
  assert.ok(openDetails < 0 || src.lastIndexOf("</details>", disc) > openDetails, "the EPN disclosure is never inside <details>");
  assert.match(src, /rel=\{outboundRel\(\)\}/);
});

test("the board leads with the stores, then eBay and TCGplayer (the cheaper first) under a Marketplaces · Ad line", () => {
  const src = fs.readFileSync(path.resolve(__dirname, "../src/components/PriceBoardView.tsx"), "utf8");
  assert.match(src, /const pins = pinnedOrder\(pinEbay, pinTcg\);/);
  assert.match(src, /const ordered = \[\.\.\.stores, \.\.\.pins\];/);
  assert.match(src, /o === pins\[0\] \? <Fragment key="market-head">\{marketHead\}<\/Fragment>/);
  assert.match(src, /Marketplaces <span[^>]*>Ad<\/span>/);
  assert.match(src, /const i = open\.indexOf\(o\);/);
  assert.doesNotMatch(src, /Shown ?first/i, "no wording about the order (owner, 2026-10-30)");
  assert.match(src, /% vs cheapest/);
  assert.doesNotMatch(src, /TCGplayer may not ship|approximate rate|Check on TCGplayer/, "no reference wording (owner, 2026-11-12)");
});

test("JSON-LD: eBay offers carry seller eBay, shipping only when known", () => {
  const ld = ebayJsonLdOffers([{ ...row("ebay", 1000, 250), url: "u" }, { ...row("ebay", 1100, null), url: "u" }, { ...row("store:a", 900), url: "u" }], "GBP", "GB");
  assert.equal(ld.length, 2);
  assert.deepEqual(ld[0].seller, { "@type": "Organization", name: "eBay" });
  assert.ok("shippingDetails" in ld[0]);
  assert.ok(!("shippingDetails" in ld[1]));
});

test("stale fallback (owner, 2026-12-02): a stale eBay or TCGplayer row is the board's stale slot, never a live row and never sold out", async () => {
  const { boardModel } = await import("../src/lib/board-model");
  const offer = (source: string, priceCents: number, inStock: boolean, stale = false) => ({
    source, market: "US", priceCents, currency: "USD", url: `https://s.test/${source}`, inStock, condition: null, shippingCents: null,
    updatedAt: "2026-10-03T00:00:00.000Z", ...(stale ? { stale: true as const } : {}),
  });
  const model = boardModel(
    [offer("store:a", 900, true), offer("ebay", 50, false, true), offer("tcgplayer", 60, false, true), offer("store:old", 100, false)],
    "US",
    { page: "card", ebayQuery: "One Piece Shanks" },
  );
  assert.deepEqual(model.rows.map((r) => r.source), ["store:a"], "only the live row is a price row");
  assert.deepEqual(model.stale.map((r) => [r.source, r.stale]), [["ebay", true], ["tcgplayer", true]], "cheapest first, one per marketplace source");
  assert.deepEqual(model.sold.map((r) => r.source), ["store:old"], "a stale marketplace row is not sold out");
  // And a live row of the same source wins over its stale twin: the stale slot stays empty.
  const live = boardModel([offer("store:a", 900, true), offer("ebay", 50, true), offer("ebay", 40, false, true)], "US", { page: "card", ebayQuery: "One Piece Shanks" });
  assert.deepEqual(live.rows.map((r) => r.source), ["ebay", "store:a"]);
  assert.deepEqual(live.stale, []);
});
