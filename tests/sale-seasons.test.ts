import { test } from "node:test";
import assert from "node:assert/strict";
import { listRegions, saleDates, saleAbout, saleInSeason, salesInSeason, saleWhen, saleYear, zodiacAnimal, CORE_SALES } from "../src/lib/sale-seasons";

test("event dates", () => {
  assert.deepEqual(saleDates("boxing-day", 2026), { start: "2026-12-26", end: "2026-12-26" });
  assert.deepEqual(saleDates("january-sales", 2027), { start: "2027-01-01", end: "2027-01-31" });
  assert.equal(saleDates("lunar-new-year", 2027)?.start, "2027-02-06");
  assert.equal(saleDates("lunar-new-year", 2028)?.start, "2028-01-26");
  assert.equal(saleDates("lunar-new-year", 2041), null);
  assert.equal(saleDates("valentines-day", 2027)?.start, "2027-02-14");
  assert.equal(zodiacAnimal(2026), "Horse");
  assert.equal(zodiacAnimal(2027), "Goat");
});

test("each page is about the next event, and keeps the last one for a week", () => {
  assert.equal(saleYear("boxing-day", "2026-11-02"), 2026);
  assert.equal(saleYear("boxing-day", "2027-01-02"), 2026);
  assert.equal(saleYear("boxing-day", "2027-01-03"), 2027);
  assert.equal(saleYear("january-sales", "2026-11-02"), 2027);
  assert.equal(saleYear("january-sales", "2027-02-07"), 2027);
  assert.equal(saleYear("january-sales", "2027-02-08"), 2028);
  assert.equal(saleYear("lunar-new-year", "2026-11-02"), 2027);
  assert.equal(saleYear("valentines-day", "2026-11-02"), 2027);
});

test("the homepage links a page only in its run-up", () => {
  assert.equal(saleInSeason("boxing-day", "2026-11-30"), false);
  assert.equal(saleInSeason("boxing-day", "2026-12-01"), true);
  assert.equal(saleInSeason("boxing-day", "2026-12-28"), true);
  assert.equal(saleInSeason("boxing-day", "2026-12-29"), false);
  assert.equal(saleInSeason("january-sales", "2026-12-20"), true);
  assert.equal(saleInSeason("january-sales", "2027-02-03"), false);
  assert.equal(saleInSeason("lunar-new-year", "2027-01-09"), true);
  assert.equal(saleInSeason("lunar-new-year", "2027-01-08"), false);
  assert.deepEqual(salesInSeason(CORE_SALES, "2026-12-24").map((s) => s.slug), ["boxing-day", "january-sales"]);
  assert.deepEqual(salesInSeason(CORE_SALES, "2026-11-02"), []);
});

test("the wording names every region, never one country", () => {
  assert.equal(listRegions(["Australia", "the UK", "the US"]), "Australia, the UK and the US");
  assert.match(saleAbout("boxing-day", 2026), /Saturday 26 December 2026.*Australia, New Zealand, the UK and Canada, and stores in other countries/);
  assert.match(saleAbout("lunar-new-year", 2027), /Saturday 6 February 2027.*Year of the Goat/);
  for (const s of ["boxing-day", "january-sales", "lunar-new-year", "valentines-day"] as const)
    assert.doesNotMatch(saleAbout(s, 2027), /\bwas\b|ends soon|limited time/i);
});

test("when the day is fits in one short sentence, after the deals", () => {
  assert.equal(saleWhen("boxing-day", 2026), "Boxing Day is Saturday 26 December 2026.");
  assert.equal(saleWhen("january-sales", 2027), "The January sales run to 31 January 2027.");
  assert.equal(saleWhen("lunar-new-year", 2027), "Lunar New Year is Saturday 6 February 2027.");
  assert.equal(saleWhen("lunar-new-year", 2041), "");
});

test("sale pages are indexed only in season; Lunar New Year and Valentine's Day never (2026-11-19)", async () => {
  const { saleIndexable, withoutOffSeasonSales } = await import("../src/lib/sale-seasons");
  assert.equal(saleIndexable("lunar-new-year", "2027-02-01"), false);
  assert.equal(saleIndexable("valentines-day", "2027-02-10"), false);
  assert.equal(saleIndexable("boxing-day", "2026-11-19"), true); // 25 + 21 days ahead of 26 Dec starts 10 Nov
  assert.equal(saleIndexable("boxing-day", "2026-11-05"), false);
  assert.equal(saleIndexable("boxing-day", "2027-01-02"), true);
  assert.equal(saleIndexable("boxing-day", "2027-01-03"), false);
  assert.equal(saleIndexable("january-sales", "2026-11-19"), false);
  assert.equal(saleIndexable("january-sales", "2026-12-01"), true);
  assert.equal(saleIndexable("january-sales", "2027-02-08"), false);
  assert.deepEqual(withoutOffSeasonSales(["/a", "/boxing-day", "/au/january-sales", "/lunar-new-year"], "2026-11-19"), ["/a", "/boxing-day"]);
});
