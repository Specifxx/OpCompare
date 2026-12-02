// Premium members see all ads (owner, 2026-12-02): no ad is hidden, suppressed or replaced for a member, and ad-free is not a
// Premium benefit anywhere. This sweeps the sources the way RiftCompare's ad-free-tier test does: the flag, the hiding rule,
// the gates and the copy must all be gone. It reads sources only, so it runs without React or a database.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("premium members see all ads: no ad-free flag, hiding rule or gate anywhere", () => {
  assert.doesNotMatch(src("src/app/globals.css"), /data-adfree/, "no CSS rule hides ads for members");
  for (const p of ["src/components/AdSlot.tsx", "src/components/GutterAds.tsx", "src/components/InlineAds.tsx", "src/components/AdDock.tsx", "src/components/EbayAdCarouselLive.tsx"]) assert.doesNotMatch(src(p), /data-adfree/, `${p} shows its ads to members too`);
  assert.doesNotMatch(src("src/app/layout.tsx"), /AD_FREE_BOOT_SCRIPT/, "no ad-free boot script runs");
  assert.doesNotMatch(src("src/lib/ad-free.ts"), /AD_FREE_BOOT_SCRIPT/, "the ad-free export is gone");
  assert.doesNotMatch(src("src/lib/use-me.ts"), /setAttribute\("data-adfree"\)|toggleAttribute\("data-adfree"/, "the sync never stamps the flag");
  assert.match(src("src/app/api/me/route.ts"), /adFree: false/, "the API never reports a member as ad-free");
});

test("ad-free is not sold as a Premium benefit: no ad-free copy on the premium page or in the FAQ", () => {
  assert.doesNotMatch(src("src/app/premium/page.tsx"), /ad-free|adfree|no ads|without ads/i, "the pricing page does not sell ad removal");
  assert.doesNotMatch(src("src/lib/alerts-copy.ts"), /ad-free|adfree/i, "the FAQ does not sell ad removal");
});

test("no ad depends on who is visiting or which page: no route gate, and only admin is excluded from the in-page block", async () => {
  const layout = src("src/app/layout.tsx");
  assert.doesNotMatch(layout, /AdRouteGate|adFreePath/, "the layout draws its ad units on every page");
  for (const unit of ["<PhoneDockAds", "<FooterAds", "<GutterAds"]) assert.ok(layout.includes(unit), unit);
  const { footerMiniAllowed } = await import("../src/components/FooterMiniChase");
  for (const p of ["/premium", "/account", "/login", "/collection", "/watching", "/giveaway", "/trade"]) assert.equal(footerMiniAllowed(p), true, p);
  assert.equal(footerMiniAllowed("/admin"), false);
});
