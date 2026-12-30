// The card QuickView's data (components/QuickView.tsx, GET /api/card/[slug]) and
// the card page's phone buy path (CardTopBuy, CardStickyBuyBar): one pure place
// that decides "the open offers in a market, cheapest first", so the popup, the
// top buy block, the sticky bar and the price board's #1 row can never disagree.
// tests/quick-view.test.ts pins it.
//
// The payload is market-INDEPENDENT (every market's top rows, every market's
// eBay search) so one cached response serves every visitor and a market switch
// needs no second request. Links are affiliate-tagged HERE, on the server, so
// the environment's partner ids apply (the browser never sees those env vars).
import { FREE_HISTORY_DAYS } from "./history-access";
import { affiliateUrl, cardEbayQuery, ebaySearchUrl, isPaidLink } from "./affiliate";
import { compareBoardRows, ebayRetailer, postageLine, retailerSubId } from "./board";
import { COUNTRIES, MARKETS, type Country } from "./country";
import type { CardDetail, HistoryPoint, OfferRow } from "./data";
import type { PanelListing } from "./listing-panel";
import { lastSeen } from "./card-price-state";
import { decodeLastKnown, lastKnownTupleOf, type LastKnown } from "./last-known";
import { isEbaySource, sourceLabel } from "./stores";
import { pinnedOrder } from "./pinned-order";
import type { FetchRows } from "./fetchtcg";
import type { QuickTcgAds } from "./quick-ads";

/** Rows per market in the popup; the full page lists the rest ("See all N"). */
export const QUICKVIEW_ROWS = 5;

/**
 * The open offers in one market, cheapest first by delivered total (compareBoardRows, mobile test report 2026-12-02 BUG-05):
 * in stock, in the market's own currency. The price board's rule, verbatim.
 */
export function marketRows<T extends Pick<OfferRow, "market" | "currency" | "inStock" | "priceCents" | "shippingCents" | "source">>(
  offers: T[],
  country: Country,
): T[] {
  const cur = COUNTRIES[country].currency;
  return offers.filter((o) => o.market === country && o.currency === cur && o.inStock).sort(compareBoardRows);
}

/** One buyable row, ready to render: label, data-retailer, tagged href, postage line. */
export interface BuyRow {
  source: string;
  label: string;
  retailer: string;
  priceCents: number;
  shippingCents: number | null;
  condition: string | null;
  href: string;
  /** The listing's own page, untagged: the cart list's store and line (components/cart). */
  url: string;
  ebay: boolean;
  postage: string;
  updatedAt: string;
  /** A stale marketplace row (owner, 2026-12-02): the last price with its last-checked time, never the best price. */
  stale?: boolean;
}

/** An offer as a BuyRow. `loc` is the page path the affiliate sub-id names. */
export function buyRow(o: OfferRow, country: Country, loc: string): BuyRow {
  const ebay = isEbaySource(o.source);
  return {
    source: o.source,
    label: sourceLabel(o.source, country),
    retailer: ebay ? ebayRetailer(o.source, country) : retailerSubId(o.source),
    priceCents: o.priceCents,
    shippingCents: o.shippingCents,
    condition: o.condition,
    href: affiliateUrl(o.url, retailerSubId(o.source), loc),
    url: o.url,
    ebay,
    postage: postageLine(o, country),
    updatedAt: o.updatedAt,
    ...(o.stale ? { stale: true as const } : {}),
  };
}

/**
 * The stale marketplace rows in one market (owner, 2026-12-02): the last price with its last-checked time, cheapest
 * first, one per source (cheapest eBay, cheapest TCGplayer). DISPLAY ONLY: they never enter marketRows, so they can
 * never be the cheapest, the paid alternative or a pin; the popup draws them after the live rows, in place of the
 * eBay search fallback when there is no live eBay row. A source with a live row in this market has no stale slot.
 */
export function staleMarketRows(offers: OfferRow[], country: Country, loc: string): BuyRow[] {
  const cur = COUNTRIES[country].currency;
  // A source with a live row in this market has no stale slot: the live row is the answer.
  const liveSources = new Set(offers.filter((x) => x.inStock && x.market === country && x.currency === cur).map((x) => x.source));
  const bySource = new Map<string, OfferRow>();
  for (const o of offers.filter((x) => x.stale && (isEbaySource(x.source) || x.source === "tcgplayer") && x.market === country && x.currency === cur && !liveSources.has(x.source))) {
    const curRow = bySource.get(o.source);
    if (!curRow || o.priceCents < curRow.priceCents) bySource.set(o.source, o);
  }
  return [...bySource.values()].sort((a, b) => a.priceCents - b.priceCents).map((o) => buyRow(o, country, loc));
}

