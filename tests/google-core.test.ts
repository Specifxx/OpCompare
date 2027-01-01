import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cardInGoogleCore, EARNED, GOOGLE_CORE_ONLY, googleOnly, leaderInGoogleCore, NOT_FOR_GOOGLE, pathInGoogleCore, sealedInGoogleCore, setInGoogleCore } from "../src/lib/google-core";

const DAY = "2026-12-31";
const op18 = { kind: "booster", releasedOn: "2026-11-20" };
const eb06 = { kind: "extra", releasedOn: "2027-01-29" };

test("Google is asked to read what is ours, and not the shop, deck and copy pages (owner, 2026-12-31: less is more)", () => {
  assert.equal(GOOGLE_CORE_ONLY, true);
  for (const p of ["/", "/ca", "/uk", "/au", "/guides/karoo-leader-guide-op18", "/blog/op18-chase-cards", "/tools/box-ev", "/tools/pack-sim", "/stores", "/decks", "/decks/meta", "/compare-one-piece-card-prices", "/preorders", "/stores/justcardstuff", "/cards/rarity/common"])
    assert.equal(pathInGoogleCore(p), true, p);
  for (const p of ["/sg", "/eu", "/ca/compare-one-piece-card-prices", "/stores/spellroo", "/decks/some-deck", "/decks/leader/x", "/authors/x", "/cards/type/event", "/cards/all", "/tools/pack-sim/op09-emperors-in-the-new-world"])
    assert.equal(pathInGoogleCore(p), false, p);
});

test("a page is in by what it is and when it came out, never by today's stock or price", () => {
  assert.equal(setInGoogleCore({ kind: "booster", releasedOn: "2022-12-02" }, DAY), true);
  assert.equal(setInGoogleCore({ kind: "starter", releasedOn: "2026-12-18" }, DAY), true);
  assert.equal(setInGoogleCore({ kind: "starter", releasedOn: "2024-10-25" }, DAY), false);
  assert.equal(setInGoogleCore({ kind: "event", releasedOn: "2026-11-13" }, DAY), false);
  assert.equal(sealedInGoogleCore({ kind: "Booster Box", releasedOn: null }, op18, DAY), true);
  assert.equal(sealedInGoogleCore({ kind: "Booster Box", releasedOn: "2023-03-10" }, op18, DAY), false);
  assert.equal(sealedInGoogleCore({ kind: "Promo Pack", releasedOn: "2026-11-20" }, op18, DAY), false);
  assert.equal(sealedInGoogleCore({ kind: "Booster Box", releasedOn: null }, null, DAY), false);
  assert.equal(leaderInGoogleCore(true), true);
  assert.equal(leaderInGoogleCore(false), false);
});

test("cards: a coming main set's reveals, for six months after release, and the few that earned a visit", () => {
  assert.equal(cardInGoogleCore("x", eb06, DAY), true);
  assert.equal(cardInGoogleCore("x", eb06, "2027-08-01"), false);
  assert.equal(cardInGoogleCore("x", op18, DAY), false);
  assert.equal(cardInGoogleCore("op10-117-room", { kind: "booster", releasedOn: "2025-03-21" }, DAY), true);
  assert.ok(EARNED.size < 20, "the earned list stays short");
});

test("hidden from Google by name only: every other engine keeps the page", () => {
  assert.deepEqual(NOT_FOR_GOOGLE, { index: true, follow: true, googleBot: "none" });
  assert.deepEqual(googleOnly(true), {});
  assert.deepEqual(googleOnly(false), { robots: NOT_FOR_GOOGLE });
});

test("the pages, Google's sitemap and IndexNow's list all read the one rule", () => {
  const read = (p: string) => fs.readFileSync(p, "utf8");
  for (const p of ["stores/[slug]", "card/[slug]", "leaders/[slug]", "sealed/[slug]", "sets/[slug]", "decks/[slug]", "decks/leader/[leader]", "authors/[slug]", "cards/type/[type]", "cards/all", "tools/pack-sim/[set]", "tools/pull-tracker/[set]", "forum/[thread]"])
    assert.match(read(`src/app/${p}/page.tsx`), /\.\.\.googleOnly\(/, p);
  assert.match(read("src/app/sitemap.ts"), /allPages\(true\)/);
  assert.match(read("src/app/all-pages.xml/route.ts"), /allPages\(\)/);
  assert.match(read("scripts/indexnow-submit.ts"), /\/all-pages\.xml/);
});

test("the Google-only tag never spells out noindex: Brave (Claude's search) drops a page whose <head> holds the word", () => {
  const files = ["src/lib/google-core.ts"];
  for (const f of files) {
    const code = readFileSync(f, "utf8").split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    assert.match(code, /googleBot: "none"/, f);
    assert.doesNotMatch(code, /googleBot: \{ index: false|name="googlebot" content="noindex/, f);
  }
});
