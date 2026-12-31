import { NextResponse } from "next/server";
import { freeHistory, getCatalog, getEbayPanel, getProductHistory, getSealedCatalog, getSealedDetail, getSealedEbayTops } from "@/lib/data";
import { caseBuyFor } from "@/lib/case-buy";
import { quickEbayListings, sealedTcgAds } from "@/lib/quick-ads";
import { sealedQuickViewPayload } from "@/lib/sealed-quick-view";

// The sealed QuickView's data: one product's facts and every market's offers
// (affiliate-tagged), market-independent so one CDN entry serves every visitor,
// six hours and a day stale (cost, 2026-11-05; the offers change once a day).
// Reads only data.ts loaders (a Data Cache read, never a query).
export const dynamic = "force-dynamic";

const SLUG = /^[a-z0-9-]{1,160}$/;

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  if (!SLUG.test(params.slug)) return NextResponse.json({ error: "not found" }, { status: 404 });
  const s = await getSealedDetail(params.slug);
  if (!s) return NextResponse.json({ error: "not found" }, { status: 404, headers: { "Cache-Control": "public, s-maxage=300" } });
  const cat = await getCatalog().catch(() => null);
  const set = s.setId != null ? cat?.setById.get(s.setId) ?? null : null;
  // The price history chart in the panel: the sealed page's own free week (lib/history-access.ts); a failed read is no chart, not an error.
  const { points: history, recorded } = await freeHistory(s.id, await getProductHistory(s.id).catch(() => []));
  // The popup's two ad blocks (owner, 2026-12-28): the listings the eBay pass stored, and this product then its set's on TCGplayer.
  const ebayListings = quickEbayListings((await getEbayPanel(s.id).catch(() => null))?.listings ?? []);
  const all = await getSealedCatalog().catch(() => []);
  const tcgAds = sealedTcgAds(s, all);
  const kase = caseBuyFor(s, all, s.kind === "Booster Box" ? await getSealedEbayTops().catch(() => ({})) : {});
  const payload = sealedQuickViewPayload(s, set ? { code: set.code, name: set.name, slug: set.slug } : null);
  return NextResponse.json({ ...payload, history, recorded, ...(ebayListings.length ? { ebayListings } : {}), ...(tcgAds ? { tcgAds } : {}), ...(kase ? { kase } : {}) }, {
    headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" },
  });
}
