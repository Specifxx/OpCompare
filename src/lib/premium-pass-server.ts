// The one-off passes' database and Stripe half (rules in lib/premium-pass.ts). Called only from /api routes and the webhook.
import type Stripe from "stripe";
import { prisma } from "./db";
import { PASSES, parsePassKind, passEndKey, passHolderKey, passSoldKey, passUntil, premiumSource, type PassKind, type PremiumSource } from "./premium-pass";

/** The end (ms) of the Premium the account's latest pass gave, or null. */
export async function passEnd(userId: string): Promise<number | null> {
  const row = await prisma.counter.findUnique({ where: { key: passEndKey(userId) }, select: { value: true } }).catch(() => null);
  return row ? row.value * 1000 : null;
}

export async function premiumSourceFor(u: { id: string; premiumUntil: Date | null }, now: number = Date.now()): Promise<PremiumSource> {
  return premiumSource({ premiumUntil: u.premiumUntil ? u.premiumUntil.getTime() : null, passEnd: await passEnd(u.id), now });
}

/**
 * A renewing plan now holds this account's Premium: forget the pass's end, so the account reads as a subscriber from here on
 * (no pass offered, the billing button shown, no second subscription). Without this, a member whose pass time ran past the
 * plan's first period (two Month Passes, then a monthly plan) kept premiumUntil at the pass's end and still read as a pass
 * holder while Stripe renewed them. Called by stampFromSubscription for a subscription that is entitled now; never fails it.
 */
export async function passSupersededBySubscription(userId: string, entitledUntil: Date, now: number = Date.now()): Promise<void> {
  if (entitledUntil.getTime() <= now) return;
  await prisma.counter.deleteMany({ where: { key: passEndKey(userId) } }).catch(() => {});
}

/** May an entitled account start a subscription checkout? Yes while a pass is its only Premium. */
export async function passMayCheckout(userId: string): Promise<boolean> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, premiumUntil: true } }).catch(() => null);
  return !!u && (await premiumSourceFor(u).catch(() => null)) === "pass";
}

/** The one-off Checkout for a pass: inline price_data, mode "payment", never a subscription. The webhook reads `kind`. */
export function passSessionParams(o: { kind: PassKind; userId: string; email: string; siteUrl: string }): Stripe.Checkout.SessionCreateParams {
  const p = PASSES[o.kind];
  return {
    mode: "payment",
    customer_email: o.email,
    client_reference_id: o.userId,
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: p.cents, product_data: { name: p.name, description: p.line } } }],
    metadata: { kind: "premium_pass", pass: o.kind, userId: o.userId },
    payment_intent_data: { metadata: { kind: "premium_pass", pass: o.kind, userId: o.userId } },
    custom_text: { submit: { message: "One payment, no subscription. It never renews." } },
    success_url: `${o.siteUrl}/premium?pass=1`,
    cancel_url: `${o.siteUrl}/premium#passes`,
    // Stripe's shortest hold, so a stale tab can't pay for a pass hours later.
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
  };
}

/** The webhook's branch for a paid pass: idempotent per Checkout session, extend-only on premiumUntil. */
export async function passPaid(session: Stripe.Checkout.Session, now: number = Date.now()): Promise<"granted" | "duplicate" | "ignored"> {
  const kind = parsePassKind(session.metadata?.pass);
  const userId = session.metadata?.userId;
  if (!kind || !userId || session.payment_status !== "paid") return "ignored";
  const marker = `pass:s:${session.id}`;
  try {
    await prisma.counter.create({ data: { key: marker, value: Math.floor(now / 1000) } });
  } catch {
    return "duplicate";
  }
  try {
    const u = await prisma.user.findUnique({ where: { id: userId }, select: { premiumUntil: true } });
    if (!u) {
      // Paid with nowhere to put it: the marker stays (a retry cannot help). Refund it in Stripe (Payments, search the session id).
      console.error(`[premium-pass] paid ${kind} session ${session.id} for a missing account ${userId}: refund it`);
      return "ignored";
    }
    const until = passUntil(kind, now, u.premiumUntil ? u.premiumUntil.getTime() : null);
    const endSec = Math.floor(until / 1000);
    await prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { premiumUntil: new Date(until), premiumTier: "premium" } }),
      prisma.counter.upsert({ where: { key: passHolderKey(userId) }, create: { key: passHolderKey(userId), value: Math.floor(now / 1000) }, update: {} }),
      prisma.counter.upsert({ where: { key: passEndKey(userId) }, create: { key: passEndKey(userId), value: endSec }, update: { value: endSec } }),
      prisma.counter.upsert({ where: { key: passSoldKey(kind) }, create: { key: passSoldKey(kind), value: 1 }, update: { value: { increment: 1 } } }),
    ]);
    return "granted";
  } catch (e) {
    // Let Stripe's retry try again: the marker must not block it.
    await prisma.counter.delete({ where: { key: marker } }).catch(() => {});
    throw e;
  }
}

/**
 * Premium days earned with member points (lib/loyalty.ts), extend-only. Kept as a pass is: it ends, nothing renews, and its holder
 * may still buy a pass or a plan while it runs. Time that a gift or a plan already gave stays that gift's or plan's.
 */
export async function grantEarnedDays(userId: string, days: number, now: number = Date.now()): Promise<Date | null> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { premiumUntil: true } });
  if (!u || days <= 0) return null;
  const current = u.premiumUntil ? u.premiumUntil.getTime() : null;
  const active = current !== null && current > now;
  const asPass = !active || (await premiumSourceFor({ id: userId, premiumUntil: u.premiumUntil }, now)) === "pass";
  const until = (active ? current : now) + days * 86_400_000;
  const endSec = Math.floor(until / 1000);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { premiumUntil: new Date(until), ...(active ? {} : { premiumTier: "premium" }) }, select: { id: true } }),
    ...(asPass
      ? [
          prisma.counter.upsert({ where: { key: passHolderKey(userId) }, create: { key: passHolderKey(userId), value: Math.floor(now / 1000) }, update: {} }),
          prisma.counter.upsert({ where: { key: passEndKey(userId) }, create: { key: passEndKey(userId), value: endSec }, update: { value: endSec } }),
        ]
      : []),
  ]);
  return new Date(until);
}
