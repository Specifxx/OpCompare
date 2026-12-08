import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

const sealed = (slug: string, o: { market?: number | null; img?: string | null; presale?: boolean } = {}) =>
  ({
    id: slug.length,
    slug,
    name: slug,
    setId: null,
    kind: "booster-box",
    packCount: null,
    imageUrl: o.img === undefined ? `https://img/${slug}.jpg` : o.img,
    releasedOn: null,
    presale: o.presale ?? false,
    marketUsd: o.market === undefined ? 10000 : o.market,
    low: {},
    stores: { US: 1 },
    change7d: null,
    tcgplayerUrl: `https://www.tcgplayer.com/product/${slug}`,
  }) as never;

test("the TCGplayer rails show sealed products buyable on TCGplayer today, with a photo", async () => {
  const { railSealed } = await import("../src/lib/rail-sealed");
  const out = railSealed([sealed("a"), sealed("b", { market: null }), sealed("c", { img: null }), sealed("d", { presale: true })]);
  assert.deepEqual(out.map((s) => s.slug), ["a"]);
  assert.equal(railSealed(Array.from({ length: 20 }, (_, i) => sealed(`x${i}`))).length, 10);
});

test("both rails start with the most popular: dealt alternately, five a side", async () => {
  const { splitSides } = await import("../src/components/GutterAds");
  assert.deepEqual(splitSides([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), { left: [1, 3, 5, 7, 9], right: [2, 4, 6, 8, 10] });
  assert.deepEqual(splitSides([1, 2, 3]), { left: [1, 3], right: [2] });
});

test("the rails read sealed products, not the chase cards, and keep their tag", async () => {
  const s = read("src/components/GutterAds.tsx");
  assert.match(s, /\/api\/rail-sealed/);
  assert.doesNotMatch(s, /\/api\/chase|from "\.\/InlineAds"/);
  const { sealedRailTiles } = await import("../src/components/GutterAds");
  const [t] = sealedRailTiles([{ id: 1, slug: "a", name: "A", imageUrl: "https://img/a.jpg", marketUsd: 12345, tcgplayerUrl: "https://www.tcgplayer.com/product/1" }]);
  assert.equal(t.retailer, "tcgplayer_gutter");
  assert.match(t.price, /123\.45/);
  assert.match(read("src/app/api/rail-sealed/route.ts"), /railSealed\(/);
});

test("strict popularity: views and buy clicks only, the value order breaks ties (owner, 2026-12-08)", () => {
  const s = read("src/lib/rail-sealed.ts");
  assert.match(s, /demandOf\(/);
  assert.match(s, /views \+ clicks \* CLICK_WEIGHT/);
  assert.match(s, /\.sort\(\(a, b\) => b\.p - a\.p\)/);
});
