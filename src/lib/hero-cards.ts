import type { SealedLite } from "@/lib/data";

/** What a box in the hero carries to the browser: only what the hand draws and prices. */
export type HeroBox = Pick<SealedLite, "id" | "slug" | "name" | "imageUrl" | "marketUsd" | "low" | "stores">;

/** How many boxes the hero deals: an odd number, so one stands in the middle. */
export const HERO_CARDS = 5;

/** The products the hero can show: those with a photo, each once. Pure, for the tests. */
export function heroBoxes<T extends { id: number; imageUrl: string | null }>(items: readonly T[]): T[] {
  const ok = items.filter((s, i) => s.imageUrl && items.findIndex((o) => o.id === s.id) === i).slice(0, HERO_CARDS);
  // An even hand has no middle: one fewer keeps it centred.
  return ok.length % 2 === 0 ? ok.slice(0, -1) : ok;
}
