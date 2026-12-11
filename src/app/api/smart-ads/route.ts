import { NextResponse } from "next/server";
import { getCatalog, getSealedCatalog } from "@/lib/data";
import { cardImage } from "@/lib/images";
import { railSealed } from "@/lib/rail-sealed";
import { buildIndex } from "@/lib/smart-ads";

// The smart ad test's index (lib/smart-ads.ts): per set, its booster box and its three dearest cards, plus popular sealed. Two
// cached loaders (Data Cache reads, never a query), the same JSON for every visitor, kept by the CDN for six hours, asked by the
// browser after hydration (like /api/rail-sealed), so no page's cache life changes. Asked only by visitors in a test arm that
// draws something.
export const dynamic = "force-dynamic";

export async function GET() {
  const index = await Promise.all([getCatalog(), getSealedCatalog()])
    .then(([cat, sealed]) => {
      const byId = new Map(sealed.map((s) => [s.id, s]));
      const popular = railSealed(sealed).flatMap((r) => byId.get(r.id) ?? []);
      return buildIndex(cat.sets, cat.cards, sealed, popular, cardImage.thumb);
    })
    .catch(() => ({ sets: {}, popular: [] }));
  return NextResponse.json(index, {
    headers: { "X-Robots-Tag": "noindex", "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" },
  });
}
