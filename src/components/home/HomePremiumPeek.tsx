import { getHomePeek } from "@/lib/data";
import { MarketPeek } from "./MarketPeek";

/** The home page's look inside Premium (owner, 2026-12-25): today's first rows of three Gold tools; nothing until there is a file. */
export async function HomePremiumPeek() {
  const byMarket = await getHomePeek().catch(() => null);
  return byMarket ? <MarketPeek byMarket={byMarket} /> : null;
}
