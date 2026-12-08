// The TCGplayer side rails' products (owner, 2026-12-08: "for the TCGplayer banner ads … all be sealed products instead of cards,
// and most popular first at the top for both sides"). Sealed products buyable today on TCGplayer (a market price, a photo, not a
// presale), most popular first: lib/home-demand.ts `rankSealed` (their /sealed page's views and buy clicks from data/demand.json,
// times what a click can earn), with exploration off so the order is plain popularity. Pure.
import type { SealedLite } from "./data";
import { rankSealed } from "./home-demand";

export const RAIL_MAX = 10;

export interface RailSealed {
  id: number;
  slug: string;
  name: string;
  imageUrl: string;
  /** TCGplayer's US market price, in cents. */
  marketUsd: number;
  tcgplayerUrl: string;
}

export function railSealed(items: readonly SealedLite[], max = RAIL_MAX): RailSealed[] {
  const ok = items.filter((s) => !s.presale && (s.marketUsd ?? 0) > 0 && !!s.imageUrl && !!s.tcgplayerUrl);
  return rankSealed(ok, { explore: false })
    .slice(0, max)
    .map((s) => ({ id: s.id, slug: s.slug, name: s.name, imageUrl: s.imageUrl!, marketUsd: s.marketUsd!, tcgplayerUrl: s.tcgplayerUrl }));
}
