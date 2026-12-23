import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { phoneTable } from "../src/lib/phone-table";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : e.name.endsWith(".tsx") ? [path.join(dir, e.name)] : []));

// 2026-12-23: the tables of the guides, set pages, leaders and sale pages were 480 to 760 px wide on every screen, so a phone showed the
// name and hid the price. A width a table needs belongs to `sm:` and up; below it the table fits or uses phoneTable().
test("no table a visitor reads is wider than a phone on purpose", () => {
  const wide: string[] = [];
  // The owner's own pages, and the dated chart behind a private share link (nine columns, its card and price first).
  const exempt = [path.join("src", "app", "admin"), path.join("src", "app", "rising")];
  for (const f of files("src")) {
    if (exempt.some((d) => f.startsWith(d))) continue;
    for (const [tag] of readFileSync(f, "utf8").matchAll(/<table\b[^>]*>/g)) if (/(?<![:\w-])min-w-\[/.test(tag)) wide.push(`${f}: ${tag}`);
  }
  assert.deepEqual(wide, []);
});

test("a phone's row: the name, the main number, and the rest with their column's names", () => {
  const boxes = phoneTable(["Set", "Released", "Market (US$)", "Cheapest in US"], 4);
  assert.equal(boxes.className, "pt pt-m4");
  assert.deepEqual(boxes.style, { "--l2": '"Released "', "--l3": '"Market (US$) "' });
  // A place in a list comes before the name; a column without a label says it all itself.
  assert.deepEqual(phoneTable(["#", "Card", null, "TCGplayer market", "Cheapest here"], 4, true), { className: "pt pt-m4 pt-n", style: { "--l5": '"Cheapest here "' } });
  // The number may come first (a release date), and the name second.
  assert.deepEqual(phoneTable(["Released", "Set", null, "Printings"], 1), { className: "pt pt-m1", style: { "--l4": '"Printings "' } });
  assert.deepEqual(phoneTable(["Product", "US", "AU"], "each"), { className: "pt pt-each", style: { "--n": 2, "--l2": '"US "', "--l3": '"AU "' } });
});

test("the stylesheet draws every layout phoneTable() can name, on phones only", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  const at = css.indexOf("Tables on a phone (2026-12-23)");
  const block = css.slice(css.indexOf("@media (max-width: 639.98px)", at), css.indexOf("\n}\n", at));
  for (let i = 2; i <= 8; i++) {
    assert.ok(block.includes(`.pt-m${i}.pt > * > tr > :nth-child(${i})`), `main column ${i}`);
    assert.ok(block.includes(`:nth-child(${i})::before { content: var(--l${i}); }`), `label ${i}`);
  }
  for (const c of [".pt-each", ".pt-n", ".pt-m1"]) assert.ok(block.includes(`${c}.pt > `), c);
  assert.equal(css.slice(0, at).includes(".pt-m"), false);
});
