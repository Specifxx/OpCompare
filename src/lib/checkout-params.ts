// The Stripe Checkout Session for a subscription, as a pure function so
// tests/premium.test.ts and tests/checkout-params.test.ts can pin it. Ported
// from RiftCompare without its intro-offer branch; the trial came back on 2026-12-30 (trialFor).
//
// Wave 2 (2026-10-03): checkout ATTRIBUTION and the RETURN PATH. `surface` (the
// wall, nudge or limit that sent the buyer, validated by isPlanClickSurface)
// and `back` (where they were, sanitizeBackPath) ride on the Session AND the
// subscription metadata; success lands on /premium/welcome with `back`, and a
// cancel at Stripe returns to `back` (else /premium).
import { TRIAL_DAYS } from "./plan-tiers";
import { PLAN_NAMES, STRIPE_SITE, type Interval, type PlanKey } from "./plans";

/**
 * The free days a checkout starts with (owner, 2026-12-30: "Let's give people a 7-day trial ... $0 today"; there was none from
 * 2026-12-03). Card taken by Stripe Checkout, once per person: an account that has been through a checkout before has a Stripe
 * customer. Never on Diamond.
 */
export const trialFor = (tier: PlanKey, stripeCustomerId: string | null | undefined): number => (tier === "diamond" || stripeCustomerId ? 0 : TRIAL_DAYS);

export interface CheckoutInput {
  priceId: string;
  tier: PlanKey;
  interval: Interval;
  user: { id: string; email: string; stripeCustomerId: string | null };
  siteUrl: string;
  /** A validated surface (isPlanClickSurface), or null. */
  surface?: string | null;
  /** A sanitized same-origin path (sanitizeBackPath), or null. */
  back?: string | null;
  /** Diamond only: the store it is for, so we can point its reports at the right shop. */
  store?: { name: string; url: string } | null;
  /** The New Year offer's coupon id (lib/premium-sale.ts), or null. Never on Diamond. */
  sale?: string | null;
}

/** A store's name and website as typed on the Diamond card, or null when either is not usable. */
export function parseStore(name: unknown, url: unknown): { name: string; url: string } | null {
  const n = typeof name === "string" ? name.trim().slice(0, 80) : "";
  const raw = typeof url === "string" ? url.trim().slice(0, 200) : "";
  try {
    const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    return n && /^https?:$/.test(u.protocol) && /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(u.hostname) ? { name: n, url: u.hostname } : null;
  } catch {
    return null;
  }
}

export function checkoutParams(i: CheckoutInput) {
  const meta: Record<string, string> = { site: STRIPE_SITE, kind: "oc_premium", userId: i.user.id, tier: i.tier, interval: i.interval };
  if (i.surface) meta.surface = i.surface;
  if (i.back) meta.back = i.back;
  if (i.store) Object.assign(meta, { storeName: i.store.name, storeUrl: i.store.url });
  const sale = i.tier === "diamond" ? null : i.sale;
  if (sale) meta.sale = sale;
  const backQ = i.back ? `&back=${encodeURIComponent(i.back)}` : "";
  return {
    mode: "subscription" as const,
    line_items: [{ price: i.priceId, quantity: 1 }],
    ...(i.user.stripeCustomerId ? { customer: i.user.stripeCustomerId } : { customer_email: i.user.email }),
    client_reference_id: i.user.id,
    metadata: meta,
    subscription_data: {
      metadata: meta,
      description: `OP Compare ${PLAN_NAMES[i.tier]}`,
      ...(trialFor(i.tier, i.user.stripeCustomerId) ? { trial_period_days: trialFor(i.tier, i.user.stripeCustomerId) } : {}),
    },
    // Stripe takes one or the other, so a checkout with the offer has no box for a second code.
    ...(sale ? { discounts: [{ coupon: sale }] } : { allow_promotion_codes: true }),
    success_url: `${i.siteUrl}/premium/welcome?session_id={CHECKOUT_SESSION_ID}${backQ}`,
    cancel_url: `${i.siteUrl}${i.back ?? "/premium"}`,
  };
}
