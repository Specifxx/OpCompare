import type Stripe from "stripe";
import { ourSubscription } from "./plan-subscription";
import { PLAN_RANK, isInterval, type PlanKey } from "./plans";
import { planOfSubscription } from "./stripe-entitlement";
import { priceIdFor, stripe } from "./stripe";

// MOVE A SUBSCRIPTION BETWEEN PLANS, same interval — the body of
// /api/premium/upgrade and /api/premium/downgrade (RiftCompare's routes,
// ported in wave 2, 2026-10-03), here so tests/plan-change.test.ts can drive it
// against a stub Stripe (a route may export only its handlers).
//
//   upgrade   Plus → Silver, or either → Gold (2026-12-25),
//             proration_behavior "always_invoice": the prorated difference is
//             billed NOW, so the new tools unlock the moment it is confirmed.
//             "pending_if_incomplete": a refused card leaves the plan as it was.
//   downgrade Gold → Silver, proration_behavior "create_prorations": the
//             unused part is CREDITED against the next invoice; nothing is
//             charged now and no cash is refunded. Takes effect now. Silver is
//             the smallest plan sold (Plus is kept only by its own members).
//
// Diamond is never reached or left here: it is its own plan, bought through
// checkout with the store's name (lib/checkout-params.ts).
//
// Only the caller's own OP Compare subscription (ourSubscription refuses one
// whose Price/metadata isn't site=opcompare), only an ACTIVE one (not a trial,
// not past_due), and never one set to end. Idempotent on the PLAN read from
// the live Price. ENTITLEMENT IS NEVER WRITTEN HERE: the update fires
// customer.subscription.updated and the webhook (or the daily reconcile)
// restamps plan and period (CLAUDE.md, "Plus & Premium").
export type PlanChange = "upgrade" | "downgrade";
export type UpgradeTo = "premium" | "gold";

export const PRORATION: Record<PlanChange, "always_invoice" | "create_prorations"> = {
  upgrade: "always_invoice",
  downgrade: "create_prorations",
};
const CARD_REFUSED = "Your card didn't go through, so nothing changed. Update it in Manage subscription and try again.";

export interface PlanChangeDeps {
  find: (customerId: string) => Promise<Stripe.Subscription | null>;
  price: (plan: PlanKey, interval: "month" | "year") => Promise<string | null>;
  update: (id: string, params: Stripe.SubscriptionUpdateParams) => Promise<unknown>;
}

const live: PlanChangeDeps = {
  find: ourSubscription,
  price: priceIdFor,
  update: (id, params) => stripe().subscriptions.update(id, params),
};

export async function changePlan(kind: PlanChange, customerId: string, deps: PlanChangeDeps = live, to: UpgradeTo = "premium"): Promise<{ status: number; body: Record<string, unknown> }> {
  const sub = await deps.find(customerId);
  if (!sub || sub.status !== "active") return { status: 400, body: { error: kind === "upgrade" ? "No active subscription to upgrade." : "No active subscription to change." } };
  if (sub.cancel_at_period_end || sub.cancel_at != null) return { status: 409, body: { error: "Your plan is set to end. Keep it first, then change it." } };
  const item = sub.items.data[0];
  if (!item?.price) return { status: 400, body: { error: "The subscription has no plan to change." } };
  const now = planOfSubscription(sub);
  const target: PlanKey = kind === "upgrade" ? to : "premium";
  if (kind === "upgrade" ? PLAN_RANK[now] >= PLAN_RANK[target] : PLAN_RANK[now] <= PLAN_RANK[target]) return { status: 200, body: { ok: true, already: true } };
  if (now === "diamond") return { status: 400, body: { error: "Diamond is changed from Manage subscription." } };
  const iv = item.price.recurring?.interval;
  const interval = isInterval(iv) ? iv : "month";
  const priceId = (await deps.price(target, interval)) ?? (interval === "year" ? await deps.price(target, "month") : null);
  if (!priceId) return { status: 503, body: { error: "That plan isn't set up yet." } };
  try {
    // The Price names the plan (metadata.tier). Stripe takes no metadata together with pending_if_incomplete.
    const updated = await deps.update(sub.id, {
      items: [{ id: item.id, price: priceId }],
      proration_behavior: PRORATION[kind],
      ...(kind === "upgrade" ? { payment_behavior: "pending_if_incomplete" as const } : {}),
    });
    if ((updated as { pending_update?: unknown } | null)?.pending_update) return { status: 402, body: { error: CARD_REFUSED } };
  } catch (e) {
    if ((e as { type?: string }).type === "StripeCardError") return { status: 402, body: { error: CARD_REFUSED } };
    throw e;
  }
  return { status: 200, body: { ok: true } };
}
