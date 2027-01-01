import { sameOrigin } from "@/lib/admin-guard";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { recordCheckoutStart } from "@/lib/beacons";
import { checkoutParams, parseStore } from "@/lib/checkout-params";
import { isPlanClickSurface } from "@/lib/nudge-surface";
import { isInterval, isPlanKey } from "@/lib/plans";
import { isPremium, levelOf } from "@/lib/premium";
import { giftPassMayCheckout } from "@/lib/premium-gift-pass-access";
import { passMayCheckout } from "@/lib/premium-pass-server";
import { planInterval, sanitizeBackPath } from "@/lib/premium-start";
import { saleHonoured } from "@/lib/premium-sale";
import { ensureSaleCoupon } from "@/lib/sale-coupon";
import { SITE_URL } from "@/lib/site";
import { priceIdFor, stripe, stripeEnabled } from "@/lib/stripe";

export const dynamic = "force-dynamic";

// POST {tier, interval | plan, surface?, back?} → {url} of a hosted Stripe
// Checkout page. `surface` (validated, lib/nudge-surface.ts) and `back`
// (sanitized, lib/premium-start.ts) ride on the Session and subscription
// metadata, and the start is recorded as PremiumClick{source:"checkout"}
// (RiftCompare's checkout attribution, wave 2).
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!stripeEnabled()) return NextResponse.json({ error: "Subscriptions aren't open yet." }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { tier?: unknown; interval?: unknown; plan?: unknown; surface?: unknown; back?: unknown; storeName?: unknown; storeUrl?: unknown };
  // Plus is no longer sold (2026-12-25): an old button or tab that still asks for it gets Silver, which has everything in it.
  const tier = isPlanKey(body.tier) && body.tier !== "plus" ? body.tier : "premium";
  // A member changes plan in place (/premium's member card), never with a second subscription. Diamond is the one exception: it is a
  // store's own plan, and the card says to turn the smaller one off once it runs.
  // The emailed 3-day pass (lib/premium-gift-pass.ts) is a gift: its holder may still subscribe while it is their only Premium.
  // So may a one-off pass holder (lib/premium-pass.ts); the subscription's extend-only stamp keeps the later end.
  const level = levelOf(user);
  const toDiamond = tier === "diamond" && level !== "diamond";
  if (isPremium(user) && !user.isAdmin && !toDiamond && !(await giftPassMayCheckout(user.id)) && !(await passMayCheckout(user.id))) return NextResponse.json({ error: "You're already a member. Change your plan in Your subscription, at the top of the page." }, { status: 409 });
  const store = tier === "diamond" ? parseStore(body.storeName, body.storeUrl) : null;
  if (tier === "diamond" && !store) return NextResponse.json({ error: "Add your store's name and website first." }, { status: 400 });
  const interval = isInterval(body.interval) ? body.interval : body.plan === "annual" || body.plan === "monthly" ? planInterval(body.plan) : "month";
  const surface = isPlanClickSurface(body.surface) ? body.surface : null;
  const back = typeof body.back === "string" ? sanitizeBackPath(body.back) : null;
  try {
    const priceId = await priceIdFor(tier, interval);
    if (!priceId) return NextResponse.json({ error: "Subscriptions aren't open yet." }, { status: 503 });
    // The New Year offer (lib/premium-sale.ts). If its coupon cannot be had this fails, never at full price.
    const sale = tier !== "diamond" && saleHonoured() ? await ensureSaleCoupon(stripe()) : null;
    const session = await stripe().checkout.sessions.create(checkoutParams({ priceId, tier, interval, user, siteUrl: SITE_URL, surface, back, store, sale }));
    await recordCheckoutStart(surface, tier, user.id).catch(() => {});
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("[checkout]", (e as Error).message);
    return NextResponse.json({ error: "Checkout could not start. Please try again." }, { status: 502 });
  }
}
