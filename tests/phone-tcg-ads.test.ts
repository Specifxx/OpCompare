import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// The phone TCGplayer strip (owner, 2026-12-08): under the rails' width, the in-page mounts show sealed TCGplayer picks, most popular first.
const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const code = (p: string) => readFileSync(join(ROOT, p), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const item = (i: number) => ({ id: `s${i}`, slug: `sealed-${i}`, name: `Box ${i}`, imageUrl: `https://img/${i}.jpg`, tcgplayerUrl: `https://www.tcgplayer.com/product/${i}`, marketUsd: 1000 * i });

test("the strip keeps the rails' order (most popular first), up to eight, tagged tcg_phone, and none under two", async () => {
  const { phoneTcgTiles, PHONE_TCG_MAX } = await import("../src/components/InlineAds");
  const tiles = phoneTcgTiles([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(item) as never);
  assert.equal(tiles.length, PHONE_TCG_MAX);
  assert.deepEqual(tiles.map((t) => t.card), [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `sealed-${i}`));
  assert.match(tiles[0].href, /tcg_phone/);
  assert.equal(tiles[0].retailer, "tcgplayer_phone");
  assert.deepEqual(phoneTcgTiles([item(1)] as never), []);
});

test("it shows only where the rails do not, is TCGplayer only, labelled, sponsored and never floats", async () => {
  const { PHONE_TCG_ON } = await import("../src/components/InlineAds");
  const { GUTTER_MIN } = await import("../src/components/GutterAds");
  assert.equal(PHONE_TCG_ON, (await import("../src/lib/traffic-gate")).ADS_ON);
  const s = code("src/components/InlineAds.tsx");
  const strip = s.slice(s.indexOf("function PhoneTcgAds"));
  assert.ok(strip.includes(`min-[${GUTTER_MIN}px]:hidden`), "the CSS hand-over is the rails' own width");
  assert.match(strip, /min-width: \$\{GUTTER_MIN\}px/);
  assert.match(strip, /loadSealed\(\)/, "the rails' sealed picks, one shared request");
  assert.match(strip, />Ad<\/span>/);
  assert.match(strip, /rel=\{outboundRel\(\)\}/);
  assert.match(strip, /data-surface="phone_tcg_ads"/);
  assert.match(strip, /height: PHONE_TCG_H/, "height reserved (CLS 0)");
  assert.doesNotMatch(strip, /amazon|ebay|\bfixed\b|sticky/i);
  assert.match(s, /if \(!INLINE_ADS_ON\) return PHONE_TCG_ON \? <PhoneTcgAds/);
});

test("phones see the strip at the top, in the first screen, not below the content (owner, 2026-12-10)", async () => {
  const s = code("src/components/PhoneTopAd.tsx");
  assert.match(s, /PHONE_TOP_ON: boolean = false && ADS_ON;/, "the top banner ad is gone for good (owner, 2026-12-21)");
  assert.match(s, /md:hidden/, "phones only; the lower strip takes over from md");
  assert.match(s, /height: PHONE_TOP_H/, "height reserved (CLS 0)");
  assert.match(s, /loadSealed\(\)/);
  assert.match(s, />Ad<\/span>/);
  assert.match(s, /rel=\{outboundRel\(\)\}/);
  assert.doesNotMatch(s, /amazon|ebay|\bfixed\b|sticky/i);
  const strip = code("src/components/InlineAds.tsx");
  assert.ok(strip.slice(strip.indexOf("function PhoneTcgAds")).includes("max-md:hidden"), "the lower strip starts at md");
  const layout = code("src/app/layout.tsx");
  assert.ok(layout.indexOf("<PhoneTopAd />") > -1 && layout.indexOf("<PhoneTopAd />") < layout.indexOf("{children}"), "above the page");
  const { phoneTopTiles } = await import("../src/components/PhoneTopAd");
  const item = (i: number) => ({ id: `i${i}`, slug: `s${i}`, name: `Box ${i}`, imageUrl: i === 2 ? "" : `https://img/${i}.jpg`, marketUsd: 10 * i, tcgplayerUrl: `https://www.tcgplayer.com/product/${i}` });
  const t = phoneTopTiles([1, 2, 3, 4].map(item) as never);
  assert.deepEqual(t.map((x) => x.name), ["Box 1", "Box 3", "Box 4"]);
  assert.match(t[1].href, /product%2F3|product\/3/);
  assert.match(t[1].href, /tcg_phone_top/);
});
