import { NextResponse } from "next/server";
import { getSealedCatalog } from "@/lib/data";
import { railSealed } from "@/lib/rail-sealed";

// The TCGplayer side rails' sealed products, most popular first (owner, 2026-12-08; lib/rail-sealed.ts). One cached loader (a
// Data Cache read, never a query), the same JSON for every visitor, kept by the CDN for six hours, asked by the browser after
// hydration like /api/chase, so no page's cache life changes.
export const dynamic = "force-dynamic";

export async function GET() {
  const items = await getSealedCatalog()
    .then((all) => railSealed(all))
    .catch(() => []);
  return NextResponse.json(items, {
    headers: { "X-Robots-Tag": "noindex", "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" },
  });
}
