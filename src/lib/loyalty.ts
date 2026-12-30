// MEMBER POINTS AND THE FREE DAY OF PREMIUM (owner, 2026-12-30: "there should be like a progress bar towards like 1 day of premium, and
// they can claim it"). DECISIONS.md, same date. RiftCompare's rules (TCGEmpire src/lib/loyalty.ts); OP Compare has its own accounts, so
// its points are its own and are not added to the other sites'.
//
// - Earn: a daily check-in (lib/streak.ts). Nothing for buying, for being Premium, or for pressing an eBay, Amazon or TCGplayer link.
// - Spend: one day of Premium, PREMIUM_DAY_POINTS (seven check-ins in a row), at most one a Sydney week, only for a member who is not
//   on a plan. No reward costs cash. Points have no cash value and can't be bought, sold or moved.
// - A level comes from lifetime points. It is a badge, never a price gate.
//
// Pure: no database. The server half is lib/loyalty-server.ts.

import { streakDayPoints, streakOutlook, streakPoints } from "./streak";

export interface Level {
  key: "member" | "regular" | "insider" | "legend";
  name: string;
  /** Lifetime points needed. */
  min: number;
}

// A perfect month of check-ins is 255 (1+2+...+10, then 10 a day); a member who also helps a little makes ~350.
export const LEVELS: Level[] = [
  { key: "member", name: "Member", min: 0 },
  { key: "regular", name: "Regular", min: 100 },
  { key: "insider", name: "Insider", min: 500 },
  { key: "legend", name: "Legend", min: 2000 },
];

export function levelFor(lifetime: number): { level: Level; next: Level | null; toNext: number } {
  let i = 0;
  for (let k = 0; k < LEVELS.length; k++) if (lifetime >= LEVELS[k].min) i = k;
  const next = LEVELS[i + 1] ?? null;
  return { level: LEVELS[i], next, toNext: next ? Math.max(0, next.min - lifetime) : 0 };
}

export interface Reward {
  key: string;
  title: string;
  points: number;
  /** Premium days granted (extend-only, lib/premium.ts grantPremiumDays). */
  premiumDays: number;
  /** The cash this reward costs us. Only 0 rewards exist until the owner approves a budget. */
  cashCost: 0;
}

export const PREMIUM_DAY_POINTS = 28;

export const REWARDS: Reward[] = [{ key: "premium-1", title: "1 day of Premium", points: PREMIUM_DAY_POINTS, premiumDays: 1, cashCost: 0 }];

export function rewardByKey(key: unknown): Reward | null {
  return REWARDS.find((r) => r.key === key) ?? null;
}

const DAY_MS = 86_400_000;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/** The Monday of a Sydney day's week, YYYY-MM-DD. */
export function weekStart(sydneyDay: string): string {
  const t = at(sydneyDay);
  return iso(t - ((new Date(t).getUTCDay() + 6) % 7) * DAY_MS);
}

/** "premium-day:2026-12-28": the one Premium day a member can take per Sydney week (unique per account, race-proof). */
export function redemptionSlot(reward: Reward, sydneyDay: string): string {
  return reward.premiumDays > 0 ? `premium-day:${weekStart(sydneyDay)}` : `${reward.key}:${sydneyDay.slice(0, 7)}`;
}

export const SLOT_TAKEN = "One free day a week. Your next one opens on Monday.";

export interface LoyaltyInput {
  /** Every Sydney day checked in, YYYY-MM-DD. */
  days: string[];
  /** Points already spent. */
  spent: number;
}

export interface LoyaltyState {
  lifetime: number;
  balance: number;
  streak: number;
  checkedInToday: boolean;
  /** What today's check-in is (or was) worth, and tomorrow's if the streak holds. */
  today: number;
  tomorrow: number;
  level: Level;
  next: Level | null;
  toNext: number;
}

export function loyaltyState(input: LoyaltyInput, today: string): LoyaltyState {
  const lifetime = streakPoints(input.days);
  const o = streakOutlook(input.days, today);
  return {
    lifetime,
    balance: Math.max(0, lifetime - Math.max(0, Math.floor(input.spent))),
    streak: o.streak,
    checkedInToday: o.checkedInToday,
    today: o.today,
    tomorrow: o.tomorrow,
    ...levelFor(lifetime),
  };
}

export type RedeemCheck = { ok: true } | { ok: false; error: string };

/** Whether a member may take a reward now. The slot itself is enforced by a unique key on the server. */
export function canRedeem(reward: Reward, s: { balance: number; paying: boolean; slotTaken: boolean }): RedeemCheck {
  if (s.balance < reward.points) return { ok: false, error: `You need ${reward.points - s.balance} more points.` };
  if (reward.premiumDays > 0 && s.paying) return { ok: false, error: "Your plan already includes this." };
  if (s.slotTaken) return { ok: false, error: SLOT_TAKEN };
  return { ok: true };
}

/** The progress bar: how far a member is from the Premium day. */
export interface PremiumDayGoal {
  reward: string;
  points: number;
  /** Points toward it, never more than it costs. */
  have: number;
  left: number;
  /** Check-ins still needed if the streak holds, the next one (today's, or tomorrow's) included. */
  visits: number;
  /** Enough points and this week's day not taken yet. */
  ready: boolean;
  /** This week's day is taken: the Monday the next one opens, YYYY-MM-DD. */
  opens: string | null;
}

export function premiumDayGoal(s: Pick<LoyaltyState, "balance" | "streak" | "checkedInToday">, today: string, slotTaken: boolean): PremiumDayGoal {
  const reward = REWARDS[0];
  const left = Math.max(0, reward.points - s.balance);
  let visits = 0;
  for (let got = 0, n = s.streak + 1; got < left; n++, visits++) got += streakDayPoints(n);
  return {
    reward: reward.key,
    points: reward.points,
    have: reward.points - left,
    left,
    visits,
    ready: left === 0 && !slotTaken,
    opens: slotTaken ? iso(at(weekStart(today)) + 7 * DAY_MS) : null,
  };
}

/** The calendar day a check-in counts for: Sydney's, as on every Compare Empire site. */
export function checkinDay(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" }).format(now);
}
