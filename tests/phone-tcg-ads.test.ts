import test from "node:test";
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// The phone TCGplayer strip (owner, 2026-12-08): under the rails' width, the in-page mounts show sealed TCGplayer picks, most popular first.
const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const code = (p: string) => readFileSync(join(ROOT, p), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const item = (i: number) => ({ id: `s${i}`, slug: `sealed-${i}`, name: `Box ${i}`, imageUrl: `https://img/${i}.jpg`, tcgplayerUrl: `https://www.tcgplayer.com/product/${i}`, marketUsd: 1000 * i });

test("the strip keeps the rails' order (most popular first), up to eight, tagged tcg_phone, and none under two", async () => {
  const { phoneTcgTiles, PHONE_TCG_MAX } = await import("../src/components/InlineAds");
  const tiles = phoneTcgTiles([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(item) as never);
  assert.equal(tiles.length, PHONE_TCG_MAX);
  assert.deepEqual(tiles.map((t) => t.card), [1, 2, 3, 4, 5, 6, 7, 8].map((i) => `sealed-${i}`));
  assert.match(tiles[0].href, /tcg_phone/);
  assert.equal(tiles[0].retailer, "tcgplayer_phone");
  assert.deepEqual(phoneTcgTiles([item(1)] as never), []);
});

test("it shows only where the rails do not, is TCGplayer only, labelled, sponsored and never floats", async () => {
  const { PHONE_TCG_ON } = await import("../src/components/InlineAds");
  const { GUTTER_MIN } = await import("../src/components/GutterAds");
  assert.equal(PHONE_TCG_ON, (await import("../src/lib/traffic-gate")).ADS_ON);
  const s = code("src/components/InlineAds.tsx");
  const strip = s.slice(s.indexOf("function PhoneTcgAds"));
  assert.ok(s.includes(`GUTTER_ADS_ON ? "min-[${GUTTER_MIN}px]:hidden"`), "the CSS hand-over is the rails' own width");
  assert.match(strip, /min-width: \$\{GUTTER_MIN\}px/);
  assert.match(strip, /loadSealed\(setId\)/, "the rails' sealed picks, one shared request a set");
  assert.match(strip, />Ad<\/span>/);
  assert.match(strip, /rel=\{outboundRel\(\)\}/);
  assert.match(strip, /data-surface="phone_tcg_ads"/);
  assert.match(strip, /height: PHONE_TCG_H/, "height reserved (CLS 0)");
  assert.doesNotMatch(strip, /amazon|ebay|\bfixed\b|sticky/i);
  assert.match(s, /if \(!INLINE_ADS_ON\) return PHONE_TCG_ON \? <PhoneTcgAds/);
});

test("a set's own page leads with that set's products and says so only when three or more are from it (owner, 2026-12-27)", async () => {
  const { phoneTcgHeadline } = await import("../src/components/InlineAds");
  const about = { id: 7, name: "Set Seven" };
  const items = [1, 2, 3, 4].map((i) => ({ ...item(i), set: i < 4 ? 7 : 1 }));
  assert.equal(phoneTcgHeadline(items as never, about), "Set Seven");
  assert.equal(phoneTcgHeadline(items.slice(1) as never, about), "Popular sealed");
  assert.equal(phoneTcgHeadline(items as never, null), "Popular sealed");
  assert.match(code("src/app/api/rail-sealed/route.ts"), /railSealedS0\(all, undefined, set\)/);
});

// Owner, 2026-12-30: "Why are the TCGPlayer ads listings at the bottom of every page. They should be higher up or on the sides."
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const pages = () => execSync("git ls-files -co --exclude-standard src/app src/components", { cwd: ROOT, encoding: "utf8" }).split("\n").filter((f) => f.endsWith(".tsx") && existsSync(join(ROOT, f)));

test("the side rails are off; were they ever on again, they would not follow the scroll", async () => {
  const { GUTTER_ADS_ON, GUTTER_MIN } = await import("../src/components/GutterAds");
  const { phoneTcgHide } = await import("../src/components/InlineAds");
  assert.equal(GUTTER_ADS_ON, false, "no side rails (owner, 2027-01-01: \"if not we can get rid of them\")");
  assert.equal(phoneTcgHide(), "", "so the strip shows at every width");
  const g = code("src/components/GutterAds.tsx");
  assert.match(g, /useRailTop\(wide, usePathname\(\)\)/, "a home page's rails start under its hero and shop ads");
  assert.match(g, /top === null\) return null/, "nothing drawn until the start is known (no jump)");
  const css = read("src/app/globals.css").match(/\.gutter-ads \{[^}]*\}/)?.[0] ?? "";
  assert.match(css, /position: absolute/);
  assert.doesNotMatch(css, /sticky|fixed/);
  // At least 80px a tile in the narrowest window they show in, with a 15px scrollbar.
  assert.ok((GUTTER_MIN - 15 - 1352) / 2 - 44 >= 80);
});

