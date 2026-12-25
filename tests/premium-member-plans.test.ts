import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// A MEMBER STILL SEES THE PLANS (owner, 2026-12-17: "we should still have the prices and page home despite saying you're
// premium so people have the option to change plans etc"). Since 2026-12-25 the plans are the four-tier page (PlanPage).
const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

test("the member's own card sits above the same plan page everyone sees", () => {
  const view = read("src/app/premium/PremiumPlans.tsx");
  assert.match(view, /<MemberView/);
  assert.match(view, /<PlanPage/);
  assert.match(view, /id="your-subscription"/);
});

test("a subscriber is never sent to a second checkout: a plan change goes through the in-place routes", () => {
  const adapter = read("src/components/plans/plan-adapter.ts");
  assert.match(adapter, /const no = await plusMember\(\);\s+if \(no\) return no;/);
  assert.match(adapter, /\/api\/premium\/upgrade/);
});
