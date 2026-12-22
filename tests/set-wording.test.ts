// "op18 booster pack" (2026-12-15): the set code searchers type leads sealed titles and H1s, the OP18 page's released
// title is no longer doubled, the dated answer line uses store rows only, and the homepage keeps a "Just out" link.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cheapestStoreOffer, sealedHeading, sealedTitle, searchCode } from "../src/lib/set-wording";
import { justReleasedPages } from "../src/lib/preorders";
import type { OfferRow } from "../src/lib/data";

test("searchCode reads the codes people type, and not promo codes", () => {
  assert.deepEqual(searchCode("OP18"), { plain: "OP18", hyphen: "OP-18" });
  assert.deepEqual(searchCode("EB05"), { plain: "EB05", hyphen: "EB-05" });
  assert.deepEqual(searchCode("PRB02"), { plain: "PRB02", hyphen: "PRB-02" });
  assert.equal(searchCode("OP18 RE"), null);
  assert.equal(searchCode(null), null);
});

test("sealedHeading puts the code in front once, whatever the name's spelling", () => {
  assert.equal(sealedHeading("The Dominance of God Booster Pack", "OP18"), "OP18 The Dominance of God Booster Pack");
  assert.equal(sealedHeading("OP-18 The Dominance of God Booster Box", "OP18"), "OP-18 The Dominance of God Booster Box");
  assert.equal(sealedHeading("Heroines Gift Collection", null), "Heroines Gift Collection");
});

test("sealedTitle carries the code and stays within 60 characters", () => {
  assert.equal(sealedTitle("The Dominance of God Booster Pack", "OP18"), "OP18 The Dominance of God Booster Pack Price & Where to Buy");
  assert.equal(sealedTitle("The Dominance of God Booster Box Case", "OP18"), "OP18 The Dominance of God Booster Box Case Price");
  const long = sealedTitle("Premium Booster -The Best- Vol. 2 Booster Box Case Display Thing", "PRB02");
  assert.ok(long.length <= 60, long);
});

const row = (p: Partial<OfferRow>): OfferRow => ({ source: "store:wulf", market: "US", priceCents: 700, currency: "USD", url: "", inStock: true, condition: null, shippingCents: null, updatedAt: "2026-12-14T00:00:00Z", ...p });

test("cheapestStoreOffer never picks eBay, TCGplayer, a sold-out or stale row, or another market", () => {
  const best = cheapestStoreOffer(
    [
      row({ source: "tcgplayer", priceCents: 490 }),
      row({ source: "ebay", priceCents: 300 }),
      row({ source: "store:a", priceCents: 400, inStock: false }),
      row({ source: "store:b", priceCents: 450, stale: true }),
      row({ source: "store:c", priceCents: 200, market: "AU" }),
      row({ source: "store:d", priceCents: 699 }),
      row({ source: "store:e", priceCents: 799 }),
    ],
    "US",
  );
  assert.equal(best?.source, "store:d");
});

test("justReleasedPages links a dedicated set page for 60 days after release, newest first", () => {
  const sets = [
    { code: "OP18", name: "The Dominance of God", releasedOn: "2026-11-20" },
    { code: "EB05", name: "Extra", releasedOn: "2026-10-30" },
    { code: "OP17", name: "Old", releasedOn: "2026-08-22" },
  ];
  assert.deepEqual(justReleasedPages(sets, "2026-12-15").map((l) => l.code), ["OP18", "EB05"]);
  assert.deepEqual(justReleasedPages(sets, "2027-01-15").map((l) => l.code), ["OP18"]);
  assert.deepEqual(justReleasedPages(sets, "2026-11-19").map((l) => l.code), ["EB05"]);
});

test("the OP18 page has a released title, and the auto title is no longer doubled", () => {
  const op18 = readFileSync("src/app/op18-preorders/page.tsx", "utf8");
  assert.match(op18, /releasedTitle: "OP18 Booster Pack & Box Prices: OP-18 The Dominance of God"/);
  const pp = readFileSync("src/components/PreorderPage.tsx", "utf8");
  assert.doesNotMatch(pp, /" Booster Box Prices Compared: Now Out"/);
  assert.match(pp, /data-answer-line/);
});

test("the sealed page leads with the coded heading and a store-only answer line", () => {
  const src = readFileSync("src/app/sealed/[slug]/page.tsx", "utf8");
  assert.match(src, /title: \{ absolute: sealedTitle\(s\.name, setCode\) \}/);
  assert.match(src, /\{sealedHeading\(s\.name, set\?\.code\)\}\s*<\/h1>/);
  assert.match(src, /sealedLine\(.*s\.offers, country, s\.presale\)/); // store rows only: tests/answer-lines.test.ts
  assert.doesNotMatch(src, /cheapestStoreOffer\(s\.offers, country\)/);
});
