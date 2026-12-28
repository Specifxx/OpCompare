import test from "node:test";
import assert from "node:assert/strict";
import { boxShelf } from "../src/components/home/home-data";
import type { Catalog, SealedLite } from "../src/lib/data";

// The newest boxes, which the hero's hand is picked from (components/home/home-data.ts).
const none = { US: null, AU: null, UK: null, CA: null, SG: null, EU: null } as unknown as SealedLite["low"];
const zero = { US: 0, AU: 0, UK: 0, CA: 0, SG: 0, EU: 0 } as unknown as SealedLite["stores"];
const item = (slug: string, kind: string, releasedOn: string | null, presale = false, priced = true): SealedLite => ({
  id: slug.length, slug, name: slug, setId: null, kind, packCount: 24, imageUrl: null, releasedOn,
  presale, marketUsd: priced ? 10000 : null, low: none, stores: zero, change7d: null, tcgplayerUrl: "",
});
const cat = { setById: new Map() } as unknown as Catalog;

test("the shelf is boxes and cases only: pre-orders first, then sets newest first, the case before its box", () => {
  const got = boxShelf(cat, [
    item("old-box", "Booster Box", "2024-01-01"),
    item("new-case", "Booster Case", "2026-11-01"),
    item("new-box", "Booster Box", "2026-11-01"),
    item("new-pack", "Booster Pack", "2026-11-01"),
    item("new-promo", "Promo Pack", "2026-12-01"),
    item("pre-box", "Booster Box", "2027-02-01", true),
    item("unpriced-box", "Booster Box", "2026-12-01", false, false),
  ]).map((x) => x.s.slug);
  assert.deepEqual(got, ["pre-box", "new-case", "new-box", "old-box"]);
});

test("at most eight tiles", () => {
  const many = Array.from({ length: 12 }, (_, i) => item(`box-${i}`, "Booster Box", `2026-0${(i % 9) + 1}-01`));
  assert.equal(boxShelf(cat, many).length, 8);
});
