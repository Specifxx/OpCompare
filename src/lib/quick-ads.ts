// The quick views' two ad blocks (components/QuickAds.tsx; owner, 2026-12-28), as plain data built by the quick-view routes from what the
// site already holds: the stored eBay panel (lib/listing-panel.ts) and TCGplayer's own market price. Nothing here calls eBay or
// TCGplayer, and nothing here is a price row: display only, never ranked, never "the cheapest". Pure; tests/quick-ads.test.ts.
import { affiliateUrl } from "./affiliate";
import type { CardLite, SealedLite } from "./data";
import { rankCards } from "./home-demand";
import { cardImage } from "./images";
import type { PanelListing } from "./listing-panel";
import { railSealedS0 } from "./rail-sealed";

/** eBay listings a market, and TCGplayer listings a product (the panel stores at most eight). */
export const QUICK_EBAY_MAX = 8;
export const QUICK_TCG_MAX = 5;
/** One sub id, retailer and surface for the quick views' TCGplayer listings, so their clicks read on their own. */
export const QUICK_TCG_TAG = "tcgplayer_quickview";
/** The same listings on the item pages (owner, 2026-12-30). */
export const ITEM_TCG_TAG = "tcgplayer_item";

const TCG_SEARCH = "https://www.tcgplayer.com/search/one-piece-card-game/product?productLineName=one-piece-card-game&view=grid";

/** One TCGplayer listing tile: always US$. */
export interface QuickTcgTile {
  slug: string;
  name: string;
  imageUrl: string;
  /** TCGplayer's US market price, in US cents. */
  marketUsd: number;
  /** Affiliate-tagged on the server. */
  href: string;
}

export interface QuickTcgAds {
  tiles: QuickTcgTile[];
  /** "See all": TCGplayer's own search, tagged the same way. */
  searchHref: string;
  /** The click name (sub id and data-retailer) of the surface that draws them. */
  tag?: string;
}

/** The stored panel's listings for the popup: each market's first eight in the panel's order, without the capture time. */
export function quickEbayListings(listings: readonly PanelListing[], max = QUICK_EBAY_MAX): PanelListing[] {
  const perMarket = new Map<string, number>();
  return [...listings]
    .sort((a, b) => a.rank - b.rank)
    .filter((l) => {
      const n = perMarket.get(l.market) ?? 0;
      perMarket.set(l.market, n + 1);
      return n < max;
    })
    .map(({ u: _u, ...l }) => l);
}

const ads = (tiles: QuickTcgTile[], loc: string, sealed: boolean, tag: string): QuickTcgAds | null =>
  tiles.length ? { tiles, searchHref: affiliateUrl(TCG_SEARCH + (sealed ? "&ProductTypeName=Sealed+Products" : ""), tag, loc), tag } : null;

/** This card on TCGplayer first, then its set's most wanted cards. Null when TCGplayer prices none of them. */
export function cardTcgAds(self: { id: number; setId: number }, cards: readonly CardLite[], max = QUICK_TCG_MAX, tag = QUICK_TCG_TAG): QuickTcgAds | null {
  const ok = cards.filter((c) => c.setId === self.setId && c.hasImage && (c.marketUsd ?? 0) > 0);
  const own = ok.filter((c) => c.id === self.id);
  const picks = [...own, ...rankCards(ok.filter((c) => c.id !== self.id))].slice(0, max);
  return ads(
    picks.map((c) => ({
      slug: c.slug,
      name: `${c.name}${c.variant ? ` (${c.variant})` : ""}${c.number ? ` ${c.number}` : ""}`,
      imageUrl: cardImage.thumb(c.id),
      marketUsd: c.marketUsd!,
      href: affiliateUrl(`https://www.tcgplayer.com/product/${c.id}`, tag, "/card"),
    })),
    "/card",
    false,
    tag,
  );
}

/** This product on TCGplayer first, then its set's sealed products, then the most popular ones. Null when there are none. */
export function sealedTcgAds(
  self: Pick<SealedLite, "id" | "slug" | "name" | "setId" | "imageUrl" | "marketUsd" | "tcgplayerUrl">,
  all: readonly SealedLite[],
  max = QUICK_TCG_MAX,
  tag = QUICK_TCG_TAG,
): QuickTcgAds | null {
  const own = (self.marketUsd ?? 0) > 0 && self.imageUrl && self.tcgplayerUrl ? [{ slug: self.slug, name: self.name, imageUrl: self.imageUrl, marketUsd: self.marketUsd!, tcgplayerUrl: self.tcgplayerUrl }] : [];
  const others = railSealedS0(all.filter((s) => s.id !== self.id), max - own.length, self.setId);
  return ads(
    [...own, ...others].map((s) => ({
      slug: s.slug,
      name: s.name,
      imageUrl: s.imageUrl.replace("_in_1000x1000", "_200w"),
      marketUsd: s.marketUsd,
      href: affiliateUrl(s.tcgplayerUrl, tag, "/sealed"),
    })),
    "/sealed",
    true,
    tag,
  );
}
