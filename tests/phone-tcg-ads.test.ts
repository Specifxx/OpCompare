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
  assert.equal(PHONE_TCG_ON, true);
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
