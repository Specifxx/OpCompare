// Owner, 2026-12-25: "you can only buy it in USD and it ships to Australia. We should keep the USD there. Like we should indicate it
// like in the native currency." TCGplayer charges US$ everywhere, so its ads and its reference rows say US$ in every market. This
// replaces the 2026-12-10 rule (converted, marked ≈).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AD_USD_NOTE, adPriceUsd } from "../src/lib/fx";
import { sealedRailTiles } from "../src/components/GutterAds";
import { phoneTcgTiles } from "../src/components/InlineAds";
import { phoneTopTiles } from "../src/components/PhoneTopAd";

const s = { id: 1, slug: "a", name: "A", imageUrl: "https://img/a.jpg", marketUsd: 10000, tcgplayerUrl: "https://www.tcgplayer.com/product/1" };

test("TCGplayer's ad price is US$ in every market, never converted", () => {
  assert.equal(adPriceUsd(12345), "US$123.45");
  for (const c of ["US", "AU", "UK", "CA", "EU", "SG"] as const) {
    assert.equal(sealedRailTiles([s], c)[0].price, "US$100.00", c);
    assert.equal(phoneTcgTiles([s, { ...s, id: 2 }], c)[0].price, "US$100.00", c);
    assert.equal(phoneTopTiles([s, { ...s, id: 2 }], c)[0].price, "US$100.00", c);
  }
  assert.match(AD_USD_NOTE, /US\$/);
});

test("the TCGplayer row and its cart line stay in US$ on the card page and in the quick view", () => {
  for (const f of ["TcgMarketPrice", "QuickView", "PriceBoardView"]) {
    const src = readFileSync(`src/components/${f}.tsx`, "utf8");
    assert.ok(!src.includes("usdCentsToCountry"), f);
  }
});
