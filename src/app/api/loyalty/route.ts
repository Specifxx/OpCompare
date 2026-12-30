import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/admin-guard";
import { getCurrentUser } from "@/lib/auth";
import { loyaltyCheckIn, myLoyalty, redeemReward } from "@/lib/loyalty-server";
import { rateLimit, tooManyRequests } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Member points (lib/loyalty.ts). POST { action?: "checkin" | "redeem", reward? } -> the signed-in member's points, streak and how far
// the free day of Premium is. With no action it only reads.
const json = (status: number, body: Record<string, unknown>) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json(403, { error: "Cross-site request refused." });
  const user = await getCurrentUser();
  if (!user) return json(401, { error: "Sign in again." });
  const rl = rateLimit(`loyalty:${user.id}`, 30, 60_000);
  if (!rl.ok) return tooManyRequests(rl.retryAfter);
  const body = (await req.json().catch(() => null)) as { action?: unknown; reward?: unknown } | null;
  try {
    if (body?.action === "checkin") await loyaltyCheckIn(user.id);
    else if (body?.action === "redeem") {
      const r = await redeemReward(user, body.reward);
      if (!r.ok) return json(r.status, { error: r.error });
      user.premiumUntil = r.premiumUntil ?? user.premiumUntil;
    }
    return json(200, { ok: true, ...(await myLoyalty(user)) });
  } catch (e) {
    console.warn("[loyalty]", (e as Error).message);
    return json(503, { error: "Couldn't load. Try again." });
  }
}
