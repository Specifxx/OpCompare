import { prisma } from "./db";
import { trialFor } from "./checkout-params";
import { ourSubscription } from "./plan-subscription";
import { isPremium } from "./premium";
import { grantEarnedDays, premiumSourceFor } from "./premium-pass-server";
import { stripeEnabled } from "./stripe";
import { canRedeem, checkinDay, loyaltyState, premiumDayGoal, redemptionSlot, REWARDS, rewardByKey, SLOT_TAKEN, type LoyaltyState, type PremiumDayGoal } from "./loyalty";

// Server half of member points (lib/loyalty.ts is pure). Per member, uncached, select-limited, called only from /api/loyalty: never
// from a page or the root layout (CLAUDE.md, "Egress").

export interface LoyaltyMember {
  id: string;
  isAdmin: boolean;
  premiumUntil: Date | null;
  premiumTier: string;
  stripeCustomerId: string | null;
}

export interface MyLoyalty extends LoyaltyState {
  /** The Premium day's progress bar, or null for a member whose plan already includes it. */
  goal: PremiumDayGoal | null;
  /** While Premium that will simply end (an earned day, a pass) is on: when it ends, ISO. */
  premiumUntil: string | null;
  /** What checkout would give them while a free day is on, or after one this week: the free days, a plain plan, or nothing. */
  offer: "trial" | "plan" | null;
}

const taken = (e: unknown) => (e as { code?: string })?.code === "P2002";

/** Record today's check-in (idempotent per Sydney day). */
export async function loyaltyCheckIn(userId: string, now = new Date()): Promise<void> {
  try {
    await prisma.loyaltyDay.create({ data: { userId, day: checkinDay(now) }, select: { id: true } });
  } catch (e) {
    if (!taken(e)) throw e;
  }
}

export async function myLoyalty(user: LoyaltyMember, now = new Date()): Promise<MyLoyalty> {
  const today = checkinDay(now);
  const slot = redemptionSlot(REWARDS[0], today);
  const active = !!user.premiumUntil && user.premiumUntil > now;
  const [days, spent, thisWeek, source] = await Promise.all([
    // Bounded: about five years of daily check-ins.
    prisma.loyaltyDay.findMany({ where: { userId: user.id }, select: { day: true }, orderBy: { day: "desc" }, take: 2000 }),
    prisma.loyaltyRedemption.aggregate({ where: { userId: user.id }, _sum: { points: true } }),
    prisma.loyaltyRedemption.findUnique({ where: { userId_slot: { userId: user.id, slot } }, select: { id: true } }),
    active ? premiumSourceFor(user, now.getTime()) : Promise.resolve(null),
  ]);
  const state = loyaltyState({ days: days.map((d) => d.day), spent: spent._sum.points ?? 0 }, today);
  // Who the bar is for, without asking Stripe on every view: active Premium on a Stripe customer that is not a pass's time is a plan.
  // Pressing Claim asks Stripe itself (redeemReward).
  const onPlan = !user.isAdmin && isPremium(user) && source === "subscription" && !!user.stripeCustomerId;
  const goal = onPlan ? null : premiumDayGoal(state, today, !!thisWeek);
  // Checkout's own rules (its pass holders, its free days), never a promise of ours.
  const mayBuy = !!goal && !user.isAdmin && (active ? source === "pass" : !!goal.opens);
  return {
    ...state,
    goal,
    offer: !mayBuy ? null : trialFor("premium", user.stripeCustomerId) ? "trial" : "plan",
    premiumUntil: active && !onPlan ? user.premiumUntil!.toISOString() : null,
  };
}

export type RedeemResult = { ok: true; premiumUntil: Date | null } | { ok: false; status: number; error: string };

export async function redeemReward(user: LoyaltyMember, rewardKey: unknown, now = new Date()): Promise<RedeemResult> {
  const reward = rewardByKey(rewardKey);
  if (!reward) return { ok: false, status: 400, error: "Unknown reward." };
  const mine = await myLoyalty(user, now);
  // Fail closed: when a Stripe customer's subscription can't be read, nothing is granted. Any live subscription counts as a plan.
  let paying = false;
  if (user.stripeCustomerId) {
    try {
      if (!stripeEnabled()) throw new Error("Stripe is not configured");
      paying = !!(await ourSubscription(user.stripeCustomerId));
    } catch (e) {
      console.warn("[loyalty] subscription check:", (e as Error).message);
      return { ok: false, status: 503, error: "Couldn't check your subscription. Try again in a minute." };
    }
  }
  const check = canRedeem(reward, { balance: mine.balance, paying, slotTaken: !!mine.goal?.opens });
  if (!check.ok) return { ok: false, status: 409, error: check.error };
  let id: string;
  try {
    // The unique (userId, slot) makes two presses at once take one day, never two.
    id = (await prisma.loyaltyRedemption.create({ data: { userId: user.id, reward: reward.key, points: reward.points, slot: redemptionSlot(reward, checkinDay(now)) }, select: { id: true } })).id;
  } catch (e) {
    if (taken(e)) return { ok: false, status: 409, error: SLOT_TAKEN };
    throw e;
  }
  try {
    return { ok: true, premiumUntil: await grantEarnedDays(user.id, reward.premiumDays, now.getTime()) };
  } catch (e) {
    // The grant failed: give the points and the week's slot back, so a retry works.
    await prisma.loyaltyRedemption.delete({ where: { id } }).catch(() => {});
    throw e;
  }
}
