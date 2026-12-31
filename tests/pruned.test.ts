import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PRUNE_KEPT, prunedRobots } from "../src/lib/pruned";

// Pruned templates (lib/pruned.ts, 2026-12-03): noindex,follow on every page and never in the sitemap.
const INDEXES = ["src/app/cards/trait/page.tsx", "src/app/keywords/page.tsx"];
const TEMPLATES = ["src/app/cards/trait/[slug]/page.tsx", "src/app/keywords/[slug]/page.tsx", "src/app/cards/printing/[printing]/page.tsx"];

test("pruned templates are noindex,follow", () => {
  for (const p of INDEXES) assert.match(fs.readFileSync(p, "utf8"), /robots: PRUNED_ROBOTS/, p);
  for (const p of TEMPLATES) assert.match(fs.readFileSync(p, "utf8"), /\.\.\.prunedRobots\(`/, p);
  assert.deepEqual(prunedRobots("/keywords/blocker"), { robots: { index: false, follow: true } });
});

test("a pruned page Google already showed people is indexable and in the sitemap (2026-12-23)", () => {
  assert.equal(PRUNE_KEPT.length, 4);
  for (const p of PRUNE_KEPT) assert.deepEqual(prunedRobots(p), {}, p);
  assert.match(fs.readFileSync("src/lib/all-pages.ts", "utf8"), /PRUNE_KEPT\.map/);
});

test("pruned templates and utility pages stay out of the sitemap", () => {
  const s = fs.readFileSync("src/lib/all-pages.ts", "utf8");
  for (const bad of ["/cards/trait", "/keywords/${", "/cards/printing/"]) assert.ok(!s.includes(bad), bad);
  assert.match(s, /filter\(\(p\) => !UNLISTED_UTILITY\.has\(p\)\)/);
});
