import { MARKETS, type Country } from "@/lib/country";
import { getHomePeek, getSealedCatalog, type SealedLite } from "@/lib/data";
import { movingBoards, type MovingBoard } from "@/lib/home-moving";
import type { TopDeals } from "@/lib/top-deals";
import { MovingBoards } from "./MovingBoards";

/**
 * The home page's one section of moving prices (owner, 2026-12-28: "have all of that inside the see what's moving before you buy ... and get
 * rid of the need to have multiple of the same thing"). It took the place of the box shelf, Today's Top Deals and the look inside Premium.
 * Cached loaders only, no query. Every market's boards ride in the cached page; the browser picks one.
 */
export async function HomeMoving({ dealsByCountry, lockCountry }: { dealsByCountry: Record<Country, TopDeals>; lockCountry?: Country }) {
  const [gold, sealed] = await Promise.all([getHomePeek().catch(() => null), getSealedCatalog().catch(() => [] as SealedLite[])]);
  const byMarket = Object.fromEntries((lockCountry ? [lockCountry] : MARKETS).map((m) => [m, movingBoards(gold?.[m], dealsByCountry[m], sealed, m)])) as Partial<Record<Country, MovingBoard[]>>;
  const savings = Object.fromEntries(Object.entries(dealsByCountry).map(([m, d]) => [m, d.savingsTotal])) as Record<Country, number>;
  return <MovingBoards byMarket={byMarket} savings={savings} lockCountry={lockCountry} />;
}
