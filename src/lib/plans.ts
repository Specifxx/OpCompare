// The paid plans: names, prices and what each unlocks. Client-safe (no Stripe,
// no Prisma) so the pricing page, the header and the server all read ONE table.
//
// Prices are RiftCompare's (Plus $2.99/mo or $23.99/yr, Premium $4.99/mo or
// $39.99/yr). scripts/stripe-setup.ts creates the Stripe Prices FROM this table,
// with lookup keys, so what the page says and what Stripe charges cannot drift.
// The next Silver rise is PLAN_CENTS_RISE below. To change a price: edit PLAN_CENTS and re-run the "Stripe setup" workflow; it
// creates new Prices and moves the lookup keys onto them. Subscribers already
// on the old Price keep it (its metadata still names its tier).
import {
  DECK_WATCH_LIMIT,
  FREE_DEAL_ROWS,
  FREE_DEMAND_ROWS,
  FREE_PORTFOLIO_LIMIT,
  FREE_RISING_ROWS,
  FREE_WATCHLIST_LIMIT,
  PLUS_TARGET_ALERT_LIMIT,
  SEALED_CHECK_CADENCE,
  SEALED_WATCH_LIMIT_PLUS,
  SET_GAP_CHUNK,
} from "./tier-limits";
import { RISE_AT, riseNoteOn } from "./plan-tiers";

export type Tier = "plus" | "premium";
export type Interval = "month" | "year";

export const TIERS: Tier[] = ["plus", "premium"];
// BRONZE, SILVER, GOLD, DIAMOND (owner, 2026-12-25; DECISIONS.md). What a member may OPEN is still Tier: Premium is sold under the
// name Silver, Gold and Diamond open everything Premium does, and Plus is no longer sold (its members keep it, at their price).
// PlanKey is what a subscription PAYS FOR and what User.premiumTier stores: tierOf() reads gold and diamond as Premium, levelOf()
// (lib/premium.ts) reads which of the three plans it is. The page's own copy of the prices is lib/plan-tiers.ts (tests/gold.test.ts).
export type PlanKey = Tier | "gold" | "diamond";
export const PLAN_KEYS: PlanKey[] = ["plus", "premium", "gold", "diamond"];
export const PLAN_NAMES: Record<PlanKey, string> = { plus: "Plus", premium: "Silver", gold: "Gold", diamond: "Diamond" };
export const PLAN_RANK: Record<PlanKey, number> = { plus: 1, premium: 2, gold: 3, diamond: 4 };
export function isPlanKey(v: unknown): v is PlanKey {
  return v === "gold" || v === "diamond" || isTier(v);
}
export const INTERVALS: Interval[] = ["month", "year"];
export const TIER_NAMES: Record<Tier, string> = { plus: "Plus", premium: "Silver" };
export const TIER_RANK: Record<Tier, number> = { plus: 1, premium: 2 };

export const PLAN_CURRENCY = "usd";
/** What Silver cost until 1 January 2027 and what its first members still pay: the Price under the plain lookup key. */
export const PREMIUM_FIRST_CENTS: Record<Interval, number> = { month: 499, year: 3999 };
/** The prices sold until the next rise (and kept by everyone who subscribes before it). */
export const PLAN_CENTS: Record<Tier, Record<Interval, number>> = {
  plus: { month: 299, year: 2399 },
  premium: { month: 599, year: 4999 },
};

export const UPPER_CENTS: Record<"gold" | "diamond", Record<Interval, number>> = {
  gold: { month: 999, year: 7999 },
  diamond: { month: 7999, year: 79999 },
};

