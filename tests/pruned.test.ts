import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

// Pruned templates (lib/pruned.ts, 2026-12-03): noindex,follow on every page and never in the sitemap.
const PAGES = ["src/app/cards/trait/page.tsx", "src/app/cards/trait/[slug]/page.tsx", "src/app/keywords/page.tsx", "src/app/keywords/[slug]/page.tsx", "src/app/cards/printing/[printing]/page.tsx"];

test("pruned templates are noindex,follow", () => {
  for (const p of PAGES) assert.match(fs.readFileSync(p, "utf8"), /robots: PRUNED_ROBOTS/, p);
  assert.match(fs.readFileSync("src/lib/pruned.ts", "utf8"), /index: false, follow: true/);
});

test("pruned templates and utility pages stay out of the sitemap", () => {
  const s = fs.readFileSync("src/app/sitemap.ts", "utf8");
  for (const bad of ["/cards/trait", "/keywords/${", "/cards/printing/"]) assert.ok(!s.includes(bad), bad);
  assert.match(s, /filter\(\(p\) => !UNLISTED_UTILITY\.has\(p\)\)/);
});
