import { getStoreSeries } from "@/lib/data";

// GET /api/price-history/<TCGplayer product id>: the shops' own cheapest price day by day, every market, read by a member's browser
// when they open 30D, 3M or All (lib/history-access.ts). One CDN copy for six hours; never in search.
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const id = /^[1-9]\d{0,8}$/.test(params.id) ? Number(params.id) : null;
  const series = id ? await getStoreSeries(id).catch(() => null) : null;
  return new Response(JSON.stringify(series ?? { error: "Nothing recorded for this product yet" }), {
    status: series ? 200 : 404,
    headers: {
      "Content-Type": "application/json",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Vercel-CDN-Cache-Control": series ? "public, s-maxage=21600, stale-while-revalidate=86400" : "public, s-maxage=300",
    },
  });
}