// SILVER'S PRICE RISES, each for NEW members only; nothing re-prices a subscription. 1 January 2027 (owner, 2026-12-12: "Yes, same rise on
// OP"): US$4.99 / 39.99 to 5.99 / 49.99. 1 March 2027, 00:00 Sydney (owner, 2027-01-01: "schedule the next price increase for March
// 2027"): to US$7.79 / 64.99 ("like a 30% price rise"), with RiftCompare's. Each has its OWN lookup keys beside the old ones (scripts/stripe-setup.ts), so the switch
// happens by the clock with no Stripe or Vercel step on the day; until a Price exists checkout keeps selling the one before it.
export const PREMIUM_RISE_CUTOVER_MS = RISE_AT; // lib/plan-tiers.ts
export const PLAN_CENTS_RISE: Record<Tier, Record<Interval, number>> = {
  plus: PLAN_CENTS.plus,
  premium: { month: 779, year: 6499 },
};
export const premiumRisen = (now = Date.now()) => now >= PREMIUM_RISE_CUTOVER_MS;
/** The note about it shows until the cutover. */
export const premiumRiseAnnounced = (now = Date.now()) => riseNoteOn(now);
/** What a NEW subscriber pays now. Read per call, so a long-lived server instance switches at the cutover. */
export const planCents = (plan: PlanKey, interval: Interval, now = Date.now()) =>
  plan === "gold" || plan === "diamond" ? UPPER_CENTS[plan][interval] : (premiumRisen(now) ? PLAN_CENTS_RISE : PLAN_CENTS)[plan][interval];

/** Stripe metadata every OP Compare Price and subscription carries. */
export const STRIPE_SITE = "opcompare";
/** The lookup key of a plan's first Price (every plan but Silver is still sold at it). */
export const baseLookupKey = (tier: PlanKey, interval: Interval) => `opcompare_${tier}_${interval}`;
/** The lookup keys of Silver's Prices since 1 January 2027 and from 1 March 2027. */
export const nowLookupKey = (interval: Interval) => `opcompare_premium_${interval}_2027`;
export const riseLookupKey = (interval: Interval) => `opcompare_premium_${interval}_${PLAN_CENTS_RISE.premium[interval]}_2027_03`;
/** The lookup key a NEW subscriber is sold now. */
export const lookupKey = (tier: PlanKey, interval: Interval, now = Date.now()) =>
  tier !== "premium" ? baseLookupKey(tier, interval) : premiumRisen(now) ? riseLookupKey(interval) : nowLookupKey(interval);

export function isTier(v: unknown): v is Tier {
  return v === "plus" || v === "premium";
}
export function isInterval(v: unknown): v is Interval {
  return v === "month" || v === "year";
}

export const usd = (cents: number) => `$${(cents / 100).toFixed(2)}`;
export const planPrice = (tier: PlanKey, interval: Interval) => usd(planCents(tier, interval));
export const perMonth = (tier: PlanKey) => usd(Math.round(planCents(tier, "year") / 12));
export const annualSavingPct = (tier: PlanKey) => Math.round((1 - planCents(tier, "year") / (planCents(tier, "month") * 12)) * 100);

/** Rows a free account sees in Deal Finder; signed-out visitors see none (defined in lib/tier-limits.ts). */
export { FREE_DEAL_ROWS };

// RiftCompare's taglines (PremiumPricingCards).
export const PLAN_PITCH: Record<Tier, string> = {
  plus: "Price watches and an unlimited binder",
  premium: "Plans which stores to buy from",
};

// THE LINEUP — the same entitlements as TIER_COMPARISON's rows, in a few words
// each, four bullets a card (RiftCompare's PremiumPricingCards, wave 2,
// 2026-10-03). Premium keeps the ads (owner, 2026-12-01), so no bullet mentions them.
// Every number is the enforced constant. Prices are unchanged.
export const PLAN_FEATURES: Record<Tier, string[]> = {
  plus: ["Every Deal Finder deal, in all six markets", "No watchlist or portfolio limit", `Target alerts on up to ${PLUS_TARGET_ALERT_LIMIT} cards`, `Sealed watches on up to ${SEALED_WATCH_LIMIT_PLUS} products`],
  premium: ["Every deal, no limits, target-price and sealed alerts", "Best Basket: the cheapest store-by-store plan", "Full Rising Cards and Demand Finder", `Deck price watch on up to ${DECK_WATCH_LIMIT} lists`],
};

