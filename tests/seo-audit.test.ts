// SEO audit (2026-11-03): every card and product thumbnail carries its name as alt text.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const read = (p: string) => readFileSync(p, "utf8");
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

test("no page or component draws a photo with empty alt text (share images, the quick view and the drawn light and the fan beside a title aside)", () => {
  for (const f of walk("src").filter((f) => /\.(tsx|ts)$/.test(f) && !f.includes("opengraph-image") && !f.replaceAll("\\", "/").includes("/og/") && !f.endsWith("QuickView.tsx") && !f.endsWith("PageStage.tsx") && !f.endsWith("CinematicHero.tsx") && !f.endsWith("list/BoxFan.tsx"))) {
    assert.ok(!/<(img|CardArt)\b[^>]*\balt=""/.test(read(f)), f);
    assert.ok(!/<img\s+src=\{[^}]+\}\s+alt=""/.test(read(f)), f);
  }
});
