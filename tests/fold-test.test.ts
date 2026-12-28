import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { F1_BOOT, F1_END, F1_START } from "../src/lib/fold-test";

const read = (p: string) => readFileSync(p, "utf8");

test("f1 boot: one 50/50 coin per browser inside its window, marks <html data-f1>; ENDED 20 Dec 06:00Z (owner: show every store)", () => {
  assert.equal(F1_START, Date.parse("2026-12-18T00:00:00Z"));
  assert.equal(F1_END, Date.parse("2026-12-20T06:00:00Z"));
  assert.match(F1_BOOT, /Math\.random\(\)<0\.5\?"off":"fold"/);
  assert.match(F1_BOOT, /setAttribute\("data-f1",v\)/);
  assert.match(read("src/app/layout.tsx"), /__html: F1_BOOT/);
});

test("f1 fold: the cheapest price is never hidden; CSS folds only .f1-rest in the fold arm", () => {
  const css = read("src/app/globals.css");
  assert.match(css, /html\[data-f1="fold"\] \.f1-rest:not\(\[data-open\]\):not\(\[data-f1-open\] \*\)/);
  const q = read("src/components/QuickView.tsx");
  assert.match(q, /keep=\{paidHead\.length \+ 1\}/);
  const s = read("src/components/SealedQuickView.tsx");
  assert.match(s, /keep=\{pins\.length \+ \(tcgExtraRow \? 1 : 0\) \+ 1\}/);
  const b = read("src/components/PriceBoardView.tsx");
  // The first store (at === pins.length) never carries f1-rest.
  assert.match(b, /!pinned && at > pins\.length \? " f1-rest" : ""/);
  assert.match(b, /data-f1-box=""/);
});

test("f1 counts through op_f1 and buy clicks", () => {
  assert.match(read("src/components/ConsentGatedAnalytics.tsx"), /f1Click\(props\.paid === true\)/);
  assert.match(read("src/lib/fold-test.ts"), /F1_EVENT = "op_f1"/);
});
