import { getCatalog } from "@/lib/data";
import { checklistCsv } from "@/lib/checklist-csv";

// /sets/<set>/checklist.csv: the set as a file to tick off. Reads the cached catalogue only; the CDN keeps the file a day.
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { slug: string } }) {
  const cat = await getCatalog();
  const set = cat.sets.find((s) => s.slug === params.slug);
  const cards = set ? cat.cards.filter((c) => c.setId === set.id) : [];
  if (!set || !cards.length) return new Response("No such set.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const rows = cards
    .map((c) => ({ number: c.number ?? "", name: c.variant ? `${c.name} (${c.variant})` : c.name, rarity: c.rarity }))
    .sort((a, b) => a.number.localeCompare(b.number, "en", { numeric: true }) || a.name.localeCompare(b.name));
  return new Response(checklistCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="one-piece-${set.slug}-checklist.csv"`,
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400",
      "X-Robots-Tag": "noindex",
    },
  });
}
