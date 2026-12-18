import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { boxShelf } from "../src/components/home/home-data";
import { HB1_BOOT, HB1_EVENT, HB1_KEY } from "../src/lib/home-box-test";
import type { Catalog, SealedLite } from "../src/lib/data";

// hb1, the box-first home A/B (owner, 2026-12-17; lib/home-box-test.ts, DECISIONS.md).
const read = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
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

test("the boot script has no coin since 18 Dec: it labels every home visit \"all\" and marks <html data-hb>", () => {
  assert.ok(HB1_BOOT.includes("(au|uk|ca|eu|sg)"), "every region home counts as a home");
  assert.ok(!HB1_BOOT.includes("Math.random"));
  assert.ok(HB1_BOOT.includes('"all"'));
  assert.match(HB1_BOOT, /data-hb/);
  assert.ok(HB1_BOOT.includes(JSON.stringify(HB1_KEY)));
  assert.equal(HB1_EVENT, "op_hb1");
});

test("wiring: boot in the layout, shelf above the cards, CSS shows it to everyone, buy clicks counted", () => {
  assert.match(read("src/app/layout.tsx"), /__html: HB1_BOOT/);
  const page = read("src/app/page.tsx");
  assert.ok(page.indexOf("<HomeBoxFirst") < page.indexOf("<HomePopularCards"));
  const region = read("src/components/home/RegionHome.tsx");
  assert.ok(region.indexOf("<HomeBoxFirst items={data.boxShelf} lockCountry={region} />") > 0 && region.indexOf("<HomeBoxFirst") < region.indexOf("<HomePopularCards"), "the region homes carry it too");
  const css = read("src/app/globals.css");
  assert.match(css, /\.hb-slot \{\s*display: block;/);
  assert.match(css, /\n\[data-home-sealed\] \{\s*display: none;/);
  assert.match(read("src/components/home/HomeSealedShelf.tsx"), /data-home-sealed/);
  assert.match(read("src/components/ConsentGatedAnalytics.tsx"), /hb1Click\(props\.paid === true\)/);
});
