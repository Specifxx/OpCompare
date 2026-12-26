// The Stripe Checkout Session for a subscription, as a pure function so
// tests/premium.test.ts and tests/checkout-params.test.ts can pin it. Ported
// from RiftCompare without its intro-offer branch; the trial came back on 2026-11-19 and went again on 2026-12-03 (TRIAL_DAYS = 0).
//
// Wave 2 (2026-10-03): checkout ATTRIBUTION and the RETURN PATH. `surface` (the
// wall, nudge or limit that sent the buyer, validated by isPlanClickSurface)
// and `back` (where they were, sanitizeBackPath) ride on the Session AND the
// subscription metadata; success lands on /premium/welcome with `back`, and a
// cancel at Stripe returns to `back` (else /premium).
import { PLAN_NAMES, STRIPE_SITE, type Interval, type PlanKey } from "./plans";

/**
 * NO TRIAL since 2026-12-03 (owner: the trial converted badly and the free 3-day pass already gives a taste, so "just get rid of
 * the trial"). It was 14 days, card taken by Stripe Checkout, from 2026-11-19. 0 means checkout charges the plan at once. Trials
 * already running live on their Stripe subscriptions and are untouched (`trialing` still entitles, stripe-entitlement.ts).
 */
export const TRIAL_DAYS = 0;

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
      ...(TRIAL_DAYS > 0 && !i.user.stripeCustomerId ? { trial_period_days: TRIAL_DAYS } : {}),
    },
    allow_promotion_codes: true,
    success_url: `${i.siteUrl}/premium/welcome?session_id={CHECKOUT_SESSION_ID}${backQ}`,
    cancel_url: `${i.siteUrl}${i.back ?? "/premium"}`,
  };
}
