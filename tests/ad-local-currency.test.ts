// Owner, 2026-12-10: "the TCG banner ad prices are in usd but must change [with the] region switch". TCGplayer's ad tiles (rails,
// phone strips, inline block, chase strip) show the visitor's own currency, converted from TCGplayer's US$ (lib/fx.ts), marked ≈.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { adPriceFromUsd, convertUsdCents } from "../src/lib/fx";
import { sealedRailTiles } from "../src/components/GutterAds";
import { phoneTcgTiles } from "../src/components/InlineAds";
import { phoneTopTiles } from "../src/components/PhoneTopAd";

const s = { id: 1, slug: "a", name: "A", imageUrl: "https://img/a.jpg", marketUsd: 10000, tcgplayerUrl: "https://www.tcgplayer.com/product/1" };

test("the US sees TCGplayer's own US$ price", () => {
  assert.equal(adPriceFromUsd(12345, "US"), "US$123.45");
  assert.equal(sealedRailTiles([s], "US")[0].price, "US$100.00");
});

test("every other market sees its own currency, converted and marked ≈", () => {
  const want: Record<string, string> = { AU: "A$", UK: "£", CA: "C$", EU: "€", SG: "S$" };
  for (const [c, sym] of Object.entries(want)) {
    const p = adPriceFromUsd(10000, c);
    assert.ok(p.startsWith(`≈${sym}`), `${c}: ${p}`);
  }
  assert.equal(adPriceFromUsd(10000, "AU"), `≈A$${(convertUsdCents(10000, "AUD") / 100).toFixed(2)}`);
  assert.ok(sealedRailTiles([s], "AU")[0].price.startsWith("≈A$"));
  assert.ok(phoneTcgTiles([s, { ...s, id: 2 }], "UK")[0].price.startsWith("≈£"));
  assert.ok(phoneTopTiles([s, { ...s, id: 2 }], "CA")[0].price.startsWith("≈C$"));
});

test("an unknown market falls back to US$, never a crash", () => {
  assert.equal(adPriceFromUsd(100, "ZZ"), "US$1.00");
});

test("no TCGplayer ad says its prices are in US$ any more", () => {
  for (const f of ["InlineAds", "GutterAds", "PhoneDockAds", "PhoneTopAd", "TcgplayerChaseStrip"]) {
    const src = readFileSync(`src/components/${f}.tsx`, "utf8");
    assert.ok(!/prices in US\$|Prices in US\$|· US\$</.test(src), f);
  }
});
