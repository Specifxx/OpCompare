import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { silverRisen } from "../src/lib/plan-tiers";
import { planCents } from "../src/lib/plans";
import { OPEN_PASSES, PASSES, mayBuyPass, parsePassKind, passUntil, premiumSource } from "../src/lib/premium-pass";
import { passSessionParams } from "../src/lib/premium-pass-server";

// One-off Premium passes (owner, 2026-12-11; DECISIONS.md "One-off Premium passes, and no trial copy").
const DAY = 86_400_000;
const now = Date.UTC(2026, 11, 12);

test("Day US$0.99, Week US$2.99, Month US$6.99 ($7.99 from 1 March 2027), fixed in code, each dearer per day than the plan", () => {
  assert.deepEqual(OPEN_PASSES.map((k) => [PASSES[k].cents, PASSES[k].days]), [[99, 1], [299, 7], [silverRisen() ? 799 : 699, 30]]);
  for (const k of OPEN_PASSES) assert.ok(PASSES[k].cents / PASSES[k].days > planCents("premium", "month") / 30, k);
  for (const f of ["src/lib/premium-pass.ts", "src/lib/premium-pass-server.ts"]) assert.ok(!readFileSync(f, "utf8").includes("process.env"), f);
  assert.equal(parsePassKind("founder"), null);
});

test("extend-only: a pass adds its days to whatever is later", () => {
  assert.equal(passUntil("day", now, null), now + DAY);
  assert.equal(passUntil("month", now, now + 2 * DAY), now + 32 * DAY);
  assert.equal(passUntil("week", now, now - DAY), now + 7 * DAY);
});

test("a pass's Premium is a pass until it ends; a plan past it is a subscription; a subscriber can't buy", () => {
  assert.equal(premiumSource({ premiumUntil: now + DAY, passEnd: now + DAY, now }), "pass");
  assert.equal(premiumSource({ premiumUntil: now + DAY, passEnd: now + DAY, now: now + DAY }), null);
  assert.equal(premiumSource({ premiumUntil: now + 40 * DAY, passEnd: now + DAY, now }), "subscription");
  assert.equal(mayBuyPass({ signedIn: true, admin: false, source: "subscription" }), false);
  assert.equal(mayBuyPass({ signedIn: true, admin: false, source: "pass" }), true);
  assert.equal(mayBuyPass({ signedIn: true, admin: false, source: null }), true);
  assert.equal(mayBuyPass({ signedIn: true, admin: true, source: null }), false);
});

test("one payment, never a subscription, granted once per session by the webhook", () => {
  const p = passSessionParams({ kind: "day", userId: "u1", email: "x@example.com", siteUrl: "https://opcompare.app" });
  assert.equal(p.mode, "payment");
  assert.equal("subscription_data" in p, false);
  assert.equal(p.line_items?.[0]?.price_data?.unit_amount, 99);
  assert.equal(p.metadata?.kind, "premium_pass");
  assert.match(readFileSync("src/app/api/stripe/webhook/route.ts", "utf8"), /meta\.kind === "premium_pass"/);
  const server = readFileSync("src/lib/premium-pass-server.ts", "utf8");
  assert.match(server, /pass:s:\$\{session\.id\}/);
  assert.match(server, /session\.payment_status !== "paid"/);
  assert.match(readFileSync("src/app/api/premium/checkout/route.ts", "utf8"), /passMayCheckout\(user\.id\)/);
});

test("a plan that starts while pass time is left takes the account over: the pass's end is forgotten when a subscription stamps", () => {
  // Two Month Passes (60 days) then a monthly plan: premiumUntil stays at the pass's end, and without this the subscriber read
  // as a pass holder (passes offered, no billing button, a second subscription allowed).
  const server = readFileSync("src/lib/premium-pass-server.ts", "utf8");
  assert.match(server, /export async function passSupersededBySubscription[\s\S]{0,260}deleteMany\(\{ where: \{ key: passEndKey\(userId\) \} \}\)/);
  assert.match(readFileSync("src/lib/premium.ts", "utf8"), /await passSupersededBySubscription\(user\.id, until\);\s+const next = extendedPremiumUntil/);
  const end = now + 60 * DAY;
  assert.equal(premiumSource({ premiumUntil: end, passEnd: end, now }), "pass");
  assert.equal(premiumSource({ premiumUntil: end, passEnd: null, now }), "subscription");
  assert.equal(mayBuyPass({ signedIn: true, admin: false, source: "subscription" }), false);
});