/** The cheapest open offer in a market as a BuyRow, or null (CardTopBuy, the sticky bar). */
export function cheapestBuyRow(offers: OfferRow[], country: Country, loc: string): BuyRow | null {
  const best = cheapestStoreRow(offers, country);
  return best ? buyRow(best, country, loc) : null;
}

/** eBay and Amazon rows: pinned and labelled on the board, never "the cheapest" or "best price" (owner's standing rule). */
export const isAdMarketSource = (source: string) => source.startsWith("ebay") || source.startsWith("amazon");

/**
 * The row the top box, the sticky bar and the answer line call the cheapest (2026-12-16, DECISIONS.md "eBay is never the
 * card page's Cheapest"): the board's order, but only a store or TCGplayer row that is live. eBay and Amazon stay pinned on
 * the board and may be the paid line under the box, at their real price, never named the cheapest; a stale row is a last
 * price, not an offer.
 */
export function cheapestStoreRow<T extends Pick<OfferRow, "market" | "currency" | "inStock" | "priceCents" | "shippingCents" | "source" | "stale">>(
  offers: T[],
  country: Country,
): T | null {
  return marketRows(offers, country).find((o) => !isAdMarketSource(o.source) && !o.stale) ?? null;
}

/**
 * The phone Cheapest block's second line (2026-10-27, owner: more eBay and
 * TCGplayer clicks): when the cheapest open row is a store link that pays
 * nothing, the cheapest PAID row (eBay, TCGplayer, a partner store) in the same
 * market, if its item price is within PAID_ALTERNATIVE_BAND of the cheapest.
 * A real row of the same ranking at its real price, with how much more it is;
 * never called cheaper, never reordered.
 */
export const PAID_ALTERNATIVE_BAND = 1.2;
/** An eBay listing this close to (or under) the unpaid cheapest is the line's pick over any other paid row. */
export const EBAY_ALTERNATIVE_BAND = 1.08;

export function paidAlternativeRow(
  offers: OfferRow[],
  country: Country,
  loc: string,
  isPaid: (href: string) => boolean = isPaidLink,
): { row: BuyRow; pctMore: number } | null {
  const rows = marketRows(offers, country).map((o) => buyRow(o, country, loc));
  const best = cheapestBuyRow(offers, country, loc);
  if (!best || isPaid(best.href)) return null;
  // Growth report item 2 (2026-11-17): when the same product has an eBay listing within EBAY_ALTERNATIVE_BAND of the unpaid cheapest, the
  // line names eBay rather than the cheapest paid row (which may be TCGplayer or a partner store). Same ranking, same real price,
  // never reordered, never called cheaper.
  const ebayRow = rows.find((r) => r.ebay && isPaid(r.href) && r.priceCents <= best.priceCents * EBAY_ALTERNATIVE_BAND);
  const row = ebayRow ?? rows.find((r) => isPaid(r.href));
  if (!row || row.priceCents > best.priceCents * PAID_ALTERNATIVE_BAND) return null;
  const bestTotal = best.priceCents + (best.shippingCents ?? 0);
  const rowTotal = row.priceCents + (row.shippingCents ?? 0);
  const pctMore = bestTotal > 0 ? Math.round(((rowTotal - bestTotal) / bestTotal) * 100) : 0;
  return { row, pctMore };
}

/**
 * The phone buy bar test's "paid" arm (lib/bar-test.ts, from 3 Dec): when the cheapest open row pays nothing, the cheapest row that
 * pays on eBay or TCGplayer in the same market, at its real price, whatever the gap; null when the cheapest already pays
 * or no row does. Never called the cheapest.
 */
export function cheapestPaidRow(offers: OfferRow[], country: Country, loc: string, isPaid: (href: string) => boolean = isPaidLink): BuyRow | null {
  const rows = marketRows(offers, country).map((o) => buyRow(o, country, loc));
  const best = cheapestBuyRow(offers, country, loc);
  if (!best || isPaid(best.href)) return null;
  return rows.find((r) => (r.ebay || r.source === "tcgplayer") && isPaid(r.href)) ?? null;
}

