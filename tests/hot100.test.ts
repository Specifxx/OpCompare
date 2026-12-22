import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { hotCards, hotName } from "../src/lib/hot100";
import type { CardLite } from "../src/lib/data";

// The weekly Hot 100 (owner, 2026-11-18): real seven-day risers worth US$3 or more, biggest first, never padded.
const card = (id: number, marketUsd: number | null, change7d: number | null) => ({ id, marketUsd, change7d }) as unknown as CardLite;

test("ranks only real risers worth US$3 or more, biggest rise first", () => {
  const rows = hotCards([card(1, 1000, 5), card(2, 1000, 40), card(3, 200, 90), card(4, 1000, -10), card(5, 1000, null), card(6, 5000, 40)]);
  assert.deepEqual(rows.map((c) => c.id), [6, 2, 1]);
  assert.equal(hotName(rows.length), "Hot 3");
});

test("caps at 100", () => {
  assert.equal(hotCards(Array.from({ length: 150 }, (_, i) => card(i, 1000, i + 1))).length, 100);
});

// A visitor from a shared link comes for the list (2026-12-22): photo, whole name, both prices and a Buy button in every row, the
// first card on a phone's first screen, and how it is worked out under it.
test("the chart opens the page, and no name is cut", () => {
  const src = fs.readFileSync("src/app/hot-100/page.tsx", "utf8");
  assert.match(src, /cardImage\.thumb\(c\.id\)/);
  assert.doesNotMatch(src, /truncate|line-clamp/);
  const page = src.slice(src.indexOf("export default"));
  const chart = page.indexOf("<Rows cards={rows.slice(0, BEFORE_EMAIL)}");
  assert.ok(chart > 0 && chart < page.indexOf("<NewsletterSignup"), "the email box stands after the tenth row");
  assert.ok(chart < page.indexOf("<ShareButton") && chart < page.indexOf("How it works"));
});

test("a row shows the price that rose, and the Buy button the cheapest copy", () => {
  assert.match(fs.readFileSync("src/app/hot-100/page.tsx", "utf8"), /<RisePrice low=\{c\.low\} marketUsd=\{c\.marketUsd\}>/);
  const row = fs.readFileSync("src/components/MoversBuy.tsx", "utf8").split("export function RisePrice")[1].split("\n}\n")[0];
  assert.match(row, /money\(marketUsd, "US"\)/);
  assert.match(row, /`Buy \$\{money\(local, country\)\}`/);
  assert.match(row, /btn-buy/);
});

test("the page reads the cached catalogue only", () => {
  const src = fs.readFileSync("src/app/hot-100/page.tsx", "utf8");
  assert.match(src, /getCatalog\(\)/);
  assert.doesNotMatch(src, /@\/lib\/db|fetch\(/);
});
