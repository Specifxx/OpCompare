import type { CardTileCard } from "@/components/CardTileClient";
import type { Country } from "./country";
import type { CardLite } from "./data";

/**
 * What a card tile draws, and no more, for one market. The tile is a client component, so everything a page hands it is sent a second time
 * as data: a whole CardLite carries six markets and a dozen facts the tile never shows.
 */
export function tileCard(c: CardLite, country: Country): CardTileCard {
  const known = c.lastKnown?.[country];
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    number: c.number,
    rarity: c.rarity,
    variant: c.variant,
    printing: c.printing,
    colors: c.colors.slice(0, 1),
    hasImage: c.hasImage,
    marketUsd: c.marketUsd,
    low: { [country]: c.low[country] } as CardLite["low"],
    stores: { [country]: c.stores[country] } as CardLite["stores"],
    ...(known ? { lastKnown: { [country]: known } } : {}),
  };
}
