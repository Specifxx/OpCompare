// WHICH CARD A LIST OF CARDS NAMES IN ITS FIRST LINE, AND THE WORDS (AI answers, 2026-12-23; DECISIONS.md "The lists open with a price").
//
// The price guide, the card list and the compare pages opened by saying what they are. A free ChatGPT answer is written from a page's
// title and about the first 200 characters from its h1 on, so none of them could answer "what do One Piece cards cost?". They now
// name one card visitors search for, with its lowest store price, the store and the day (lib/answer-lines.ts cardLine).
//
// Not the dearest card (lone asks nobody checks) and not the cheapest (a common at two cents): the one people look for. Rows are read
// as on the card's own page (lib/card-answer.ts), and a card is passed over when
//   - no second store asks at most a fifth more: a lone low price is the likeliest to be a misread listing;
//   - an eBay row asks less than every store: the tiles beside the line show the lowest of all, and one page never says two prices.
// Pure: getWantedCard (lib/data.ts) reads the snapshot.
import { openStoreRows, isAdSource } from "./card-answer";
import { COUNTRIES, type Country } from "./country";
import type { OfferRow } from "./data";
import { fixedShortDate, int, money } from "./format";
import { SITE_NAME } from "./site";
import { sourceLabel } from "./stores";

/** How much more the next store may ask before a lone low price is left unsaid (as in lib/answer-lines.ts). */
const BACKED_UP = 1.2;
/** Fewer prices than this and "half of them cost" says nothing. */
export const MIN_FOR_HALF = 20;

export interface WantedCandidate {
  name: string;
  variant: string | null;
  number: string | null;
  offers: OfferRow[];
}

export interface WantedCard {
  /** "Rocks.D.Xebec (Alternate Art) OP17-039" */
  name: string;
  /** Its lowest store (or TCGplayer) row in the market. */
  offer: OfferRow;
  /** Stores that have it in stock there, TCGplayer counted, eBay and Amazon not. */
  stores: number;
}

/** The first candidate, in the order given, whose lowest price in the market can be trusted; null when none can. */
export function pickWantedCard(candidates: readonly WantedCandidate[], market: Country): WantedCard | null {
  for (const c of candidates) {
    const open = openStoreRows(c.offers, market);
    const offer = open[0];
    if (!offer || Number.isNaN(Date.parse(offer.updatedAt))) continue;
    const next = open.find((o) => o.source !== offer.source);
    if (!next || next.priceCents > offer.priceCents * BACKED_UP) continue;
    if (c.offers.some((o) => o.market === market && o.currency === offer.currency && o.inStock && !o.stale && isAdSource(o.source) && o.priceCents < offer.priceCents)) continue;
    return { name: cardName(c), offer, stores: new Set(open.map((o) => o.source)).size };
  }
  return null;
}

/** "Rocks.D.Xebec (Alternate Art) OP17-039": the name with its printing and number, as the card's own page heads it. */
export const cardName = (c: Pick<WantedCandidate, "name" | "variant" | "number">): string =>
  `${c.name}${c.variant ? ` (${c.variant})` : ""}${c.number ? ` ${c.number}` : ""}`;

/** What half of some prices are at most (the lower middle one), or null when there are too few to say so. */
export function halfAtMost(cents: readonly number[]): number | null {
  if (cents.length < MIN_FOR_HALF) return null;
  return [...cents].sort((a, b) => a - b)[Math.floor((cents.length - 1) / 2)];
}

/**
 * "Rocks.D.Xebec OP17-118, one of OP Compare's most searched cards, is US$8.00 at TCGplayer, the lowest of 23 US stores on
 * 22 Dec 2026. Half of the 6,812 cards in stock cost US$0.35 or less." `prices` are the list's own; without them the line ends at the day.
 */
export function wantedCardLine(w: WantedCard | null, market: Country, prices: readonly number[] = []): string | null {
  if (!w) return null;
  const half = halfAtMost(prices);
  return (
    `${w.name}, one of ${SITE_NAME}'s most searched cards, is ${money(w.offer.priceCents, market)} at ${sourceLabel(w.offer.source, market)}, ` +
    `the lowest of ${w.stores} ${COUNTRIES[market].adjective} stores on ${fixedShortDate(w.offer.updatedAt)}.` +
    (half != null ? ` Half of the ${int(prices.length)} cards in stock cost ${money(half, market)} or less.` : "")
  );
}
