import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// A MEMBER STILL SEES THE PLANS (owner, 2026-12-17: "we should still have the prices and page home despite saying you're
// premium so people have the option to change plans etc"). Since 2026-12-25 the plans are the four-tier page (PlanPage).
const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

test("a member gets their dashboard; a Plus member's own card sits above the same plan page everyone sees", () => {
  const view = read("src/app/premium/PremiumPlans.tsx");
  assert.match(view, /<MemberView/);
  assert.match(view, /<PlanPage/);
  assert.match(view, /id="your-subscription"/);
  // Silver, Gold and Diamond: the dashboard since 2026-12-25, with the plans opened inside it and never a second copy of them.
  assert.match(view, /\{level \? \(\s*<MemberHome .*plans=\{plans\} \/>\s*\) : \(/);
  assert.match(read("src/app/dashboard/page.tsx"), /if \(levelOf\(user\) && [^\n]*redirect\("\/premium"\)/);
});

test("a subscriber is never sent to a second checkout: a plan change goes through the in-place routes", () => {
  const adapter = read("src/components/plans/plan-adapter.ts");
  assert.match(adapter, /const no = await plusMember\(\);\s+if \(no\) return no;/);
  assert.match(adapter, /\/api\/premium\/upgrade/);
  assert.match(adapter, /downgradeToSilver = \(\) => change\("\/api\/premium\/downgrade"/);
});
