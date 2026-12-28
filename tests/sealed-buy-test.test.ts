import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SEALED_BUY_BOOT, SEALED_BUY_START, sealedBuyArm } from "../src/lib/sealed-buy-test";
import { sealedHeroRows } from "../src/lib/quick-view";
import type { OfferRow } from "../src/lib/data";

// The sealed page buy button test (2026-12-08, DECISIONS.md "The sealed buy button test").
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

const offer = (source: string, priceCents: number, url = `https://example.com/${source}`): OfferRow =>
  ({ source, market: "US", priceCents, currency: "USD", url, inStock: true, condition: null, shippingCents: 0, updatedAt: "2026-12-08T00:00:00Z" }) as unknown as OfferRow;

test("buy won (read 28 Dec): off a browser there is no arm; the boot script sets buy for everyone, never watch", () => {
  assert.equal(SEALED_BUY_START, Date.parse("2026-12-08T00:00:00Z"));
  assert.equal(sealedBuyArm(), null);
  assert.match(SEALED_BUY_BOOT, /var a="buy"/);
  assert.doesNotMatch(SEALED_BUY_BOOT, /"watch"|Math\.random/);
  assert.match(SEALED_BUY_BOOT, /setAttribute\("data-sb",a\)/);
});

test("the best is never an eBay listing; the paid option is a real paid row with its gap", () => {
  const isPaid = (h: string) => h.includes("ebay") || h.includes("tcgplayer");
  const rows = sealedHeroRows([offer("ebay", 9000), offer("store:shop", 10000), offer("tcgplayer", 11000)], "US", "/sealed/x", isPaid);
  assert.ok(rows);
  assert.equal(rows!.best.source, "store:shop");
  assert.ok(rows!.paid);
  assert.equal(rows!.paid!.row.ebay, true, "the cheapest paid row, here eBay");
  assert.equal(rows!.paid!.pctMore, 0, "never a negative gap: an eBay row is never called cheaper");
  const tcgBest = sealedHeroRows([offer("tcgplayer", 9000), offer("store:shop", 10000)], "US", "/sealed/x", isPaid);
  assert.equal(tcgBest!.best.source, "tcgplayer");
  assert.equal(tcgBest!.paid, null, "a paid best needs no second button");
  assert.equal(sealedHeroRows([offer("ebay", 9000)], "US", "/sealed/x", isPaid), null);
});

test("the page wires both arms with no layout shift, the Ad tag, and the click counter", () => {
  const page = read("src/app/sealed/[slug]/page.tsx");
  assert.match(page, /<SealedBuyBoot \/>/);
  assert.match(page, /sb-watch/);
  assert.match(page, /<SealedBuyHero /);
  const hero = read("src/components/SealedBuyHero.tsx");
  assert.match(hero, />Ad<\/span>/);
  assert.match(hero, /data-surface="sealed_hero_buy"/);
  const css = read("src/app/globals.css");
  assert.match(css, /html\[data-sb="buy"\] \.sb-buy \{\s*display: flex;/);
  assert.match(read("src/components/ConsentGatedAnalytics.tsx"), /sealedBuyClick\(a, props\.paid === true\)/);
});
