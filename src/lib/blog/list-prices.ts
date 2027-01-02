// Bandai's own US list prices (MSRP), in cents, by TCGplayer product id. RULE: a price goes in only when Bandai's product page prints it for THAT
// product (en.onepiece-cardgame.com/products, read 2 January 2027); ST-37's page shows none, so it has none here. Never guessed, never converted.
// Bandai prices the pack, not the box: a box at MSRP is 24 x the pack (posts/booster-boxes.tsx says so).
export const LIST_PRICE_SOURCE = "https://en.onepiece-cardgame.com/products/";

const PACKS: Record<number, number> = {
  736729: 499, // OP-19
  733410: 499, // EB-06
  712904: 499, // OP-18
  711383: 499, // EB-05
  704756: 499, // OP-17
  689341: 499, // OP-16
  682056: 499, // OP15-EB04
  666727: 499, // EB-03
  666577: 499, // OP14-EB04
  628451: 549, // PRB-02
  628351: 499, // OP-13
};

const DECKS: Record<number, number> = {
  735364: 1699, // ST-38
  704897: 1199, // ST-36
  704894: 1199, // ST-35
  704893: 1199, // ST-34
  704890: 1199, // ST-33
  704889: 1199, // ST-32
  704885: 1199, // ST-31
  692138: 1999, // ST-30
  671479: 1699, // ST-29
  694893: 2499, // SD-01, Set Sail
  628478: 3999, // LD-01, Learn Together
};

/** The list price Bandai publishes for a pack or deck, in US cents; null when we have none. */
export function listPriceCents(id: number): number | null {
  return PACKS[id] ?? DECKS[id] ?? null;
}
