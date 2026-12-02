import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { rankSealed } from "../src/lib/home-demand";
import type { SealedLite } from "../src/lib/data";

// The front pages' sealed row (merch, 2026-11-29; DECISIONS.md "A ranked sealed row on the front pages again").
const read = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const none = { US: null, AU: null, UK: null, CA: null, SG: null, EU: null } as unknown as SealedLite["low"];
const zero = { US: 0, AU: 0, UK: 0, CA: 0, SG: 0, EU: 0 } as unknown as SealedLite["stores"];
const box = (slug: string, marketUsd: number, us: number): SealedLite => ({
  id: slug.length, slug, name: slug, setId: null, kind: "Booster Box", packCount: 24, imageUrl: null, releasedOn: "2026-01-01",
  presale: false, marketUsd, low: { ...none, US: marketUsd }, stores: { ...zero, US: us }, change7d: null, tcgplayerUrl: "",
});

test("sealed ranks by this site's own views and buy clicks: a clicked box beats a dearer, more viewed one", () => {
  // Real slugs from data/demand.json; the click weight (20 a click) lifts the box buyers act on.
  const ranked = rankSealed([
    box("zzz-no-demand-booster-box", 30000, 5),
    box("the-dominance-of-god-booster-box", 20000, 5),
    box("extra-booster-one-piece-heroines-edition-vol-2-booster-box", 15000, 5),
  ]).map((s) => s.slug);
  assert.ok(ranked.indexOf("extra-booster-one-piece-heroines-edition-vol-2-booster-box") < ranked.indexOf("zzz-no-demand-booster-box"), ranked.join());
});

test("the row is four products, never pre-orders or promo packs, under the cards", () => {
  const src = read("src/components/home/home-data.ts");
  assert.match(src, /export function sealedShelf\([^)]*limit = 4\)/);
  assert.match(src, /!s\.presale/);
  assert.doesNotMatch(src, /SHELF_KINDS = \[[^\]]*Promo Pack/);
  assert.match(src, /rankSealed\(pool\)/);
});
