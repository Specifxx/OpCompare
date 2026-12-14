// The price board's rows for one market, resolved on the SERVER: store names,
// postage lines, played-copy notes, "Paid link" flags and affiliate-tagged hrefs
// (the partner ids are server environment variables). components/PriceBoardView
// only draws a BoardModel, so the card page can ship every market's model to a
// client island (it is ISR: one cached HTML for every visitor) without the store
// registry or the affiliate environment reaching the browser, and the sealed
// page draws one market's on the server. The rules are the board's own, moved
// here unchanged from components/PriceBoard.tsx (tests/ebay-board.test.ts).
import type { FetchRows } from "./fetchtcg";
import { affiliateUrl, ebaySearchUrl, isPaidLink } from "./affiliate";
import { ebayRetailer, postageLine, retailerSubId } from "./board";
import { COUNTRIES, MARKETS, type Country } from "./country";
import type { OfferRow } from "./data";
import { playedDiscounts, playedDiscountText } from "./played-discount";
import { marketRows } from "./quick-view";
import { isEbaySource, sourceLabel, storeForSource } from "./stores";

/** One open offer, cheapest first. Optional fields are left out when empty, to keep the payload small. */
export interface BoardRow {
  source: string;
  label: string;
  /** data-retailer for the click beacon. */
  retailer: string;
  priceCents: number;
  /** Delivered total (item + shipping) when shipping is known, else null: the main price on the board (mobile test report,
   *  2026-12-02, BUG-05). Null = the item price is the total as far as we know. */
  deliveredCents: number | null;
  /** Affiliate-tagged where a partner applies; the store's own URL otherwise. */
  href: string;
  postage: string;
  updatedAt: string;
  condition?: string;
  /** An eBay row (the eBay pass): eBay's button and copy. */
  ebay?: true;
  /** A monetised link ("Paid link" chip). */
  paid?: true;
  policyUrl?: string;
  /** "LP · 22% under the cheapest NM here". */
  played?: string;
  /** A store's host, for the shared thumbs up / down (components/StoreVote.tsx); an eBay row's too since 2026-11-06. */
  host?: string;
  /** The store's own product URL, for the cart list (components/cart); an eBay row's listing too since 2026-11-06. */
  productUrl?: string;
  /** A stale marketplace row (owner, 2026-12-02): the last price with its last-checked time, never the best price. */
  stale?: true;
}

/** A store that has stocked it here and is sold out (one row per store, newest observation). */
export interface BoardSoldRow {
  source: string;
  label: string;
  retailer: string;
  priceCents: number;
  href: string;
  updatedAt: string;
  host?: string;
}

export interface BoardModel {
  rows: BoardRow[];
  sold: BoardSoldRow[];
  /** Stale eBay and TCGplayer rows in this market (owner, 2026-12-02): the last price with its last-checked time, shown in place of the search rows, never the best price. */
  stale: BoardRow[];
  /** The cheapest open listing in each OTHER market, for the empty state. */
  elsewhere: { m: Country; cents: number }[];
  /** Affiliate-tagged eBay search on this market's eBay. */
  ebaySearch: string;
  /** Fetch TCG's own price of this card (Australia only, lib/fetchtcg.ts): a paid row pinned under the paid rows with the Ad tag (2026-12-14), never ranked. */
  fetch?: FetchRows;
}

