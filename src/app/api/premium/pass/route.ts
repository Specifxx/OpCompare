import { sameOrigin } from "@/lib/admin-guard";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { recordCheckoutStart } from "@/lib/beacons";
import { mayBuyPass, parsePassKind } from "@/lib/premium-pass";
import { passSessionParams, premiumSourceFor } from "@/lib/premium-pass-server";
import { SITE_URL } from "@/lib/site";
import { stripe, stripeEnabled } from "@/lib/stripe";

export const dynamic = "force-dynamic";

// POST {pass: "day" | "week" | "month"} → {url} of a one-off Stripe Checkout (lib/premium-pass.ts). Signed in only: a pass is
// time on one account. A subscriber is refused (their plan already has every feature). The webhook grants the time.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!stripeEnabled()) return NextResponse.json({ error: "Checkout isn't open yet." }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { pass?: unknown };
  const kind = parsePassKind(body.pass);
  if (!kind) return NextResponse.json({ error: "Pick a pass." }, { status: 400 });
  const source = await premiumSourceFor(user).catch(() => "subscription" as const);
  if (!mayBuyPass({ signedIn: true, admin: user.isAdmin, source })) {
    return NextResponse.json({ error: "Your subscription already includes everything a pass gives." }, { status: 409 });
  }
  try {
    const session = await stripe().checkout.sessions.create(passSessionParams({ kind, userId: user.id, email: user.email, siteUrl: SITE_URL }));
    await recordCheckoutStart(null, "premium", user.id).catch(() => {});
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("[pass checkout]", (e as Error).message);
    return NextResponse.json({ error: "Checkout could not start. Please try again." }, { status: 502 });
  }
}
