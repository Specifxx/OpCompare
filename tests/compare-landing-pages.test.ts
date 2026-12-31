import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COMPARE_PATH, compareDescription, compareHreflang, compareTitle } from "../src/lib/seo";
import { MARKETS } from "../src/lib/country";

const ALL_PATHS = [
  "/compare-one-piece-card-prices",
  "/au/compare-one-piece-card-prices",
  "/uk/compare-one-piece-card-prices",
  "/ca/compare-one-piece-card-prices",
  "/sg/compare-one-piece-card-prices",
  "/eu/compare-one-piece-card-prices",
];

test("compare paths: one per market, US region-less, no invented /us route", () => {
  assert.deepEqual(Object.keys(COMPARE_PATH).sort(), [...MARKETS].sort());
  assert.equal(COMPARE_PATH.US, "/compare-one-piece-card-prices");
  for (const m of MARKETS) {
    if (m === "US") continue;
    assert.equal(COMPARE_PATH[m], `/${m.toLowerCase()}/compare-one-piece-card-prices`);
  }
  assert.ok(!Object.values(COMPARE_PATH).some((p) => p.startsWith("/us/")), "no /us/... route exists on this site");
});

test("compare titles fit Google's ~60 character truncation at real store counts", () => {
  for (const m of MARKETS) {
    for (const n of [1, 12, 137, null]) {
      const t = compareTitle(m, n);
      assert.ok(t.length <= 60, `${m} n=${n}: "${t}" is ${t.length} chars`);
      assert.match(t, /Compare One Piece Card Prices/);
    }
  }
});

test("compare descriptions fit ~160 characters at real counts", () => {
  for (const m of MARKETS) {
    for (const [cards, stores] of [[7300, 137], [7300, 12], [null, null]] as const) {
      const d = compareDescription(m, cards, stores);
      assert.ok(d.length <= 160, `${m}: "${d}" is ${d.length} chars`);
      assert.match(d, /twice a day/);
    }
  }
});

test("compare hreflang is reciprocal: every market, x-default on the head page", () => {
  const langs = compareHreflang();
  assert.equal(langs["x-default"], "https://opcompare.app/compare-one-piece-card-prices");
  for (const p of ALL_PATHS) assert.ok(Object.values(langs).includes(`https://opcompare.app${p}`), `${p} missing from hreflang`);
  assert.equal(langs["en-US"], "https://opcompare.app/compare-one-piece-card-prices");
  assert.equal(langs["en"], "https://opcompare.app/compare-one-piece-card-prices");
  assert.equal(langs["en-AU"], "https://opcompare.app/au/compare-one-piece-card-prices");
  // EU fans out to the eurozone's largest English-reading audiences.
  assert.equal(langs["en-IE"], "https://opcompare.app/eu/compare-one-piece-card-prices");
  assert.equal(langs["en-DE"], "https://opcompare.app/eu/compare-one-piece-card-prices");
});

test("the sitemap lists all six compare pages", () => {
  const src = readFileSync(new URL("../src/lib/all-pages.ts", import.meta.url), "utf8");
  for (const p of ALL_PATHS) assert.ok(src.includes(`"${p}"`), `sitemap.ts does not list ${p}`);
});

test("every compare page exists and renders the shared component", () => {
  for (const p of ALL_PATHS) {
    const file = p === "/compare-one-piece-card-prices" ? "src/app/compare-one-piece-card-prices/page.tsx" : `src/app${p}/page.tsx`;
    const src = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
    assert.match(src, /CompareLandingPage/, `${file} does not use CompareLandingPage`);
    assert.match(src, /compareMetadata/, `${file} does not set compareMetadata`);
  }
  const body = readFileSync(new URL("../src/components/CompareLandingPage.tsx", import.meta.url), "utf8");
  assert.match(body, /faqLd/, "no FAQ JSON-LD");
  assert.match(body, /breadcrumbLd/, "no BreadcrumbList JSON-LD");
  assert.match(body, /itemListLd/, "no ItemList JSON-LD");
  assert.match(body, /twice a day/, "update frequency not stated");
  assert.doesNotMatch(body, /most-searched/, "must not claim most-searched");
});
