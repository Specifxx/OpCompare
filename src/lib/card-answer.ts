// THE ANSWER LINE OF A CARD PAGE (2026-12-16, DECISIONS.md "Card pages answer in one sentence"). AI answers (ChatGPT,
// Perplexity, Google's AI Overviews) quote the first plain sentence that states a price, a place, a store and a date.
// The card page carried those facts only in tiles and buttons, and its headline tile can name eBay ("Cheapest US$18.78
// at eBay"), which an assistant then repeats as the cheapest place to buy. So the cached HTML now says it in one sentence
// under the h1, for the baseline market the page renders (DEFAULT_COUNTRY), with the day the price was read.
//
// STORE ROWS ONLY: eBay and Amazon are never "the cheapest" (owner's standing rule), and a stale row (past the 72-hour
// window) is not a price you can pay. TCGplayer counts, as it does in "N stores". Ranked by item price. Nothing is
// invented: no open store row, no sentence (null). Pure.

import { COUNTRIES, type Country } from "./country";
import { endStop, fixedShortDate, money } from "./format";
import { SITE_NAME } from "./site";
import { sourceLabel } from "./stores";
import type { OfferRow } from "./data";

export const isAdSource = (source: string) => source.startsWith("ebay") || source.startsWith("amazon");

/** The rows that may answer for a market: its own currency, in stock, not stale, a store's or TCGplayer's. Cheapest first. */
export const openStoreRows = (offers: readonly OfferRow[], market: Country): OfferRow[] =>
  offers
    .filter((o) => o.market === market && o.currency === COUNTRIES[market].currency && o.inStock && !o.stale && !isAdSource(o.source))
    .sort((a, b) => a.priceCents - b.priceCents);

export function cardAnswer(offers: readonly OfferRow[], market: Country, name: string): string | null {
  const open = openStoreRows(offers, market);
  if (!open.length) return null;
  const best = open[0];
  const n = new Set(open.map((o) => o.source)).size;
  const day = best.updatedAt && !Number.isNaN(Date.parse(best.updatedAt)) ? fixedShortDate(best.updatedAt) : null;
  // The price before the name (2026-12-22): the name, its printing and its set stand right above, and said again first they pushed the
  // price past the 200 characters or so an assistant's index keeps, on 1,514 of 7,438 cards.
  return (
    `${day ? `As of ${day}: ` : ""}${money(best.priceCents, market)} at ${sourceLabel(best.source, market)} is the cheapest in-stock price in ` +
    `${COUNTRIES[market].adjective} stores for ${endStop(name)} ` +
    `${n} ${n === 1 ? "store" : "stores"} ${SITE_NAME} tracks ${n === 1 ? "has" : "have"} it in stock.`
  );
}