// THE TIER COMPARISON — RiftCompare's TIER_COMPARISON,
// ported in wave 2 (2026-10-03): eighteen rows, each a real entitlement whose
// gate lives in code, and every number is the enforced constant from
// lib/tier-limits.ts (never typed here). tests/access-tiers.test.ts and
// tests/premium-tiers.test.ts read the rows against those constants and the
// dashboard's tool list. `false` renders a dash (✗ in the dialog), `true` a
// tick, a string as-is.
//
// One Piece adaptations: "OP Compare Index"; no at-RRP row text (OP Compare has
// no MSRP table, lib/alert-limits.ts SEALED_RRP_MARKETS = []); the deck watch
// "alerts" rather than "emails" (email is off until a mailer is configured).
export type TierRow = {
  feature: string;
  account: boolean | string;
  plus: boolean | string;
  premium: boolean | string;
};

export const TIER_COMPARISON: TierRow[] = [
  { feature: "Compare prices across every store", account: true, plus: true, premium: true },
  { feature: "Full card database, charts & search", account: true, plus: true, premium: true },
  { feature: "Deck & list pricer, trade calculator & box EV", account: true, plus: true, premium: true },
  { feature: "OP Compare Index & weekly price movers", account: true, plus: true, premium: true },
  { feature: "Watchlist & new-low alerts", account: `${FREE_WATCHLIST_LIMIT} cards`, plus: "Unlimited", premium: "Unlimited" },
  { feature: "Portfolio — value, P&L, CSV & replacement cost", account: `${FREE_PORTFOLIO_LIMIT} cards`, plus: "Unlimited", premium: "Unlimited" },
  { feature: "Set tracker — what your binder is missing and the cheapest listing to finish", account: `Up to ${FREE_PORTFOLIO_LIMIT} cards`, plus: "Whole sets, no limit", premium: "Whole sets, no limit" },
  { feature: "Deal Finder", account: `Top ${FREE_DEAL_ROWS}`, plus: "Full list + only my cards", premium: "Full list + only my cards" },
  { feature: "Rising Cards", account: `Top ${FREE_RISING_ROWS}`, plus: `Top ${FREE_RISING_ROWS}`, premium: "Full list" },
  { feature: "Target-price alerts after every price update", account: false, plus: `Up to ${PLUS_TARGET_ALERT_LIMIT}`, premium: "Unlimited" },
  { feature: "Best Basket — cheapest delivered order for a list", account: false, plus: false, premium: "Store-by-store plan" },
  { feature: "Buy this list — deck or watchlist, skipping cards you own", account: false, plus: false, premium: "Store-by-store plan" },
  { feature: "Finish this set — store-by-store plan for what's missing, postage included", account: false, plus: false, premium: `Store-by-store plan, up to ${SET_GAP_CHUNK} cards` },
  { feature: "Minimum condition — NM only or LP or better, in the plan and the deck watch", account: false, plus: false, premium: true },
  { feature: "Demand Finder — most searched & viewed cards", account: `Top ${FREE_DEMAND_ROWS} searched`, plus: `Top ${FREE_DEMAND_ROWS} searched`, premium: true },
  { feature: `Sealed watches — restock and price alerts, checked ${SEALED_CHECK_CADENCE}`, account: false, plus: `Up to ${SEALED_WATCH_LIMIT_PLUS}`, premium: "Unlimited" },
  { feature: "Deck price watch — an alert when a deck's delivered total drops", account: false, plus: false, premium: true },
  // 2026-12-03 (owner): the advanced sealed sort, visible and padlocked for free accounts (components/SealedSort.tsx).
  { feature: "Advanced sealed sort — Most under TCGplayer market", account: false, plus: true, premium: true },
  // Kept LAST (RiftCompare): the most broadly understood reason to pay at all.
];

/**
 * How much of Deal Finder a visitor gets (RiftCompare: "Deal Finder gives free
 * visitors nothing", 2026-09-22). The limit is applied in the QUERY, never with
 * CSS, so locked rows never reach the page's HTML.
 */
export type DealAccess = "none" | "top3" | "full";
export function dealAccess(signedIn: boolean, tier: Tier | null): DealAccess {
  if (tier) return "full";
  return signedIn ? "top3" : "none";
}
