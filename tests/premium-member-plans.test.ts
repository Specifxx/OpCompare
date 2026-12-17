import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// A MEMBER STILL SEES THE PLANS (owner, 2026-12-17: "we should still have the prices and page home despite saying you're
// premium so people have the option to change plans etc").
const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

test("the member view repeats the plan cards with the member's plan marked", () => {
  const view = read("src/app/premium/PremiumPlans.tsx");
  assert.match(view, /data-member-plans/);
  assert.match(view, /<PricingCards checkoutOpen=\{checkoutOpen\} member=\{\{ tier: shownTier, interval: sub\?\.interval \?\? null, onPass: onPass && !sub \}\} \/>/);
  assert.match(view, /id="your-subscription"/);
});

test("a subscriber never gets a checkout button from the cards, only their plan or the in-place switches", () => {
  const cards = read("src/components/PricingCards.tsx");
  const cta = cards.slice(cards.indexOf("function PlanCta"));
  const memberBranch = cta.slice(cta.indexOf("if (member && !member.onPass)"), cta.indexOf("if (me.tier && !(member?.onPass))"));
  assert.match(memberBranch, /Your current plan/);
  assert.match(memberBranch, /href="#your-subscription"/);
  assert.doesNotMatch(memberBranch, /startCheckout|premiumStartHref/);
  // Nobody already paying is re-priced: no lock-in note for a subscriber.
  assert.match(cards, /checkoutOpen && \(!member \|\| member\.onPass\) && <PriceRiseNote/);
});
