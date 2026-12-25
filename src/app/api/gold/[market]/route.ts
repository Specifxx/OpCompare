import { isCountry } from "@/lib/country";
import { readGold } from "@/lib/gold-file";

// GET /api/gold/US: one market's prepared rows for the Gold and Diamond tools (lib/gold-file.ts), read by a member's browser.
// The CDN keeps it six hours, so a filter or a second member never reaches a function. Never in search.
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { market: string } }) {
  const file = isCountry(params.market) ? await readGold(params.market) : null;
  return new Response(JSON.stringify(file ?? { error: "Nothing for this market yet" }), {
    status: file ? 200 : 404,
    headers: {
      "Content-Type": "application/json",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, max-age=0, must-revalidate",
      ...(file ? { "Vercel-CDN-Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } : {}),
    },
  });
}
