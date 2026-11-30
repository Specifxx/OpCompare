import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { sameOrigin } from "@/lib/admin-guard";
import { setAvatarPick } from "@/lib/accounts";
import { checkAvatarPick } from "@/lib/avatars";

export const dynamic = "force-dynamic";

// POST { pick } — the signed-in account's profile picture (lib/avatars.ts): one of our drawings, "photo" for the Google or
// Discord picture, or "" to go back to the default. Never an upload. Same origin only.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { pick?: unknown } | null;
  const c = checkAvatarPick(body?.pick);
  if (!c.ok) return NextResponse.json({ error: c.error }, { status: 400 });
  try {
    await setAvatarPick(user.id, c.pick);
  } catch {
    return NextResponse.json({ error: "Couldn't save just now. Try again later." }, { status: 503 });
  }
  return NextResponse.json({ ok: true, avatarPick: c.pick }, { headers: { "Cache-Control": "no-store" } });
}
