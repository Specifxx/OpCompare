import { NextResponse } from "next/server";
import { getSealedCatalog } from "@/lib/data";
import { railSealed, railSealedS0 } from "@/lib/rail-sealed";

// The TCGplayer side rails' sealed products, most popular first (owner, 2026-12-08; lib/rail-sealed.ts). One cached loader (a
// Data Cache read, never a query), the same JSON for every visitor, kept by the CDN for six hours, asked by the browser after
// hydration like /api/chase, so no page's cache life changes.
export const dynamic = "force-dynamic";

// The ad blocks get the boxes and cases order (lib/rail-sealed.ts railSealedS0: popular set first, then case, box, bundle).
// ?k=takeover (the takeover pop-up, owner 2026-12-18: boxes and cases, cases first): a deeper list, so the cases are in it.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const takeover = q.get("k") === "takeover";
  // ?set=<id> (2026-12-27): a set's own page asks for that set's products first. Digits only, so the CDN keeps one copy a set.
  const set = /^\d{1,6}$/.test(q.get("set") ?? "") ? Number(q.get("set")) : null;
  const items = await getSealedCatalog()
    .then((all) => (takeover ? railSealed(all, 40) : railSealedS0(all, undefined, set)))
    .catch(() => []);
  return NextResponse.json(items, {
    headers: { "X-Robots-Tag": "noindex", "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" },
  });
}
