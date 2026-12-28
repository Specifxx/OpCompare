import { NextResponse } from "next/server";
import { DEFAULT_COUNTRY, isCountry } from "@/lib/country";
import { getCatalog, getSealedCatalog, getSealedEbayTops } from "@/lib/data";
import { homePicks } from "@/lib/home-ads";

// The sealed products of the home page's ads and "Suggested for you" (owner, 2026-12-28; lib/home-ads.ts): TCGplayer's US market prices
// and the eBay listings the daily pass already stored for ?c=<market>. Cached loaders only (no query, no eBay call), the same JSON for
// every visitor of a market, kept by the CDN for six hours and asked by the browser, so no page's cache life changes.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const c = new URL(req.url).searchParams.get("c");
  const market = isCountry(c) ? c : DEFAULT_COUNTRY;
  const picks = await Promise.all([getSealedCatalog(), getSealedEbayTops(), getCatalog()])
    .then(([all, tops, cat]) => homePicks(all, tops, market, (id) => cat.setById.get(id)?.code))
    .catch(() => null);
  return NextResponse.json(picks ?? { tcg: [], ebay: [] }, {
    headers: { "X-Robots-Tag": "noindex", "Cache-Control": picks ? "public, s-maxage=21600, stale-while-revalidate=86400" : "public, s-maxage=60" },
  });
}
