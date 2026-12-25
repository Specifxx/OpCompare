import type { TileItem } from "@/components/home/PopularCardsCarousel";

export type HeroCard = TileItem["card"];

/** How many cards the hero deals: an odd number, so one card stands in the middle. */
export const HERO_CARDS = 5;

/** The cards the hero can show: those with a scan, one printing of each. Pure, for the tests. */
export function heroCards<T extends { hasImage: boolean; name: string }>(cards: readonly T[]): T[] {
  const ok = cards.filter((c, i) => c.hasImage && cards.findIndex((o) => o.hasImage && o.name === c.name) === i).slice(0, HERO_CARDS);
  // An even hand has no middle card: one fewer keeps it centred.
  return ok.length % 2 === 0 ? ok.slice(0, -1) : ok;
}
