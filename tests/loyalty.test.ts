import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { canRedeem, checkinDay, loyaltyState, PREMIUM_DAY_POINTS, premiumDayGoal, redemptionSlot, REWARDS, rewardByKey, weekStart } from "../src/lib/loyalty";
import { streakOutlook, streakPoints, STREAK_CAP } from "../src/lib/streak";
import { evalCheckins } from "../src/lib/health";

// Daily check-ins and the free day of Premium (owner, 2026-12-30). DECISIONS.md.
const read = (p: string) => readFileSync(p, "utf8");
const week = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07"];

test("streak: one more point each day in a row, capped, a missed day starts again", () => {
  assert.equal(streakPoints(["2026-12-03", "2026-12-01", "2026-12-02", "2026-12-02"]), 6);
  assert.equal(streakPoints(["2026-12-01", "2026-12-02", "2026-12-04"]), 4);
  const month = Array.from({ length: 30 }, (_, i) => new Date(Date.UTC(2026, 11, 15 + i)).toISOString().slice(0, 10));
  assert.equal(streakPoints(month), 55 + 20 * STREAK_CAP);
  assert.deepEqual(streakOutlook(["2026-12-01", "2026-12-02"], "2026-12-03"), { streak: 2, checkedInToday: false, today: 3, tomorrow: 4 });
});

test("the day is Sydney's", () => {
  assert.equal(checkinDay(new Date("2026-12-30T12:59:00Z")), "2026-12-30");
  assert.equal(checkinDay(new Date("2026-12-30T13:01:00Z")), "2026-12-31");
});

test("the Premium day: seven check-ins in a row, once a week, never for a member on a plan", () => {
  assert.deepEqual(REWARDS.map((r) => [r.key, r.premiumDays, r.points, r.cashCost]), [["premium-1", 1, 28, 0]]);
  assert.equal(streakPoints(week), PREMIUM_DAY_POINTS);
  const r = REWARDS[0];
  assert.equal(rewardByKey("premium-7"), null);
  assert.equal(weekStart("2027-01-03"), "2026-12-28");
  assert.equal(redemptionSlot(r, "2027-01-03"), redemptionSlot(r, "2026-12-28"));
  assert.notEqual(redemptionSlot(r, "2027-01-04"), redemptionSlot(r, "2027-01-03"));
  assert.equal(canRedeem(r, { balance: 28, paying: false, slotTaken: false }).ok, true);
  assert.equal(canRedeem(r, { balance: 27, paying: false, slotTaken: false }).ok, false);
  assert.equal(canRedeem(r, { balance: 500, paying: true, slotTaken: false }).ok, false);
  assert.equal(canRedeem(r, { balance: 500, paying: false, slotTaken: true }).ok, false);
});

test("the bar: how far, how many check-ins, when it opens again, and spending empties it", () => {
  const s = loyaltyState({ days: week.slice(0, 3), spent: 0 }, "2026-12-04");
  assert.deepEqual(premiumDayGoal(s, "2026-12-04", false), { reward: "premium-1", points: 28, have: 6, left: 22, visits: 4, ready: false, opens: null });
  const after = loyaltyState({ days: week, spent: 28 }, "2026-12-07");
  assert.deepEqual([after.balance, after.lifetime], [0, 28]);
  assert.equal(premiumDayGoal(after, "2026-12-07", true).opens, "2026-12-14");
});

test("only the API calls the server half, and points never read a buy click", () => {
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []));
  assert.deepEqual(files("src").filter((f) => /from "(@\/lib|\.)\/loyalty-server"/.test(read(f))), [join("src", "app", "api", "loyalty", "route.ts")]);
  assert.deepEqual(files("src").filter((f) => /grantEarnedDays\(/.test(read(f))).sort(), [join("src", "lib", "loyalty-server.ts"), join("src", "lib", "premium-pass-server.ts")]);
  assert.doesNotMatch(read("src/lib/loyalty-server.ts"), /cardDemand|clickEvent|buy_/i);
  assert.match(read("src/app/api/loyalty/route.ts"), /sameOrigin\(req\)/);
});

test("the check-in tables are private: never in the public schema or the snapshot", () => {
  for (const f of ["prisma/public/schema.prisma", "src/lib/price-snapshot.ts"]) assert.doesNotMatch(read(f), /loyalty/i, f);
});

test("watchdog: quiet before the first check-in, a warning after two days, a fail after four", () => {
  const now = new Date("2027-01-10T00:00:00Z");
  const at = (h: number | null) => evalCheckins({ newest: h === null ? null : new Date(now.getTime() - h * 3_600_000), checkins7d: 3, members7d: 2, claims7d: 1 }, now).status;
  assert.deepEqual([at(null), at(5), at(50), at(100)], ["ok", "ok", "warn", "fail"]);
});