export function boardModel(offers: OfferRow[], country: Country, opts: { page: string; ebayQuery: string; fetch?: FetchRows | null }): BoardModel {
  const { page } = opts;
  const c = COUNTRIES[country];
  const here = offers.filter((o) => o.market === country && o.currency === c.currency);
  const open = marketRows(offers, country);
  // A played copy against the cheapest Near Mint one in this market.
  const played = playedDiscounts(open.map((o) => ({ id: `${o.source}-${o.market}`, condition: o.condition, isFoil: false, priceCents: o.priceCents })));
  const rows = open.map((o): BoardRow => {
    const isEbay = isEbaySource(o.source);
    const store = storeForSource(o.source);
    const pd = played.get(`${o.source}-${o.market}`);
    const ship = !isEbay && o.shippingCents == null && store?.shippingCents != null ? store.shippingCents : o.shippingCents;
    const row: BoardRow = {
      source: o.source,
      label: sourceLabel(o.source, country),
      retailer: isEbay ? ebayRetailer(o.source, country) : retailerSubId(o.source),
      priceCents: o.priceCents,
      deliveredCents: ship != null ? o.priceCents + ship : null,
      href: affiliateUrl(o.url, retailerSubId(o.source), page),
      postage: postageLine(!isEbay && o.shippingCents == null && store?.shippingCents != null ? { ...o, shippingCents: store.shippingCents } : o, country),
      updatedAt: o.updatedAt,
    };
    if (o.condition) row.condition = o.condition;
    if (isEbay) row.ebay = true;
    if (isPaidLink(o.url)) row.paid = true;
    if (store?.policyUrl) row.policyUrl = store.policyUrl;
    if (pd) row.played = playedDiscountText(pd);
    // eBay rows are full price rows (owner, 2026-11-06): thumbs and the cart list like a store row.
    const host = hostOf(o.url);
    if (host) row.host = host;
    if (host) row.productUrl = o.url;
    return row;
  });
  // Stale marketplace rows (owner, 2026-12-02): the last price with its last-checked time, in this market's own
  // currency, cheapest first. One per source: the cheapest eBay row and the cheapest TCGplayer row. A source with a
  // live row here has no stale slot: the live row is the answer. They are DISPLAY ONLY: marketRows (in-stock only)
  // never lets them into `rows`, so they can never be the cheapest, the paid alternative or a pin; the view draws
  // them in place of the search rows.
  const liveSources = new Set(open.map((o) => o.source));
  const staleBySource = new Map<string, OfferRow>();
  for (const o of offers.filter((x) => x.stale && (isEbaySource(x.source) || x.source === "tcgplayer") && x.market === country && x.currency === c.currency && !liveSources.has(x.source))) {
    const cur = staleBySource.get(o.source);
    if (!cur || o.priceCents < cur.priceCents) staleBySource.set(o.source, o);
  }
  const stale = [...staleBySource.values()].sort((a, b) => a.priceCents - b.priceCents).map((o): BoardRow => {
    const isEbay = isEbaySource(o.source);
    const store = storeForSource(o.source);
    const ship = !isEbay && o.shippingCents == null && store?.shippingCents != null ? store.shippingCents : o.shippingCents;
    const row: BoardRow = {
      source: o.source,
      label: sourceLabel(o.source, country),
      retailer: isEbay ? ebayRetailer(o.source, country) : retailerSubId(o.source),
      priceCents: o.priceCents,
      deliveredCents: ship != null ? o.priceCents + ship : null,
      href: affiliateUrl(o.url, retailerSubId(o.source), page),
      postage: postageLine(o, country),
      updatedAt: o.updatedAt,
      stale: true,
    };
    if (o.condition) row.condition = o.condition;
    if (isEbay) row.ebay = true;
    if (isPaidLink(o.url)) row.paid = true;
    const host = hostOf(o.url);
    if (host) row.host = host;
    if (host) row.productUrl = o.url;
    return row;
  });
  // Sold-out disclosure: one row per distinct store (a store can hold several
  // dead rows), newest observation first, with when it was last seen. A stale
  // marketplace row is not sold out: it has its own slot above.
  const soldBySource = new Map<string, OfferRow>();
  for (const o of here.filter((x) => !x.inStock && !x.stale && !isEbaySource(x.source))) {
    const cur = soldBySource.get(o.source);
    if (!cur || o.updatedAt > cur.updatedAt) soldBySource.set(o.source, o);
  }
  const sold = [...soldBySource.values()]
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1))
    .map((o) => ({
      source: o.source,
      label: sourceLabel(o.source, country),
      retailer: isEbaySource(o.source) ? ebayRetailer(o.source, country) : retailerSubId(o.source),
      priceCents: o.priceCents,
      deliveredCents: null,
      href: affiliateUrl(o.url, retailerSubId(o.source), page),
      updatedAt: o.updatedAt,
      ...(hostOf(o.url) ? { host: hostOf(o.url)! } : {}),
    }));
  const elsewhere = MARKETS.filter((m) => m !== country)
    .map((m) => {
      const best = offers.filter((o) => o.market === m && o.inStock).sort((a, b) => a.priceCents - b.priceCents)[0];
      return best ? { m, cents: best.priceCents } : null;
    })
    .filter((x): x is { m: Country; cents: number } => x != null);
  return { rows, sold, stale, elsewhere, ebaySearch: ebaySearchUrl(country, opts.ebayQuery, `${page}-board`), ...(opts.fetch ? { fetch: opts.fetch } : {}) };
}

/** "https://www.store.com/x" → "www.store.com"; null when the URL does not parse. */
function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}