export interface QuickViewMarket {
  /** Open offers in this market (all of them, not just the rows sent). */
  count: number;
  /** An eBay row is among them (then the eBay search is the "more listings" strip, not the fallback). */
  ebayRow: boolean;
  /** The card page board's order (2026-11-10, site review OP-2): its cheapest eBay row, then its cheapest TCGplayer
   *  row, pinned first, then the cheapest others, QUICKVIEW_ROWS in all (more only when the pins alone exceed it). */
  rows: BuyRow[];
  /** Stale marketplace rows (owner, 2026-12-02): the last price with its last-checked time, never a live row. The
   *  popup draws them after the live rows; a stale eBay row replaces the eBay search fallback. Absent when none. */
  stale?: BuyRow[];
  /** How many of `rows` are the pinned marketplace rows (0 to 2). The cheapest row is the lowest `priceCents`. */
  pinned?: number;
  /** Affiliate-tagged eBay search for the card on this market's eBay. */
  ebaySearch: string;
  /** Up to 3 graded slabs captured on this market's eBay (best grade first); display only, never a price row. */
  graded: { grader: string; grade: string; priceCents: number; currency: string; url: string }[];
}

export interface QuickViewPayload {
  id: number;
  slug: string;
  name: string;
  variant: string | null;
  number: string | null;
  rarity: string | null;
  printing: string;
  colors: string[];
  cardType: string | null;
  hasImage: boolean;
  set: { code: string; name: string; slug: string; releasedOn: string | null };
  /** The set releases after `today`: nothing ships yet, so eBay copy says "search", never "buy". */
  preRelease: boolean;
  marketUsd: number | null;
  change7d: number | null;
  /** Affiliate-tagged TCGplayer product page. */
  tcgHref: string;
  /** The same page, untagged: the cart list's store and line. */
  tcgUrl: string;
  markets: Record<Country, QuickViewMarket>;
  /** Fetch TCG's own AU listing of this card (lib/fetchtcg.ts), a paid row (Ad tag) pinned under the paid rows in AU only, as on the card page. */
  fetch?: FetchRows;
  /** The last QUICKVIEW_HISTORY_DAYS of the card's US price history (the card page's chart series). */
  history: HistoryPoint[];
  /** Days of shop prices recorded per market (the chart's longer ranges, for members); added by the route. */
  recorded?: Partial<Record<Country, number>>;
  /**
   * DISPLAY ONLY (lib/last-known.ts): in each market with no open row and no
   * TCGplayer market price, the sold-out row the card page shows as "Last seen"
   * there, else the newest price the card's history (its full year, as on the
   * card page) holds there: the same figure as the tile. Shown muted and
   * labelled where the popup would say "—"; never a row, a buy button or
   * "cheapest". Absent when empty.
   */
  lastKnown?: Partial<Record<Country, LastKnown>>;
  /**
   * The live eBay listings the card page's eBay panel draws (EbayListing, captured by the price pass; display only), for
   * the quick view's eBay block (owner, 2026-12-28: the first thing on the right). Never a price row. Absent when none.
   */
  ebayListings?: PanelListing[];
  /** This card, then its set's, on TCGplayer: the listings under the photo. Display only; added by the route, absent when none. */
  tcgAds?: QuickTcgAds;
}

/** Days of price history the popup's data carries: the free week, for everyone (lib/history-access.ts; owner, 2026-12-30). A member's browser asks for the rest. */
export const QUICKVIEW_HISTORY_DAYS = FREE_HISTORY_DAYS;

/**
 * The tail of a card's history for the popup: points on or after `today` minus
 * `days`, with no-data days dropped, so the JSON stays a few KB.
 */
