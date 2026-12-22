// The first sentence of the home and seasonal sale pages (src/lib/answer-lines.ts): price, store, country and day, store rows
// only, and only a price a second store backs up.
import { test } from "node:test";
import assert from "node:assert/strict";
import { backedOffer, dealsAnswer, spokenName, wantedAnswer } from "../src/lib/answer-lines";
import type { OfferRow } from "../src/lib/data";
import { preorderAnswer } from "../src/lib/preorders";

const row = (source: string, priceCents: number, over: Partial<OfferRow> = {}): OfferRow => ({
  source, market: "US", priceCents, currency: "USD", url: "https://x.example", inStock: true, condition: null, shippingCents: null,
  updatedAt: "2026-12-22T01:26:04.000Z", ...over,
});

test("the line says the box, the country, the day, the price and the store", () => {
  const box = spokenName("Extra Booster: One Piece Heroines Edition Vol.2 - Booster Box", "EB04");
  assert.equal(box, "EB04 One Piece Heroines Edition Vol.2 Booster Box");
  assert.equal(spokenName("The Dominance of God Booster Box", "OP18"), "OP18 The Dominance of God Booster Box");
  assert.equal(
    wantedAnswer(box, row("store:some-shop", 17499), "US"),
    "Cheapest EB04 One Piece Heroines Edition Vol.2 Booster Box in US stores on 22 December 2026: US$174.99 at some-shop.",
  );
});

test("a store is named only when a second one is near its price", () => {
  const cheap = row("store:a", 10000);
  assert.equal(backedOffer([cheap, row("store:b", 12000)], "US")?.source, "store:a");
  assert.equal(backedOffer([cheap], "US"), null, "one store");
  assert.equal(backedOffer([cheap, row("store:b", 12100)], "US"), null, "more than a fifth under everyone");
  assert.equal(backedOffer([cheap, row("store:a", 10500)], "US"), null, "the same store twice");
  assert.equal(backedOffer([cheap, row("ebay", 10100), row("tcgplayer", 10200)], "US"), null, "marketplaces back nothing up");
  assert.equal(backedOffer([cheap, row("store:b", 10100, { inStock: false }), row("store:c", 10100, { stale: true })], "US"), null, "sold out, stale");
  assert.equal(backedOffer([cheap, row("store:b", 10100, { market: "CA" })], "US"), null, "another country");
  assert.equal(backedOffer([row("ebay", 9000), cheap, row("store:b", 10100)], "US")?.source, "store:a", "never eBay");
});

test("a sale page opens with its deals; a shop's own full stop ends a sentence once", () => {
  const deals = [
    { name: "OP18 The Dominance of God Booster Box", offer: row("store:a", 14499), under: 6 },
    { name: "OP17 The World's Strongest Warriors Booster Box", offer: row("store:b", 19999, { updatedAt: "2026-12-21T20:01:00.000Z" }), under: 8 },
  ];
  assert.equal(
    dealsAnswer(deals, "US"),
    "Top deals in US stores on 21 December 2026: OP18 The Dominance of God Booster Box, US$144.99 at a, 6% under TCGplayer's market price; OP17 The World's Strongest Warriors Booster Box, US$199.99 at b, 8% under TCGplayer's market price.",
  );
  assert.match(dealsAnswer(deals.slice(0, 1), "US") ?? "", /^Top deal in US stores/);
  assert.equal(dealsAnswer([], "US"), null);
  assert.match(wantedAnswer("X", row("store:yumecards", 100, { market: "CA", currency: "CAD" }), "CA"), /at Yume Cards Inc\.$/);
  const summary = { checked: 9, taking: 2, box: { priceCents: 100, label: "Yume Cards Inc.", readAt: "2026-12-22T01:00:00.000Z" }, all: { listing: 2, taking: 2, markets: 1 } };
  assert.match(preorderAnswer({ label: "OP19", country: "CA", summary }), /at Yume Cards Inc\. OP Compare checks/);
});
