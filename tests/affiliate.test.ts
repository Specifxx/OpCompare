import { test } from "node:test";
import assert from "node:assert/strict";
import { affiliateUrl, cardEbayQuery, ebaySearchUrl, ebaySoldUrl, isPaidLink, onePieceEbayQuery } from "../src/lib/affiliate";

test("eBay searches are tagged with our campaign and an oc- custom id", () => {
  const u = new URL(ebaySearchUrl("AU", "One Piece Shanks OP01-120", "card-board"));
  assert.equal(u.hostname, "www.ebay.com.au");
  assert.equal(u.searchParams.get("mkevt"), "1");
  assert.ok(u.searchParams.get("campid"));
  assert.match(u.searchParams.get("customid") ?? "", /^oc-au-card-board-search$/);
});

test("Singapore reroutes to ebay.com and still reports as oc-sg", () => {
  const u = new URL(ebaySearchUrl("SG", "One Piece Nami"));
  assert.equal(u.hostname, "www.ebay.com");
  assert.match(u.searchParams.get("customid") ?? "", /^oc-sg/);
});

test("One Piece appears in an eBay query exactly once", () => {
  assert.equal(onePieceEbayQuery("Shanks, OP01-120"), "One Piece Shanks OP01-120");
  assert.equal(onePieceEbayQuery("One Piece Romance Dawn Booster Box"), "One Piece Romance Dawn Booster Box");
  assert.equal(cardEbayQuery({ name: "Shanks", number: "OP01-120", variant: "Parallel · Manga" }), "One Piece Shanks OP01-120 Parallel Manga");
});

test("TCGplayer links go through Impact with an oc- shared id; store links carry only our utm_source", () => {
  const t = affiliateUrl("https://www.tcgplayer.com/product/453506", "tcgplayer", "/card/x");
  assert.match(t, /partner\.tcgplayer\.com\/c\/[^?]*\?u=/);
  assert.match(t, /sharedid=oc-tcgplayer-card/);
  assert.equal(isPaidLink(t), true);
  assert.match(affiliateUrl("https://www.tcgplayer.com/product/453506", "tcgplayer", "/email-alert"), /^https:\/\/partner\.tcgplayer\.com\//, "an email keeps the direct Impact link");
  assert.equal(affiliateUrl("https://store.example/products/x", "store"), "https://store.example/products/x?utm_source=opcompare&utm_medium=referral&utm_campaign=home");
  assert.equal(isPaidLink("https://store.example/products/x"), false);
  assert.equal(isPaidLink("https://www.ebay.com/sch/i.html?_nkw=x"), true);
});

test("ebaySoldUrl: eBay's sold listings on the visitor's marketplace, tagged like any search (owner, 2026-12-07)", () => {
  const u = new URL(ebaySoldUrl("UK", "One Piece Portgas.D.Ace OP13-119 Super Alternate Art", "card-sold"));
  assert.equal(u.hostname, "www.ebay.co.uk");
  assert.equal(u.searchParams.get("LH_Sold"), "1");
  assert.equal(u.searchParams.get("LH_Complete"), "1", "eBay applies Sold only with Completed");
  assert.equal(u.searchParams.get("campid"), new URL(ebaySearchUrl("UK", "x")).searchParams.get("campid"));
  assert.equal(u.searchParams.get("mkevt"), "1");
  assert.match(u.searchParams.get("customid") ?? "", /^oc-uk-card-sold/);
});

test("the card page's eBay panel carries the two sold-sales links, labelled Ad, on single cards only", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/components/EbayCardPanelLive.tsx", import.meta.url), "utf8");
  assert.match(src, /\{showGraded && \(\s+<p[^>]*data-sold-links/);
  assert.match(src, /ebaySoldUrl\(country, query, `\$\{page\}-sold`\)/);
  assert.match(src, /ebaySoldUrl\(country, `\$\{query\} PSA`, `\$\{page\}-sold-graded`\)/);
  assert.equal((src.match(/rel=\{outboundRel\(\)\}/g) ?? []).length, 3, "the two sold links and the listings' own search");
  assert.match(src, />Ad<\/span>/);
});
