import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { priceApiFrom } from "../src/lib/price-api";
import { shopLowsOf } from "../src/lib/shop-lows";

// The free price file (competitor scan, 2026-11-08): never eBay (lib/shop-lows.ts), never lastKnown, absolute links.
const none = { US: {}, AU: {}, UK: {}, SG: {}, CA: {}, EU: {} };

test("prices.json lists each priced card and sealed product with its market prices and links", () => {
  const api = priceApiFrom(
    [
      { id: 1, slug: "luffy-op01-001", name: "Luffy", number: "OP01-001", printing: "Alt Art" },
      { id: 2, slug: "unpriced", name: "Unpriced", number: null, printing: "Normal" },
    ],
    [{ id: 9, slug: "op01-box", name: "OP01 Booster Box" }],
    { ...none, US: { 1: 1250, 9: 14999 }, AU: { 1: 2100 } },
    new Date("2026-11-08T00:00:00Z"),
    "https://example.com",
    "Example",
  );
  assert.equal(api.products.length, 2);
  assert.deepEqual(api.products[0].prices, { US: { cents: 1250, url: "https://example.com/card/luffy-op01-001" }, AU: { cents: 2100, url: "https://example.com/card/luffy-op01-001" } });
  assert.equal(api.products[1].prices.US.url, "https://example.com/sealed/op01-box");
  assert.equal(api.currency.AU, "AUD");
  assert.match(api.licence, /visible link/);
});

test("prices.json never reads the last known price and is open to every origin, held at least six hours", () => {
  const lib = fs.readFileSync("src/lib/price-api.ts", "utf8").replace(/\/\/.*$/gm, "");
  assert.ok(!new RegExp("last" + "Known").test(lib));
  const route = fs.readFileSync("src/app/prices.json/route.ts", "utf8");
  assert.match(route, /export const revalidate = 21600;/);
  assert.match(route, /Access-Control-Allow-Origin/);
});

test("shop lows never take an eBay, TCGplayer or Amazon row, a sold-out one or one past its time", () => {
  const now = new Date("2026-12-28T00:00:00Z");
  const old = new Date("2026-12-20T00:00:00Z");
  const row = (productId: number, source: string, priceCents: number, over: object = {}) => ({ productId, source, market: "AU", priceCents, inStock: true, updatedAt: now, ...over });
  const lows = shopLowsOf(
    [
      row(1, "ebay", 500), row(1, "store:a", 900), row(1, "store:b", 800), row(1, "store:c", 100, { inStock: false }), row(1, "store:d", 200, { updatedAt: old }),
      row(2, "ebay", 700), row(2, "ebay_us", 600),
      row(3, "tcgplayer", 300, { market: "US" }), row(3, "store:a", 400, { market: "US" }),
      row(4, "tcgplayer", 300, { market: "US" }), row(4, "amazon", 200, { market: "US" }),
    ],
    now.getTime() - 72 * 3_600_000,
  );
  assert.deepEqual(lows, { ...none, AU: { 1: 800 }, US: { 3: 400 } });
});

test("prices.json reads the shop lows, not the catalogue's low, which can be eBay's", () => {
  const lib = fs.readFileSync("src/lib/price-api.ts", "utf8").replace(/\/\/.*$/gm, "");
  assert.ok(!/\.low\b/.test(lib));
  assert.match(fs.readFileSync("src/app/prices.json/route.ts", "utf8"), /getShopLows\(\)/);
});
