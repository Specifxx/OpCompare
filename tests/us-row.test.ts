import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// The US buy-row A/B on the pre-order pages (2026-11-30, DECISIONS.md "US buy row, 50/50 from 3 Dec").
const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

test("US market only, 50/50, nothing before 3 Dec, its own events", () => {
  const c = read("src/components/UsBoxBuy.tsx");
  assert.match(c, /Date\.UTC\(2026, 11, 3, 0, 0, 0\)/);
  assert.match(c, /Math\.random\(\) < 0\.5/);
  assert.match(c, /track\("us_row_seen"/);
  assert.match(c, /track\("us_row_click"/);
  assert.match(c, /data-retailer=\{retailer\}/, "its click is a buy_click like every row");
  const page = read("src/components/PreorderPage.tsx");
  assert.match(page, /country === "US" \? mainBoards\.find\(\(x\) => x\.s\.kind === "Booster Box"\)\?\.board\.stores\[0\]/);
  assert.match(page, /<UsBoxBuy /);
});
