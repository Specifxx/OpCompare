import { NextResponse } from "next/server";
import { adminJsonBody, adminLog, requireAdminApi } from "@/lib/admin";
import { normalizeEmail, unsubscribeEverywhere } from "@/lib/email-preferences";

export const dynamic = "force-dynamic";

// POST { email } — take an address off every OP Compare list (price alerts, news and offers, the newsletter, release alerts) for
// a reader who asked by email. Keeps their account and watchlist; sends nothing. Admin session (or script bearer) only, audited.
export async function POST(req: Request) {
  const gate = await requireAdminApi(req, { mutation: true });
  if (gate instanceof NextResponse) return gate;
  const body = await adminJsonBody(req);
  if (body instanceof NextResponse) return body;
  const email = normalizeEmail(body?.email);
  if (!email) return NextResponse.json({ error: "Enter the address to unsubscribe" }, { status: 400 });
  const r = await unsubscribeEverywhere(email, "admin");
  adminLog(gate, "unsubscribe-email", { email: r.email, newsletterRemoved: r.newsletterRemoved, releaseAlertsRemoved: r.releaseAlertsRemoved });
  return NextResponse.json({ ok: true, ...r });
}
