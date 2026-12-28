import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { COUNTRIES, type Country } from "@/lib/country";
import type { BoardModel } from "@/lib/board-model";
import { FETCH_PINNED, affiliateUrl, ebayLabel, outboundRel } from "@/lib/affiliate";
import { pinnedOrder } from "@/lib/pinned-order";
import { bestTreatment } from "@/lib/best-price";
import { BestPriceTag, BestPriceNote } from "./BestPriceTag";
import { money } from "@/lib/format";
import { StoreCodeChip } from "./StoreCodeChip";
import { Ago } from "./Ago";
import { StoreVote } from "./StoreVote";
import { CartAddButton } from "./cart/CartAddButton";
import { ReportPriceButton } from "./ReportPriceButton";
import { TcgSaleChip } from "@/components/TcgSaleChip";
import { RowFoldBoard, RowFoldLine, RowFoldTools } from "./RowFoldBoard";
import { F1BoardMore } from "./F1Fold";
import { openRange } from "@/lib/row-filter";

// The price comparison (RiftCompare's card-page board): every open offer in one
// market, cheapest first by DELIVERED total (item + shipping where known, mobile test report 2026-12-02 BUG-05);
// sold-out stores folded below; eBay
// listings (the eBay pass, lib/ebay-import.ts) beside the stores, ranked by item
// price like every row and never moved because they are eBay. eBay search: a
// "more listings" strip inside the board when an eBay row is there, else
// RiftCompare's fallback block directly under the board ("Search eBay for
// <card>"), so a thin market is never a dead end. TCGplayer's market price is
// the page's TcgMarketPrice block under it — a reference, never a row.
//
// It only DRAWS: every row, label, postage line and tagged href comes resolved
// in a BoardModel (lib/board-model.ts). So it is client-safe: the sealed page
// renders it on the server (PriceBoard) and the ISR card page inside a client
// island that picks the visitor's market (components/card/CardMarket.tsx).
// `now` is when the model was built: the "updated 3h ago" lines count from it
// until the browser's clock takes over (Ago).
export function PriceBoardView({
  model,
  productId,
  country,
  page,
  now,
  title = "Price comparison",
  noun = "card",
  id,
  slug,
  name,
  preRelease = false,
  tcgRef,
  thirdRow,
  image = null,
}: {
  /** The product's picture, for the cart list's line (components/cart). */
  image?: string | null;
  model: BoardModel;
  productId: number;
  country: Country;
  page: string;
  now: number;
  title?: string;
  noun?: string;
  /** Anchor id (the card page's sticky buy bar hides while this is on screen). */
  id?: string;
  /** data-card on every outbound link: the product's slug. */
  slug?: string;
  /** Display name for the eBay fallback block ("Search eBay for <name>"). */
  name?: string;
  /** The set has not released: the eBay copy says nothing ships yet. */
  preRelease?: boolean;
  /** TCGplayer's market price (USD cents) and tagged link: the pinned TCGplayer
   *  reference row when this market has no TCGplayer listing. */
  tcgRef?: { marketUsd: number | null; href: string; url?: string };
  /** One more pinned row, an <li> drawn right after eBay and TCGplayer (first when neither is shown), or at the
   *  foot of the search rows when no store has stock: the sealed page's marketplace search (owner, 2026-11-03).
   *  A slot, so the board itself never names a marketplace it does not price. */
  thirdRow?: React.ReactNode;
}) {
  const c = COUNTRIES[country];
  const { rows: open, sold, stale, elsewhere, ebaySearch: ebay } = model;
  const hasEbayRow = open.some((o) => o.ebay);
  // Stale marketplace rows (owner, 2026-12-02): the last price with its last-checked time, in place of the search
  // row — but only where no live row of that source exists. A live eBay row makes a stale one redundant.
  const staleEbay = !hasEbayRow ? stale.find((o) => o.ebay) ?? null : null;
  const fetchItems = fetchRowLis(model.fetch, { country, page, slug, now, title: name, image, cheapestCents: model.rows[0] ? model.rows[0].deliveredCents ?? model.rows[0].priceCents : 0 });
  // eBay and TCGplayer first (owner, 2026-10-27), each its cheapest row here,
  // the cheaper of the two on top and TCGplayer on a tie (2026-10-27, DECISIONS:
  // "The cheaper marketplace leads the pinned pair"); the rest by price. `rank`
  // stays the PRICE rank (open is cheapest first).
  const pinEbay = open.find((o) => o.ebay) ?? null;
  const pinTcg = open.find((o) => o.source === "tcgplayer") ?? null;
  const pins = pinnedOrder(pinEbay, pinTcg);
  // eBay and TCGplayer lead the one table as ordinary rows (owner, 2026-12-02, reversing the 2026-11-23 "Marketplaces below" block): same
  // layout, price, postage and buttons as a store row, the pins in their own order (pinnedOrder); the cheapest row, whichever it is, keeps its mark.
  const stores = open.filter((o) => o !== pinEbay && o !== pinTcg);
  const ordered = [...pins, ...stores];
  // Outside the US only: there the page's TcgMarketPrice block steps aside (CardMarket MarketReference).
  // Fetch TCG pays us now (owner, 2026-12-14: "because we can now make money from fetch we should move it higher"; referral
  // code BCOMPARE, lib/affiliate.ts fetchAffiliateUrl): in Australia its rows sit with the paid rows, right under the last pin
  // (first when there is none), with the small Ad tag, outside the price order and never "Cheapest".
  // Since 2026-12-16 (owner: not until it earns; FETCH_PINNED in lib/affiliate.ts) the rows sort by price among the stores: each goes
  // before the first store row whose delivered total is higher, else after the last row.
  const fetchLis = FETCH_PINNED ? fetchItems.map((f) => f.li) : [];
  const fetchBefore = new Map<number, ReactNode[]>();
  if (!FETCH_PINNED) {
    for (const f of fetchItems) {
      let at = ordered.findIndex((o) => o !== pinEbay && o !== pinTcg && (o.deliveredCents ?? o.priceCents) > f.price);
      if (at < 0) at = ordered.length;
      fetchBefore.set(at, [...(fetchBefore.get(at) ?? []), f.li]);
    }
  }
  const showTcgRef = country !== "US" && !pinTcg && tcgRef?.marketUsd != null;
  // TCGplayer's row is always there too (2026-11-19, "a row that is always there beats a perfect row that is often missing"): with
  // no TCGplayer listing and no reference price here, its tagged link stands in, the product when we know it, else a search.
  // A stale TCGplayer row stands in instead of the search (owner, 2026-12-02).
  const staleTcg = !pinTcg ? stale.find((o) => o.source === "tcgplayer") ?? null : null;
  const showTcgSearch = !pinTcg && !showTcgRef && !staleTcg;
  const tcgSearchHref = tcgRef?.href || affiliateUrl(`https://www.tcgplayer.com/search/one-piece-card-game/product?productLineName=one-piece-card-game&q=${encodeURIComponent(name ?? slug ?? "")}`, "tcgplayer", page === "sealed" ? "/sealed" : "/card");
  // TCGplayer's row where this market has no live TCGplayer listing: its US$ price outside the US (owner, 2026-12-28: "it needs to be at the
  // very, very top as well, because TCG Player does ship to Australia"), else its last price or its search. Always right after eBay's row,
  // live or search. Display only: it is never in the model, so never ranked, the cheapest, an alert or JSON-LD.
  const tcgStandIn = pinTcg ? null : (
    <Fragment key="tcg-stand-in">
      {showTcgRef && tcgRef?.marketUsd != null ? (
        <li className="flex items-center gap-3 px-4 py-3 sm:px-5">
          <span className="w-5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 break-words text-[15px] font-semibold leading-snug text-white">TCGplayer</span>
              <StoreVote url="https://www.tcgplayer.com" name="TCGplayer" className="text-slate-400" />
              <TcgSaleChip />
            </p>
            <p className="mt-1 text-xs text-slate-400">
              US$ market price · check shipping at checkout{" "}
              <span className="rounded bg-ink-800 px-1.5 py-0.5 text-[11px] text-slate-400">Paid link</span>
            </p>
          </div>
          <span className="num shrink-0 text-right text-base font-bold text-white sm:text-lg">
            {money(tcgRef.marketUsd, "US")}
          </span>
          {tcgRef.url ? (
            <CartAddButton href={tcgRef.href} productUrl={tcgRef.url} storeName="TCGplayer" title={name ?? slug ?? "Item"} priceCents={tcgRef.marketUsd} currency="USD" image={image} className="pb-cart text-slate-300" />
          ) : null}
          <a href={tcgRef.href} target="_blank" rel={outboundRel()} data-retailer="tcgplayer" data-page={page} data-card={slug} data-surface="board_pinned" className="btn-ghost shrink-0 whitespace-nowrap px-3 sm:w-48">
            <span className="hidden sm:inline">Buy on TCGplayer →</span>
            <span className="sm:hidden">→</span>
          </a>
        </li>
      ) : null}
      {staleTcg ? (
        <li className="flex items-center gap-3 px-4 py-3 sm:px-5">
          <span className="w-5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 break-words text-[15px] font-semibold leading-snug text-white">TCGplayer</span>
              <StoreVote url="https://www.tcgplayer.com" name="TCGplayer" className="text-slate-400" />
              <TcgSaleChip />
              <span className="rounded bg-ink-800 px-1.5 py-0.5 text-[10px] text-slate-400">Stale price</span>
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Last known price · checked <Ago at={staleTcg.updatedAt} now={now} />{" "}
              <span className="rounded bg-ink-800 px-1.5 py-0.5 text-[10px] text-slate-400">Paid link</span>
            </p>
          </div>
          <span className="shrink-0 text-right">
            <span className="num block text-base font-bold text-white sm:text-lg">{money(staleTcg.deliveredCents ?? staleTcg.priceCents, country)}</span>
            {staleTcg.deliveredCents != null && staleTcg.deliveredCents !== staleTcg.priceCents ? (
              <span className="num block text-xs text-slate-500">{money(staleTcg.priceCents, country)} item + {money(staleTcg.deliveredCents - staleTcg.priceCents, country)} postage</span>
            ) : null}
          </span>
          {staleTcg.host ? (
            <CartAddButton href={staleTcg.href} productUrl={staleTcg.productUrl} storeName="TCGplayer" title={name ?? slug ?? "Item"} detail={staleTcg.condition ?? null} priceCents={staleTcg.priceCents} currency={c.currency} image={image} className="pb-cart text-slate-300" />
          ) : null}
          <a href={staleTcg.href} target="_blank" rel={outboundRel()} data-retailer={staleTcg.retailer} data-page={page} data-card={slug} data-surface="board_stale" className="btn-ghost shrink-0 whitespace-nowrap px-3 sm:w-48">
            Buy on TCGplayer →
          </a>
        </li>
      ) : showTcgSearch ? (
        <li className="flex items-center gap-3 px-4 py-3 sm:px-5">
          <span className="w-5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 break-words text-[15px] font-semibold leading-snug text-white">TCGplayer</span>
              <StoreVote url="https://www.tcgplayer.com" name="TCGplayer" className="text-slate-400" />
              <TcgSaleChip />
            </p>
            <p className="mt-1 text-xs text-slate-400">
              No TCGplayer price on file for this {noun}. See its current listings.{" "}
              <span className="rounded bg-ink-800 px-1.5 py-0.5 text-[11px] text-slate-400">Paid link</span>
            </p>
          </div>
          <CartAddButton href={tcgSearchHref} productUrl={tcgRef?.url ?? tcgSearchHref} storeName="TCGplayer" title={name ?? slug ?? "Item"} detail="Search results" priceCents={0} currency={c.currency} image={image} className="text-slate-300" />
          <a href={tcgSearchHref} target="_blank" rel={outboundRel()} data-retailer="tcgplayer" data-page={page} data-card={slug} data-surface="tcg_fallback" className="btn-ghost shrink-0 whitespace-nowrap px-3 sm:w-48">
            {tcgRef?.href ? "Buy on TCGplayer →" : "Search TCGplayer →"}
          </a>
        </li>
      ) : null}
    </Fragment>
  );
  // The eBay row always exists on this board (a listing, else the pinned search row), and so does TCGplayer's.
  const hasMarketRows = { ebay: true, tcgplayer: true };
  // Long lists fold to the cheapest ten stores (owner, 2026-12-09; lib/row-filter.ts, RowFoldBoard): the pinned eBay and TCGplayer
  // rows never fold, the open store with the lowest item price is always among the ten, and every row stays in the HTML.
  const foldRows = stores.map((o) => ({ name: o.label, host: o.host ?? o.source, open: true, ship: o.deliveredCents != null ? { max: o.deliveredCents - o.priceCents } : null, cents: o.priceCents, price: money(o.priceCents, country) }));
  const foldRange = openRange(stores.map((o) => ({ open: true, cents: o.priceCents, price: money(o.priceCents, country) })));
  const oldest = open.length ? open.reduce((a, b) => (a.updatedAt < b.updatedAt ? a : b)).updatedAt : null;
  const newest = open.length ? open.reduce((a, b) => (a.updatedAt > b.updatedAt ? a : b)).updatedAt : null;

  return (
    <>
    <section id={id} data-f1-box="" className="card-surface scroll-mt-20 overflow-hidden" aria-label={title}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-ink-800 px-4 py-3 sm:px-5">
        <h2 className="text-lg text-white">
          {title} <span className="font-sans text-sm font-normal text-slate-400">({open.length}) · {c.place}</span>
        </h2>
        {oldest && newest ? (
          // "Prices checked" (growth report item 7, 2026-11-17): when the newest listing here was read, then the oldest, so an old row is never hidden.
          <span className="text-xs text-slate-500" data-prices-checked="">
            prices checked <Ago at={newest} now={now} /> · oldest listing <Ago at={oldest} now={now} />
          </span>
        ) : null}
      </div>
      {!hasEbayRow ? (
        <ol className="divide-y divide-ink-800 border-b border-ink-800">
          {staleEbay ? (
            <li className="flex items-center gap-3 px-4 py-3 sm:px-5">
              <span className="w-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 break-words text-[15px] font-semibold leading-snug text-white">{staleEbay.label}</span>
                  <span className="rounded bg-ink-800 px-1.5 py-0.5 text-[10px] text-slate-400">Stale price</span>
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Last known price · checked <Ago at={staleEbay.updatedAt} now={now} />{" "}
                  <span className="rounded bg-ink-800 px-1.5 py-0.5 text-[10px] text-slate-400">Paid link</span>
                </p>
              </div>
              <span className="shrink-0 text-right">
                <span className="num block text-base font-bold text-white sm:text-lg">{money(staleEbay.deliveredCents ?? staleEbay.priceCents, country)}</span>
                {staleEbay.deliveredCents != null && staleEbay.deliveredCents !== staleEbay.priceCents ? (
                  <span className="num block text-xs text-slate-500">{money(staleEbay.priceCents, country)} item + {money(staleEbay.deliveredCents - staleEbay.priceCents, country)} postage</span>
                ) : null}
              </span>
              {staleEbay.host ? (
                <CartAddButton href={staleEbay.href} productUrl={staleEbay.productUrl} storeName={staleEbay.label} title={name ?? slug ?? "Item"} detail={staleEbay.condition ?? null} priceCents={staleEbay.priceCents} currency={c.currency} image={image} className="text-slate-300" />
              ) : null}
              <a href={staleEbay.href} target="_blank" rel={outboundRel()} data-retailer={staleEbay.retailer} data-page={page} data-card={slug} data-surface="board_stale" className="btn-ghost shrink-0 whitespace-nowrap px-3 sm:w-48">
                Buy on eBay →
              </a>
            </li>
          ) : (
            <li className="flex items-center gap-3 px-4 py-3 sm:px-5">
              <span className="w-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 break-words text-[15px] font-semibold leading-snug text-white">{ebayLabel(country)}</span>
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {preRelease
                    ? "Not released yet: eBay sellers set their own dispatch dates, so check each listing."
                    : `No ${ebayLabel(country)} price on file for this ${noun}. Search its current listings.`}{" "}
                  <span className="rounded bg-ink-800 px-1.5 py-0.5 text-[11px] text-slate-400">Paid link</span>
                </p>
              </div>
              {/* Every price row has an Add to cart (owner, 2026-11-17), a search row too: its line opens this tagged search and says "See today's price". */}
              <CartAddButton href={ebay} productUrl={ebay} storeName={ebayLabel(country)} title={name ?? slug ?? "Item"} detail="Search results" priceCents={0} currency={c.currency} image={image} className="text-slate-300" />
              <a href={ebay} target="_blank" rel={outboundRel()} data-retailer="ebay_no_listing" data-page={page} data-card={slug} data-surface="ebay_fallback" className="btn-ghost shrink-0 whitespace-nowrap px-3 sm:w-48">
                Search eBay →
              </a>
            </li>
          )}
          {tcgStandIn}
          {/* The slot's row (thirdRow) follows TCGplayer's (lib/pinned-order.ts); under a live TCGplayer row it is drawn there instead. */}
          {pins.length ? null : thirdRow}
        </ol>
      ) : null}
      {open.length ? (
        <RowFoldBoard rows={foldRows} range={foldRange}>
        <ol className="divide-y divide-ink-800">
          {pins.length ? null : fetchLis}
          {pins.length ? null : <RowFoldTools />}
          {ordered.map((o, at) => {
            const i = open.indexOf(o);
            const pinned = o === pinEbay || o === pinTcg;
            const tcg = o.source === "tcgplayer";
            const isEbay = Boolean(o.ebay);
            const surface = pinned ? "board_pinned" : "board_row";
            // Cheapest mark (owner, 2026-11-18): loud only on a paid row; a plain store gets a small neutral tag and a note.
            const best = bestTreatment(i === 0 && open.length > 1, o);
            const plainBest = best === "plain";
            return [
              ...(fetchBefore.get(at) ?? []),
              <li key={`${o.source}-${country}`} data-r={pinned ? undefined : at - pins.length} data-price-row="" data-cents={o.priceCents > 0 ? o.priceCents : undefined} data-paid={o.paid || o.ebay || tcg ? 1 : 0} className={`pb-row flex items-center gap-3 px-4 py-3 sm:px-5${!pinned && at > pins.length ? " f1-rest" : ""}`}>
                <span className="pb-n num w-5 shrink-0 text-center text-sm text-slate-500">{pinned ? "" : at + 1 - pins.length}</span>
                <div className="pb-info min-w-0 flex-1">
                  <p className="pb-name flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="min-w-0 break-words text-[15px] font-semibold leading-snug text-white">{o.label}</span>
                    {o.host && <StoreVote url={o.host} name={o.label} className="text-slate-400" />}
                    {tcg ? <TcgSaleChip /> : null}
                    {best === "loud" ? <span className="rounded bg-emerald-400/15 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-300">Cheapest</span> : null}
                    {plainBest ? <BestPriceTag /> : null}
                  </p>
                  {plainBest ? <BestPriceNote has={hasMarketRows} className="mt-0.5" /> : null}
                  {isEbay ? <p className="pb-sub mt-0.5 text-xs text-slate-400">Cheapest matching listing we found</p> : null}
                  <p className="pb-meta mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                    {o.condition ? <span className="rounded border border-ink-700 bg-ink-850 px-1.5 py-0.5 font-semibold text-slate-200">{o.condition}</span> : null}
                    {tcg ? <span>lowest listing</span> : null}
                    {tcg ? null : (
                      <span className="flex items-center gap-1 text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        {/* BUG-08: a price read 12 hours ago must not read as fresh stock: "In stock as of 9 hours ago". */}
                        In stock as of <Ago at={o.updatedAt} now={now} />
                      </span>
                    )}
                    <span>{o.postage}</span>
                    {o.policyUrl ? (
                      <a href={o.policyUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-slate-400 underline hover:text-slate-200">
                        shipping policy ↗
                      </a>
                    ) : null}
                    {o.played ? <span className="text-slate-300">{o.played}</span> : null}
                    {o.paid ? <span className="rounded bg-ink-800 px-1.5 py-0.5 text-[11px] text-slate-400">Paid link</span> : null}
                    {o.ebay ? null : <StoreCodeChip href={o.href} />}
                  </p>
                </div>
                <span className="pb-price shrink-0 text-right">
                  {/* BUG-05: the board ranks by delivered total, so the big number is the delivered total too (item price under it),
                      else the list looks out of order — a cheaper-total row sat below a pricier-total one. */}
                  <span className={`num block text-base font-bold sm:text-lg text-white`}>{money(o.deliveredCents ?? o.priceCents, country)}</span>
                  {o.deliveredCents != null && o.deliveredCents !== o.priceCents ? (
                    <span className="num block text-xs text-slate-500">{money(o.priceCents, country)} item + {money(o.deliveredCents - o.priceCents, country)} postage</span>
                  ) : null}
                  {pinned && i > 0 && (open[0].deliveredCents ?? open[0].priceCents) > 0 ? (
                    <span className="num block text-xs text-slate-500">+{Math.round((((o.deliveredCents ?? o.priceCents) - (open[0].deliveredCents ?? open[0].priceCents)) / (open[0].deliveredCents ?? open[0].priceCents)) * 100)}% vs cheapest</span>
                  ) : null}
                </span>
                {/* The cart list (components/cart, owner 2026-11-06): every row; TCGplayer too since 2026-11-16. */}
                {o.host ? (
                  <CartAddButton href={o.href} productUrl={o.productUrl} storeName={o.label} title={name ?? slug ?? "Item"} detail={o.condition ?? null} priceCents={o.priceCents} currency={c.currency} image={image} className="pb-cart text-slate-300" />
                ) : null}
                <a href={o.href} target="_blank" rel={outboundRel()} data-retailer={o.retailer} data-page={page} data-card={slug} data-surface={surface} className={`btn-ghost hidden shrink-0 whitespace-nowrap sm:inline-flex sm:w-48`}>
                  {tcg ? "Buy on TCGplayer →" : isEbay ? "Buy on eBay →" : "View deal →"}
                </a>
                <a href={o.href} target="_blank" rel={outboundRel()} data-retailer={o.retailer} data-page={page} data-card={slug} data-surface={surface} className="pb-go btn-ghost shrink-0 px-3 sm:hidden" aria-label={isEbay ? `Buy on ${o.label}` : `Buy at ${o.label}`}>
                  →
                </a>
              </li>,
              // f1 (lib/fold-test.ts): the fold arm shows the paid rows and this first store, the rest behind "Compare N more stores".
              !pinned && at === pins.length && stores.length > 1 ? <F1BoardMore key="f1-more" others={stores.length - 1} /> : null,
              o === pinEbay ? tcgStandIn : null,
              o === pins[pins.length - 1] ? <Fragment key="third-row">{thirdRow}</Fragment> : null,
              ...(o === pins[pins.length - 1] ? fetchLis : []),
              o === pins[pins.length - 1] ? <RowFoldTools key="fold-tools" /> : null,
            ];
          })}
          {fetchBefore.get(ordered.length)}
        </ol>
        <RowFoldLine />
        </RowFoldBoard>
      ) : (
        <div className="px-5 py-6 text-[15px] text-slate-300">
          <p>No {c.adjective} store we track has this in stock right now.</p>
          {elsewhere.length ? (
            <p className="mt-2 text-sm text-slate-400">
              Cheapest elsewhere:{" "}
              {elsewhere.map((e, i) => (
                <span key={e.m}>
                  {i ? " · " : ""}
                  {COUNTRIES[e.m].flag} <span className="num text-slate-200">{money(e.cents, e.m)}</span>
                </span>
              ))}
            </p>
          ) : null}
        </div>
      )}
      {open.length ? (
        <div className="border-t border-ink-800">
          <ReportPriceButton key={country} productId={productId} market={country} offers={open.map((o) => ({ source: o.source, label: o.label }))} />
        </div>
      ) : null}

      {hasEbayRow ? (
        <div className="flex flex-wrap items-center gap-3 border-t border-ink-800 bg-ink-850/50 px-4 py-3 sm:px-5">
          <span className="flex-1 text-sm text-slate-300">
            <span className="font-semibold text-white">{ebayLabel(country)}</span> — more live listings for this {noun}
          </span>
          <a href={ebay} target="_blank" rel={outboundRel()} data-retailer="ebay_search" data-page={page} data-card={slug} data-surface="ebay_more" className="btn-ghost min-h-10">
            {`More listings on ${ebayLabel(country)} →`}
          </a>
        </div>
      ) : null}

      {sold.length ? (
        <details className="border-t border-ink-800">
          <summary className="cursor-pointer px-5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200">
            {sold.length} out-of-stock {sold.length === 1 ? "store" : "stores"}
          </summary>
          <p className="px-5 pb-2 text-xs text-slate-500">Stores we have seen stock this card. A sold-out store is checked again at every import.</p>
          <ul className="divide-y divide-ink-800 border-t border-ink-800">
            {sold.map((o) => (
              <li key={`${o.source}-sold`} className="flex items-center gap-3 px-5 py-2.5 text-sm text-slate-400">
                <span className="flex min-w-0 flex-1 items-center gap-2"><span className="truncate">{o.label}</span>{o.host && <StoreVote url={o.host} name={o.label} className="shrink-0 text-slate-500" />}</span>
                <span className="text-xs">
                  last seen <Ago at={o.updatedAt} now={now} /> · {money(o.priceCents, country)}
                </span>
                <a href={o.href} target="_blank" rel={outboundRel()} data-retailer={o.retailer} data-page={page} data-card={slug} data-surface="board_sold_out" className="text-xs font-semibold text-brand-400 hover:underline">
                  Check →
                </a>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <div className="space-y-1 border-t border-ink-800 px-5 py-4 text-center text-xs text-slate-500">
        <p>
          {hasEbayRow
            ? <>Prices are collected from public store listings and eBay&apos;s Buy It Now listings, and may change. eBay prices are sellers&apos; asking prices. </>
            : <>Prices are collected from public store listings and may change. </>}
          <Link href="/methodology" className="underline hover:text-slate-300">How we compare prices</Link>
        </p>
        <p>Affiliate links: as an eBay Partner Network affiliate and a TCGplayer affiliate, OP Compare earns from qualifying purchases — at no extra cost to you.</p>
      </div>
    </section>

    </>
  );
}

/** Fetch TCG's paid row (Australia only, owner 2026-12-14): pinned under the paid rows with the Ad tag, never ranked, never
 *  "Cheapest". Its links carry our referral code (affiliateUrl → fetchAffiliateUrl); the price carries its date. */
function fetchRowLis(f: BoardModel["fetch"], o: { country: Country; page: string; slug?: string; now?: number; title?: string; image?: string | null; cheapestCents?: number }) {
  if (!f || o.country !== "AU") return [];
  return f.rows.map((r) => {
    const href = affiliateUrl(r.url, "fetchtcg", o.page === "sealed" ? "/sealed" : "/card");
    const over = o.cheapestCents && o.cheapestCents > 0 && r.priceCents > o.cheapestCents ? Math.round(((r.priceCents - o.cheapestCents) / o.cheapestCents) * 100) : 0;
    return { price: r.priceCents, li: (
    <li key={`fetchtcg-${r.condition}-${r.priceCents}`} data-fetch-row="" data-price-row="" data-cents={r.priceCents > 0 ? r.priceCents : undefined} data-paid={1} className="flex items-center gap-3 px-4 py-3 sm:px-5">
      <span className="w-5 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 break-words text-[15px] font-semibold leading-snug text-white">Fetch TCG</span>
          <span className="rounded bg-ink-800 px-1.5 py-0.5 text-[11px] text-slate-400">Ad</span>
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
          <span className="rounded border border-ink-700 bg-ink-850 px-1.5 py-0.5 font-semibold text-slate-200">{r.condition}</span>
          <span className="flex items-center gap-1 text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            In stock
          </span>
          <span>postage at checkout</span>
          <span>price on {new Date(f.at).toLocaleDateString("en-AU", { day: "numeric", month: "short", timeZone: "Australia/Sydney" })}</span>
        </p>
      </div>
      <span className="shrink-0 text-right">
        <span className="num block text-base font-bold text-white sm:text-lg">{money(r.priceCents, o.country)}</span>
        {over > 0 ? <span className="num block text-xs text-slate-500">+{over}% vs cheapest</span> : null}
      </span>
      <CartAddButton href={href} productUrl={r.url} storeName="Fetch TCG" title={o.title ?? o.slug ?? "Item"} detail={r.condition} priceCents={r.priceCents} currency={COUNTRIES[o.country].currency} image={o.image ?? null} className="pb-cart text-slate-300" />
      <a href={href} target="_blank" rel={outboundRel()} data-retailer="fetchtcg" data-page={o.page} data-card={o.slug} data-surface={FETCH_PINNED ? "board_pinned" : "board_row"} className="btn-ghost hidden shrink-0 whitespace-nowrap sm:inline-flex sm:w-48">
        View on Fetch TCG →
      </a>
      <a href={href} target="_blank" rel={outboundRel()} data-retailer="fetchtcg" data-page={o.page} data-card={o.slug} data-surface={FETCH_PINNED ? "board_pinned" : "board_row"} className="btn-ghost shrink-0 px-3 sm:hidden" aria-label="View on Fetch TCG">
        →
      </a>
    </li>
  ) };
  });
}
