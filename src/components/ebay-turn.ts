// eBay's turn in the side rails and in the strip under a page's title (owner, 2026-12-30: "get more eBay ads more attention"): the same
// sealed products as TCGplayer's tiles, on eBay. The price is a listing the daily pass already stored for the visitor's market
// (/api/home-picks, still fresh, CDN-held; no eBay call), else the tile is a tagged eBay search with no price.
import { ebayAffiliateUrl, ebaySearchUrl } from "@/lib/affiliate";
import type { Country } from "@/lib/country";
import type { HomePick } from "@/lib/home-ads";
import type { RailSealed } from "@/lib/rail-sealed";
import { fmt } from "./PhoneDockAds";

export type TurnTile = { key: number; card: string; href: string; image: string; name: string; price: string | null; retailer: string };

/** The tiles in the order they are dealt, TCGplayer first in every pair (owner, 2027-01-02): where only the first of a pair has a stored eBay
 *  listing, the two swap, so eBay's tile carries a price instead of a search. No other tile moves. Pure. */
export function dealPairs(items: readonly RailSealed[], held: readonly HomePick[]): RailSealed[] {
  const has = new Set(held.map((p) => p.key));
  const out = [...items];
  for (let i = 0; i + 1 < out.length; i += 2) if (has.has(out[i].slug) && !has.has(out[i + 1].slug)) [out[i], out[i + 1]] = [out[i + 1], out[i]];
  return out;
}

/** One product on the visitor's own eBay. `spot` names the place in the tag: gutter_us, title_uk… Pure. */
export function ebayTurn(s: RailSealed, held: readonly HomePick[], country: Country, spot: "gutter" | "title"): TurnTile {
  const p = held.find((x) => x.key === s.slug);
  const tag = `${spot}_${country.toLowerCase()}`;
  return {
    key: s.id, card: s.slug, image: s.imageUrl, name: s.name, retailer: `ebay_${spot}`,
    href: p ? ebayAffiliateUrl(p.url, tag) : ebaySearchUrl(country, `One Piece ${s.name}`, tag),
    price: p ? fmt(p.priceCents, p.currency) : null,
  };
}
