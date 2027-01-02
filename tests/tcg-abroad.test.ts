import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import React, { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PriceBoardView } from "../src/components/PriceBoardView";
import { boardModel } from "../src/lib/board-model";
import type { Country } from "../src/lib/country";
import type { OfferRow } from "../src/lib/data";

// The components compile to React.createElement under tsx (tsconfig jsx: preserve).
(globalThis as unknown as { React: typeof React }).React = React;

// TCGplayer for visitors outside the US (owner, 2026-12-28: "TCG Player does ship to Australia ... It should be in the price rows"): a US$
// row above eBay's on both pages and in both quick views, with "check shipping at checkout", and never more than a row.
const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const offer = (source: string, priceCents: number, currency = "AUD", market: Country = "AU"): OfferRow =>
  ({ source, market, priceCents, currency, url: source === "ebay" ? "https://www.ebay.com.au/itm/1" : "https://shop.example/p", inStock: true, condition: null, shippingCents: null, updatedAt: new Date().toISOString() }) as unknown as OfferRow;
const board = (offers: OfferRow[], country: Country = "AU", marketUsd: number | null = 100) =>
  renderToStaticMarkup(
    createElement(PriceBoardView, {
      model: boardModel(offers, country, { page: "sealed", ebayQuery: "x" }), productId: 1, country, page: "sealed", now: Date.now(), slug: "s", name: "Box",
      tcgRef: { marketUsd, href: "https://www.tcgplayer.com/product/1", url: "https://www.tcgplayer.com/product/1" },
      thirdRow: createElement("li", null, "THIRD"),
    }),
  );
const order = (html: string, ...xs: string[]) => {
  const at = xs.map((x) => html.indexOf(x));
  assert.ok(at.every((i) => i >= 0), `${xs} at ${at}`);
  assert.deepEqual(at, [...at].sort((a, b) => a - b), `${xs} at ${at}`);
};

test("the board: TCGplayer in US$, then eBay, then the third row, then the stores", () => {
  const live = board([offer("ebay", 20000), offer("store:a", 15000), offer("store:b", 16000)]);
  order(live, "US$ market price · check shipping at checkout", "US$1.00", "View deal", "THIRD");
  assert.ok(live.lastIndexOf("View deal") > live.indexOf("THIRD"), "the stores follow");
  const none = board([offer("store:a", 15000)]);
  order(none, "check shipping at checkout", "Check on eBay", "THIRD");
  for (const h of [live, none]) assert.equal(h.split("THIRD").length, 2, "the third row is drawn once");
});

test("the TCGplayer row is not ranked: no mark, no place in the count, and none of it in the US", () => {
  const h = board([offer("ebay", 20000), offer("store:a", 15000)]);
  const row = h.slice(h.indexOf("US$ market price") - 900, h.indexOf("View deal", h.indexOf("US$ market price")));
  assert.doesNotMatch(row, /Best price|>Cheapest</);
  assert.match(h, />\(<!-- -->?2|\(2\)/, "two listings, not three");
  assert.doesNotMatch(board([offer("ebay", 20000, "USD", "US")], "US"), /check shipping at checkout/);
  assert.doesNotMatch(board([offer("ebay", 20000)], "AU", null), /check shipping at checkout/, "no price, no invented row");
});

test("every surface passes the price, and only for display", () => {
  assert.match(read("src/app/sealed/[slug]/page.tsx"), /tcgRef=\{\{ marketUsd: s\.marketUsd/);
  assert.match(read("src/app/card/[slug]/page.tsx"), /tcgRef=\{\{ marketUsd: card\.marketUsd/);
  assert.match(read("src/components/QuickView.tsx"), /US\$ market price · check shipping at checkout/);
  const s = read("src/components/SealedQuickView.tsx");
  assert.match(s, /US\$ market price · check shipping at checkout/);
  assert.match(s, /const head = \[/, "the three lead");
  assert.match(s, /const best = headlineOffer\(listings\)/, "the best price reads the listings only");
  assert.doesNotMatch(read("src/lib/board-model.ts"), /tcgRef/);
});
