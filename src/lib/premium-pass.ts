// One-off Premium passes (owner, 2026-12-11: "once-off premium access, like one day premium access for like $1 … 1 day access,
// 1 week access … like gym memberships … on all of our compare websites"; DECISIONS.md "One-off Premium passes"). The same
// passes and prices as RiftCompare's shared Premium (TCGEmpire lib/premium-pass.ts), on OP Compare's own accounts and Stripe.
//
// Every signed-in member who is not on a subscription may buy, as often as they like, a Day Pass (US$0.99, 24 hours), a Week
// Pass (US$2.99, 7 days) or a Month Pass (US$6.99, 30 days; US$8.99 from 1 March 2027): Premium (the top tier) for that time, charged once, never
// renewed, nothing to cancel. Buying again adds the time to the end of what is left (extend-only). Per day each costs more
// than the plan on purpose. Hard constants, never env; Stripe charges them through inline price_data in a one-off
// ("payment") Checkout, so there is no Price object to create and no owner step. Access ends when premiumUntil passes:
// tierOf compares it with the clock on every request.
//
// Pure: the client, tests and routes import it; the database half is lib/premium-pass-server.ts.

import { silverRisen } from "./plan-tiers";

export const OPEN_PASSES = ["day", "week", "month"] as const;
export type PassKind = (typeof OPEN_PASSES)[number];

export interface PassInfo {
  cents: number;
  label: string;
  name: string;
  title: string;
  line: string;
  cta: string;
  days: number;
}

export const PASSES: Record<PassKind, PassInfo> = {
  day: { cents: 99, label: "US$0.99", name: "OP Compare Premium Day Pass", title: "Day Pass", line: "Everything in Silver for 24 hours. Charged once, never renews.", cta: "Get a Day Pass", days: 1 },
  week: { cents: 299, label: "US$2.99", name: "OP Compare Premium Week Pass", title: "Week Pass", line: "Everything in Silver for 7 days. Charged once, never renews.", cta: "Get a Week Pass", days: 7 },
  month: { get cents() { return silverRisen() ? 899 : 699; }, get label() { return silverRisen() ? "US$8.99" : "US$6.99"; }, name: "OP Compare Premium Month Pass", title: "Month Pass", line: "Everything in Silver for 30 days. Charged once, never renews.", cta: "Get a Month Pass", days: 30 },
};

export function parsePassKind(v: unknown): PassKind | null {
  return v === "day" || v === "week" || v === "month" ? v : null;
}

/** Marks an account that bought a pass (value: the epoch second of its first). */
export function passHolderKey(userId: string): string {
  return `pass:u:${userId}`;
}
/** The end (epoch seconds) of the Premium the account's latest pass gave. */
export function passEndKey(userId: string): string {
  return `pass:end:${userId}`;
}
export function passSoldKey(kind: PassKind): string {
  return `pass:${kind}:sold`;
}

/** The premiumUntil a pass gives, extend-only: its days are added to whatever is later, now or the current end. */
export function passUntil(kind: PassKind, now: number, currentUntil: number | null): number {
  const base = currentUntil !== null && currentUntil > now ? currentUntil : now;
  return base + PASSES[kind].days * 86_400_000;
}

/** "pass" = the time left is a pass's (it ends, nothing renews); "subscription" = any other active Premium; null = none. */
export type PremiumSource = "pass" | "subscription" | null;

export function premiumSource(o: { premiumUntil: number | null; passEnd: number | null; now?: number }): PremiumSource {
  const now = o.now ?? Date.now();
  if (o.premiumUntil === null || o.premiumUntil <= now) return null;
  // A subscription started after the pass moves premiumUntil past the pass's end (extend-only), so it reads as a subscription.
  if (o.passEnd !== null && o.premiumUntil <= o.passEnd + 60_000) return "pass";
  return "subscription";
}

/** May this visitor buy a pass? Anyone signed in whose Premium (if any) is not a subscription's; never an admin. */
export function mayBuyPass(o: { signedIn: boolean; admin: boolean; source: PremiumSource }): boolean {
  return o.signedIn && !o.admin && o.source !== "subscription";
}