export function quickViewHistory(history: HistoryPoint[], today: string, days = QUICKVIEW_HISTORY_DAYS): HistoryPoint[] {
  const from = new Date(Date.parse(`${today}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);
  return history.filter((p) => p.day >= from && (p.marketUsd != null || p.lowUsd != null));
}

/** Is a set (YYYY-MM-DD) still unreleased on `today` (YYYY-MM-DD)? */
export function isPreRelease(releasedOn: string | null, today: string): boolean {
  return releasedOn != null && releasedOn > today;
}

/**
 * The popup's rows, in the card page board's order (PriceBoardView): eBay's and TCGplayer's cheapest rows pinned on top
 * (lib/pinned-order.ts), then the rest by price. Until 2026-11-10 the popup sent the five cheapest rows, so the paid rows
 * the board pins were missing from it whenever five stores were cheaper (site review OP-2: Lorcana's pinned quick-view
 * row earns; OP's earned A$0.57 from 839 visitors).
 */
export function quickRows(open: OfferRow[], m: Country, loc: string): { rows: BuyRow[]; pinned: number } {
  const pinEbay = open.find((o) => isEbaySource(o.source)) ?? null;
  const pinTcg = open.find((o) => o.source === "tcgplayer") ?? null;
  const pins = pinnedOrder(pinEbay, pinTcg);
  const rest = open.filter((o) => o !== pinEbay && o !== pinTcg).slice(0, Math.max(0, QUICKVIEW_ROWS - pins.length));
  return { rows: [...pins, ...rest].map((o) => buyRow(o, m, loc)), pinned: pins.length };
}

/** Shape a card's detail into the popup's small, market-independent JSON. */
export function quickViewPayload(
  c: CardDetail,
  today: string = new Date().toISOString().slice(0, 10),
  history: HistoryPoint[] = [],
  graded: { market: string; grader: string; grade: string; priceCents: number; currency: string; url: string }[] = [],
  fetchRows: FetchRows | null = null,
): QuickViewPayload {
  const loc = `/card/${c.slug}`;
  const query = cardEbayQuery(c);
  const markets = {} as Record<Country, QuickViewMarket>;
  const lastKnown: Partial<Record<Country, LastKnown>> = {};
  for (const m of MARKETS) {
    const open = marketRows(c.offers, m);
    // Exactly where the popup would print "—" (no open row here, no TCGplayer market price).
    // The offers are the card page's own (getCardDetail: fresh rules applied), so lastSeen answers as there.
    const lk = !open.length && c.marketUsd == null ? decodeLastKnown(lastKnownTupleOf(lastSeen(c.offers, m), history, m), m) : null;
    if (lk) lastKnown[m] = lk;
    const stale = staleMarketRows(c.offers, m, loc);
    markets[m] = {
      count: open.length,
      ebayRow: open.some((o) => isEbaySource(o.source)),
      ...quickRows(open, m, loc),
      ...(stale.length ? { stale } : {}),
      ebaySearch: ebaySearchUrl(m, query, "quickview"),
      graded: graded
        .filter((g) => g.market === m)
        .slice(0, 3)
        .map(({ grader, grade, priceCents, currency, url }) => ({ grader, grade, priceCents, currency, url })),
    };
  }
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    variant: c.variant,
    number: c.number,
    rarity: c.rarity,
    printing: c.printing,
    colors: c.colors,
    cardType: c.cardType,
    hasImage: c.hasImage,
    set: { code: c.set.code, name: c.set.name, slug: c.set.slug, releasedOn: c.set.releasedOn },
    preRelease: isPreRelease(c.set.releasedOn, today),
    marketUsd: c.marketUsd,
    change7d: c.change7d,
    tcgUrl: c.tcgplayerUrl,
    tcgHref: affiliateUrl(c.tcgplayerUrl, "tcgplayer", loc),
    markets,
    ...(fetchRows ? { fetch: fetchRows } : {}),
    history: quickViewHistory(history, today),
    ...(Object.keys(lastKnown).length ? { lastKnown } : {}),
  };
}

/** "Monkey.D.Luffy (Parallel) OP01-024" — the name a buy surface prints. */
export function cardDisplayName(c: { name: string; variant: string | null; number: string | null }): string {
  return `${c.name}${c.variant ? ` (${c.variant})` : ""}${c.number ? ` ${c.number}` : ""}`;
}

/**
 * The sealed page's buy button (components/SealedBuyHero.tsx, lib/sealed-buy-test.ts "buy" arm, 2026-12-08). `best`: the market's
 * cheapest open row that is not an eBay listing (a store or TCGplayer; an eBay listing is an advert and never the best price).
 * `paid`: when `best` pays nothing, the cheapest eBay or TCGplayer row that pays in the same market, at its real price, with how
 * much more it costs delivered; never called the cheapest, never reordered. Null when the market has no open non-eBay row.
 */
export function sealedHeroRows(
  offers: OfferRow[],
  country: Country,
  loc: string,
  isPaid: (href: string) => boolean = isPaidLink,
): { best: BuyRow; paid: { row: BuyRow; pctMore: number } | null } | null {
  const rows = marketRows(offers, country).map((o) => buyRow(o, country, loc));
  const best = rows.find((r) => !r.ebay);
  if (!best) return null;
  if (isPaid(best.href)) return { best, paid: null };
  const row = rows.find((r) => r !== best && (r.ebay || r.source.startsWith("tcgplayer")) && isPaid(r.href));
  if (!row) return { best, paid: null };
  const bestTotal = best.priceCents + (best.shippingCents ?? 0);
  const rowTotal = row.priceCents + (row.shippingCents ?? 0);
  const pctMore = bestTotal > 0 ? Math.max(0, Math.round(((rowTotal - bestTotal) / bestTotal) * 100)) : 0;
  return { best, paid: { row, pctMore } };
}
