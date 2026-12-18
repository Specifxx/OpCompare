// The TCGplayer side rails' products (owner, 2026-12-08: "for the TCGplayer banner ads … all be sealed products instead of cards,
// and most popular first at the top for both sides"). Sealed products buyable today on TCGplayer (a market price, a photo, not a
// presale), most popular first: lib/home-demand.ts `rankSealed` (their /sealed page's views and buy clicks from data/demand.json,
// times what a click can earn), with exploration off so the order is plain popularity. Pure.
import type { SealedLite } from "./data";
import { HOME_DEMAND, rankSealed } from "./home-demand";
import { CLICK_WEIGHT, demandOf } from "./home-rank";

export const RAIL_MAX = 10;

export interface RailSealed {
  id: number;
  slug: string;
  name: string;
  imageUrl: string;
  /** TCGplayer's US market price, in cents. */
  marketUsd: number;
  tcgplayerUrl: string;
  /** The product's kind ("Booster Case", "Booster Box"…), so the takeover can put cases first (lib/sealed-tier.ts). */
  type?: string;
}

export function railSealed(items: readonly SealedLite[], max = RAIL_MAX): RailSealed[] {
  const ok = items.filter((s) => !s.presale && (s.marketUsd ?? 0) > 0 && !!s.imageUrl && !!s.tcgplayerUrl);
  // Strict popularity (owner, 2026-12-08: "most popular first"): /sealed page views + buy clicks × CLICK_WEIGHT, highest first; the
  // value order only breaks ties and orders products nobody has viewed yet. A stable sort keeps it.
  const pop = (s: SealedLite) => {
    const [views, clicks] = demandOf({ paths: [`/sealed/${s.slug}`], clickKey: s.slug }, HOME_DEMAND);
    return views + clicks * CLICK_WEIGHT;
  };
  return rankSealed(ok, { explore: false })
    .map((s) => ({ s, p: pop(s) }))
    .sort((a, b) => b.p - a.p)
    .map(({ s }) => s)
    .slice(0, max)
    .map((s) => ({ id: s.id, slug: s.slug, name: s.name, imageUrl: s.imageUrl!, marketUsd: s.marketUsd!, tcgplayerUrl: s.tcgplayerUrl, type: s.kind }));
}
