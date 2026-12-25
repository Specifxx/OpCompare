// Who is entitled to what. Entitlement is a DATE (User.premiumUntil) and a tier
// (User.premiumTier, from the Stripe Price) — reading it never calls Stripe.
// The webhook, the daily reconcile and the admin grant/revoke routes
// (lib/admin-billing.ts, admin session only, audited) are the only writers.
// They only ever extend the date (lib/stripe-entitlement.ts,
// extendedPremiumUntil), except an explicit admin revoke.
import { prisma } from "./db";
import { PLAN_RANK, TIER_RANK, isPlanKey, isTier, type PlanKey, type Tier } from "./plans";
import type { PlanLevel } from "./plan-tiers";
import { customerIdOf, entitledUntilFromSubscription, extendedPremiumUntil, isOurSubscription, planOfSubscription, userIdFromSubscription } from "./stripe-entitlement";
import { passSupersededBySubscription } from "./premium-pass-server";

export interface EntitlementFields {
  isAdmin: boolean;
  premiumUntil: Date | null;
  premiumTier: string;
}

/** The tier a user has RIGHT NOW, or null. Admins are Premium. */
export function tierOf(user: EntitlementFields | null | undefined, now = Date.now()): Tier | null {
  if (!user) return null;
  if (user.isAdmin) return "premium";
  if (!user.premiumUntil || user.premiumUntil.getTime() <= now) return null;
  return isTier(user.premiumTier) ? user.premiumTier : "premium";
}

/** Which of Silver, Gold and Diamond a member has now (an admin has all of it). Null for everyone else, a Plus member included. */
export function levelOf(user: EntitlementFields | null | undefined, now = Date.now()): PlanLevel | null {
  if (user?.isAdmin) return "diamond";
  if (tierOf(user, now) !== "premium") return null;
  return user!.premiumTier === "gold" || user!.premiumTier === "diamond" ? user!.premiumTier : "silver";
}

/** Imported when needed: this file is behind every signed-in page, the Stripe client is not. */
const liveSubscriptions = async (customerId: string): Promise<unknown[]> => (await import("./plan-subscription")).ourLiveSubscriptions(customerId);

/**
 * The plan to store when `paid` renews. A store on Diamond may still have an older Silver running (Diamond is its own plan), and that
 * Silver's renewal must not take Diamond away: before a member goes DOWN, Stripe is asked for their biggest live plan. Asked only then.
 * A failed read throws, so the webhook is retried and nothing is changed by mistake.
 */
export async function planToStore(stored: string, activeUntil: Date | null, paid: PlanKey, customerId: string | null, live: (customerId: string) => Promise<unknown[]> = liveSubscriptions, now = Date.now()): Promise<PlanKey> {
  if (!customerId || !isPlanKey(stored) || PLAN_RANK[stored] <= PLAN_RANK[paid] || !activeUntil || activeUntil.getTime() <= now) return paid;
  let best = paid;
  for (const s of await live(customerId)) {
    const k = planOfSubscription(s);
    if (isOurSubscription(s) && entitledUntilFromSubscription(s) && PLAN_RANK[k] > PLAN_RANK[best]) best = k;
  }
  return best;
}

/** Does the user have at least `min` (Plus by default)? */
export function isPremium(user: EntitlementFields | null | undefined, min: Tier = "plus", now = Date.now()): boolean {
  const t = tierOf(user, now);
  return t != null && TIER_RANK[t] >= TIER_RANK[min];
}

/**
 * Write what a Stripe subscription entitles, extend-only. Returns what it did,
 * for logs. Ignores subscriptions that are not OP Compare's and statuses that
 * earn nothing (past_due, canceled, unpaid, incomplete).
 */
export async function stampFromSubscription(sub: unknown, hintUserId?: string | null): Promise<"stamped" | "unchanged" | "not-ours" | "not-entitled" | "no-user"> {
  if (!isOurSubscription(sub)) return "not-ours";
  const until = entitledUntilFromSubscription(sub);
  if (!until) return "not-entitled";
  const customerId = customerIdOf(sub);
  const userId = userIdFromSubscription(sub) ?? hintUserId ?? null;
  const user =
    (userId ? await prisma.user.findUnique({ where: { id: userId }, select: { id: true, premiumUntil: true, premiumTier: true, stripeCustomerId: true } }) : null) ??
    (customerId ? await prisma.user.findFirst({ where: { stripeCustomerId: customerId }, select: { id: true, premiumUntil: true, premiumTier: true, stripeCustomerId: true } }) : null);
  if (!user) return "no-user";
  const tier = await planToStore(user.premiumTier, user.premiumUntil, planOfSubscription(sub), customerId);
  // A plan is paying for this account now, so its Premium is no longer a one-off pass's (lib/premium-pass-server.ts).
  await passSupersededBySubscription(user.id, until);
  const next = extendedPremiumUntil(user.premiumUntil, until);
  const linkCustomer = Boolean(customerId && !user.stripeCustomerId);
  const tierChange = user.premiumTier !== tier;
  if (!next && !linkCustomer && !tierChange) return "unchanged";
  await prisma.user.update({
    where: { id: user.id },
    data: { ...(next ? { premiumUntil: next } : {}), ...(linkCustomer ? { stripeCustomerId: customerId } : {}), ...(tierChange ? { premiumTier: tier } : {}) },
  });
  return "stamped";
}