test("narrower windows get one strip right under the title, and no second block below the content", async () => {
  const { TITLE_ADS_ON, TITLE_ADS_H, titleTiles } = await import("../src/components/TitleAds");
  assert.equal(TITLE_ADS_ON, (await import("../src/lib/traffic-gate")).ADS_ON);
  assert.ok(TITLE_ADS_H <= 170, "compact: the page's own content still starts in the first screen");
  const s = code("src/components/TitleAds.tsx");
  assert.match(s, /height: TITLE_ADS_H/, "height reserved (CLS 0)");
  assert.match(s, />Ad<\/span>/);
  assert.match(s, /rel=\{outboundRel\(\)\}/);
  assert.doesNotMatch(s, /amazon|\bfixed\b|sticky/i);
  assert.doesNotMatch(code("src/app/layout.tsx"), /PhoneTopAd|<TitleAds/, "never above a title (owner, 2026-12-21)");
  const t = titleTiles([1, 2, 3, 4].map((i) => ({ ...item(i), imageUrl: i === 2 ? "" : `https://img/${i}.jpg` })) as never);
  assert.deepEqual(t.map((x) => x.name), ["Box 1", "Box 3", "Box 4"]);
  assert.match(t[1].href, /product%2F3|product\/3/);
  assert.match(t[1].href, /tcg_phone_top/);
  const withStrip = pages().filter((f) => f !== "src/components/TitleAds.tsx" && code(f).includes("<TitleAds"));
  assert.ok(withStrip.length >= 40, `${withStrip.length} pages carry it`);
  for (const f of withStrip) {
    const c = code(f);
    assert.ok(c.indexOf("<TitleAds") > c.indexOf("<h1"), `${f}: under the title, never above it`);
    assert.ok(!c.includes("<InlineAds"), `${f}: one block a page`);
  }
  for (const f of ["sealed", "browse", "sets", "sets/[slug]", "price-guide", "movers", "market"]) assert.ok(withStrip.includes(`src/app/${f}/page.tsx`), f);
});

// 2 Jan 2027 (owner: "why is the tcgplayer ad still at the bottom for some pages"): a page without the strip fell back to the footer's
// block (binder, watchlist, cart, giveaway, the forum). The fallback is gone, so a page says here if it has no strip.
test("every page has the strip, its own block, or is on the no-ad list", () => {
  const OWN = /^(page|(au|uk|ca|eu|sg)\/page|card\/\[slug\]\/page|sealed\/\[slug\]\/page|admin\/.*)\.tsx$/;
  // The words come first: articles, legal and trust pages, sign-in, forms, unsubscribe pages, and the plans, which lead their own page.
  const NO_AD = /^(blog\/\[slug\]|guides\/\[slug\]|about|authors|authors\/\[slug\]|methodology|how-we-pick-stores|our-sites|contact|support|feedback|editorial-policy|terms|privacy|advertise|stores\/partners|stores\/suggest|embed|login|login\/email|unsubscribe|newsletter\/unsubscribe|alerts\/(manage|action|release)|premium)\/page\.tsx$/;
  const files = pages();
  const strip = files.filter((f) => code(f).includes("<TitleAds")).map((f) => f.replace(/^.*\/|\.tsx$/g, ""));
  const bare = files
    .filter((f) => /^src\/app\/(.*\/)?page\.tsx$/.test(f))
    .map((f) => f.slice("src/app/".length))
    .filter((f) => !OWN.test(f) && !NO_AD.test(f))
    .filter((f) => {
      const c = code(`src/app/${f}`);
      if (c.includes("<TitleAds") || /redirect\(/i.test(c)) return false;
      if (/from "(\.\/|\.\.\/)view"/.test(c)) return false;
      return !strip.some((n) => n !== "page" && c.includes(`<${n}`));
    });
  assert.deepEqual(bare, []);
});
