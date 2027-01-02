"use client";

import { PIN_OUTLINE, pinnedOrder } from "@/lib/pinned-order";
import { bestTreatment } from "@/lib/best-price";
import { BestPriceTag, BestPriceNote } from "./BestPriceTag";
import { sendCardView } from "@/lib/card-views";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ebayLabel, isPaidLink, outboundRel } from "@/lib/affiliate";
import { COUNTRIES, type Country } from "@/lib/country";
import { ago, money } from "@/lib/format";
import { headlineOffer, isStaleMarketplaceRow, offerStock, offerStockLabel, rankOffers, staleMarketplaceFallbacks } from "@/lib/sealed-offers";
import type { SealedQvPayload } from "@/lib/sealed-quick-view";
import { AffiliateDisclosure } from "./AffiliateDisclosure";
import { CaseBuy } from "./CaseBuy";
import { CartAddButton } from "./cart/CartAddButton";
import { useCountry } from "./CountryProvider";
import { ProductHistoryChart } from "./ProductHistoryChart";
import { visitorHistory } from "@/lib/price-history-view";
import { ReportPriceButton } from "./ReportPriceButton";
import { SealedWatchButton } from "./SealedWatchButton";
import { Dialog, QUICK_VIEW_SHEET } from "./ui/Dialog";
import { StoreCodeChip } from "./StoreCodeChip";
import { F1FoldRows } from "./F1Fold";
import { QUICK_SEARCH_LINK, QuickEbayListings, QuickEbayShimmer, QuickTcgListings, ebayListingsFor, ebaySearchTiles } from "./QuickAds";
import { MarketCheckRow } from "./MarketCheckRow";
import { amazonFor, amazonSearchUrl } from "@/lib/amazon";
import { DEAL_LABEL, buyButtonClass } from "@/lib/buy-button";
import { useLinkQuickView } from "./useLinkQuickView";

import { closeQuickViewUrl, onQuickViewHistory, openQuickViewUrl } from "@/lib/quick-view-url";
import { visitStep } from "@/lib/visit-signals";
import { RegionSelect } from "./RegionLine";
const SEALED_PATH = /^\/sealed\/([^/?#]+)\/?$/;

// Quick-view popup for sealed products (RiftCompare's SealedQuickView): a plain
// left click on a SealedTile opens this instead of leaving /sealed. OP keeps its
// /sealed/[slug] pages (SEO and the price chart), so the modal ends with "Open
// full page". Data comes from GET /api/sealed/[slug] (one cached, market-
// independent response); the click that opened it is a real <a href>, so
// crawlers, new tabs and middle-clicks behave like any link.
interface Open {
  slug: string;
  thumb: string | null;
  label: string | null;
  n: number;
}
const Ctx = createContext<{ open: (slug: string, hint?: { thumb?: string | null; label?: string | null }) => void; prefetch: (slug: string) => void } | null>(null);
export const useSealedQuickView = () => useContext(Ctx);

const cache = new Map<string, Promise<SealedQvPayload>>();
export function loadSealedQuickView(slug: string): Promise<SealedQvPayload> {
  let p = cache.get(slug);
  if (!p) {
    p = fetch(`/api/sealed/${encodeURIComponent(slug)}`).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<SealedQvPayload>;
    });
    p.catch(() => cache.delete(slug));
    cache.set(slug, p);
  }
  return p;
}

export function SealedQuickViewProvider({ children }: { children: React.ReactNode }) {
  const [shown, setShown] = useState<Open | null>(null);
  const last = useRef<Open | null>(null);
  if (shown) last.current = shown;
  const display = shown ?? last.current;
  const counter = useRef(0);
  const open = useCallback((slug: string, hint?: { thumb?: string | null; label?: string | null }) => {
    counter.current += 1;
    setShown({ slug, thumb: hint?.thumb ?? null, label: hint?.label ?? null, n: counter.current });
    // The product's own link in the address bar while it is open (owner, 2026-11-03), like the card quick view: Back closes it.
    openQuickViewUrl(`/sealed/${slug}`, { slug, thumb: hint?.thumb ?? null, label: hint?.label ?? null });
    void loadSealedQuickView(slug).catch(() => {});
    sendCardView(slug, "view", `sealed-${slug}`);
    (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.("event", "quickview_open", { card: slug });
    visitStep("qv");
  }, []);
  const prefetch = useCallback((slug: string) => void loadSealedQuickView(slug).catch(() => {}), []);
  // Closing steps back to the page's own URL (lib/quick-view-url.ts); "Open full page" only hides it, landing on the URL shown.
  const close = useCallback(() => {
    setShown(null);
    closeQuickViewUrl();
  }, []);
  const hide = useCallback(() => setShown(null), []);
  useEffect(
    () =>
      onQuickViewHistory<{ slug: string; thumb: string | null; label: string | null }>((e) => {
        if (!e?.slug) return setShown(null);
        counter.current += 1;
        setShown({ slug: e.slug, thumb: e.thumb, label: e.label, n: counter.current });
      }),
    [],
  );
  useLinkQuickView(SEALED_PATH, open, prefetch);
  return (
    <Ctx.Provider value={{ open, prefetch }}>
      {children}
      <Dialog open={!!shown} onClose={close} size="5xl" z="overlay" placement="sheet" className={QUICK_VIEW_SHEET} labelledBy="sealed-quickview-title">
        {display ? <SealedQuickViewModal key={`${display.slug}-${display.n}`} slug={display.slug} thumb={display.thumb} label={display.label} onClose={close} onLeave={hide} /> : null}
      </Dialog>
    </Ctx.Provider>
  );
}

function SealedQuickViewModal({ slug, thumb, label, onClose, onLeave }: { slug: string; thumb: string | null; label: string | null; onClose: () => void; onLeave: () => void }) {
  const { country } = useCountry();
  const [data, setData] = useState<SealedQvPayload | null>(null);
  const [failed, setFailed] = useState(false);

  // The tab's title and description follow the product while its quick view is open (Fiverr review F8, 2026-11-17: the tab kept the list's
  // title); both go back on close. Only the browser's document is touched, never the server's HTML.
  const titleName = data?.name || label || "";
  useEffect(() => {
    if (!titleName) return;
    const prevTitle = document.title;
    const suffix = prevTitle.includes(" | ") ? prevTitle.slice(prevTitle.lastIndexOf(" | ")) : "";
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const prevDesc = meta?.content;
    document.title = `${titleName} prices${suffix}`;
    if (meta) meta.content = `Compare every store's price for ${titleName}, cheapest first.`;
    return () => {
      document.title = prevTitle;
      if (meta && prevDesc != null) meta.content = prevDesc;
    };
  }, [titleName]);
  useEffect(() => {
    let live = true;
    loadSealedQuickView(slug).then((d) => live && setData(d)).catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [slug]);
  const m = data?.markets[country as Country];
  const ranked = m ? rankOffers(m.offers) : [];
  // The sealed page's order (2026-11-10, site review OP-2): the cheapest open eBay and TCGplayer rows pinned on top, eBay
  // first, then the stores by stock and price. "Best price" stays on the cheapest open row wherever it sits.
  const pinEbay = ranked.find((l) => l.ebay && offerStock(l) === "open") ?? null;
  const pinTcg = ranked.find((l) => l.source === "tcgplayer" && offerStock(l) === "open") ?? null;
  const pins = pinnedOrder(pinEbay, pinTcg);
  // TCGplayer's US$ price outside the US (owner, 2026-12-28), the first row (owner, 2027-01-02). Not one of the listings: never ranked, never the best price.
  const tcgExtra = country !== "US" && !!data && (data.marketUsd ?? 0) > 0 && !ranked.some((l) => l.source === "tcgplayer");
  // Stale marketplace fallbacks (owner, 2026-12-02): the last price with its last-checked time, cheapest first, one per
  // retailer. They are excluded from the ranked listings, so they can never be the best price; they render below, in
  // place of a search button.
  const fallbacks = m ? staleMarketplaceFallbacks(m.offers) : [];
  const listings = [...pins, ...ranked.filter((l) => !pins.includes(l) && !isStaleMarketplaceRow(l))];
  const best = headlineOffer(listings);
  const open = listings.filter((l) => offerStock(l) === "open");
  const storeCount = new Set(open.filter((l) => !l.ebay).map((l) => l.source)).size;
  const name = data?.name ?? label ?? "Sealed product";
  const ebayListings = ebayListingsFor(data?.ebayListings, country as Country);
  const cur = COUNTRIES[country as Country];
  const reportable = [...new Map(listings.filter((l) => !l.ebay).map((l) => [l.source, { source: l.source, label: l.label }])).values()];

  const tcgExtraRow = tcgExtra && data && data.marketUsd != null ? (
    <li key="tcg-extra" className="flex items-center gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-white">TCGplayer</div>
        <div className="text-xs text-slate-400">
          US$ market price · check shipping at checkout {isPaidLink(data.tcgHref) ? <span className="rounded bg-ink-800 px-1 text-[11px]">Paid link</span> : null}
        </div>
      </div>
      <div className="num text-right text-sm font-bold text-white">{money(data.marketUsd, "US")}</div>
      <CartAddButton href={data.tcgHref} productUrl={data.tcgUrl ?? data.tcgHref} storeName="TCGplayer" title={data.name} priceCents={data.marketUsd} currency="USD" image={data.imageUrl} className="text-slate-300" />
      <a href={data.tcgHref} target="_blank" rel={outboundRel()} data-retailer="tcgplayer" data-page="sealed" data-card={data.slug} data-surface="quickview_pinned" className="btn-buy px-3 py-1.5 text-xs">
        {DEAL_LABEL}
      </a>
    </li>
  ) : null;

  return (
    <div className="relative max-h-[88vh] overflow-hidden rounded-t-2xl border border-ink-700 bg-ink-900 shadow-2xl sm:rounded-lg">
      <div aria-hidden className="mx-auto mt-2 h-1 w-10 rounded-full bg-ink-700 sm:hidden" />
      <button type="button" onClick={onClose} aria-label="Close" className="tap-icon absolute right-3 top-3 z-20 rounded-full bg-ink-950/80 text-slate-300 hover:text-white">
        ✕
      </button>
      <div className="max-h-[88vh] overflow-y-auto">
        {/* The owner's order (2026-12-28, the owner's sketch): the photo, the name with the cheapest price and TCGplayer's listings on the
            left; eBay's live listings at the very top of the right, then the price history, then the price rows. Below lg the two columns
            are one list (`contents` and the `order` classes) in the same order. */}
        <div className="flex flex-col lg:grid lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
          <div className="contents lg:block lg:p-5 lg:pr-0">
            <div className="order-1 flex gap-3 p-4 pb-3 lg:block lg:p-0">
              <div className="grid aspect-square w-20 shrink-0 place-items-center self-start overflow-hidden rounded-lg border border-ink-800 bg-white p-2 lg:mx-auto lg:w-52">
                {(data?.imageUrl ?? thumb) ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={(data?.imageUrl ?? thumb)!.replace("_in_1000x1000", "_400w")} alt={`${name} One Piece sealed product`} className="max-h-full max-w-full object-contain" />
                ) : (
                  <span className="px-1 text-center text-xs font-bold text-slate-600">{data?.kind ?? ""}</span>
                )}
              </div>
              <div className="min-w-0 flex-1 lg:mt-3">
                <h2 id="sealed-quickview-title" className="pr-10 lg:pr-0 break-words text-lg font-extrabold leading-tight text-white">
                  {name}
                </h2>
                {data ? (
                  <div className="mt-1.5 hidden flex-wrap items-center gap-1.5 lg:flex">
                    <span className="chip bg-brand-500/15 font-semibold text-brand-300">{data.kind}</span>
                    {data.set ? <span className="chip bg-ink-800 text-slate-300">{data.set.code}</span> : null}
                    {data.preRelease ? <span className="chip bg-ink-800 text-slate-300">Pre-order</span> : null}
                  </div>
                ) : null}
                {failed ? (
                  <p className="mt-2 text-sm text-slate-400">Could not load this product.</p>
                ) : data ? (
                  <>
                    <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
                      {best ? (
                        <>
                          <span className="text-xs text-slate-400">From</span>
                          <span className="num text-xl font-extrabold text-accent">{money(best.priceCents, country as Country)}</span>
                        </>
                      ) : (
                        <span className="text-sm font-semibold text-slate-300">No store has this in {cur.place} right now</span>
                      )}
                    </div>
                    {storeCount ? (
                      <p className="mt-0.5 text-xs text-slate-400">
                        {storeCount} {storeCount === 1 ? "store" : "stores"} in stock
                      </p>
                    ) : null}
                  </>
                ) : (
                  <div className="mt-2 h-12 animate-pulse rounded bg-ink-800" aria-hidden />
                )}
                <Link href={`/sealed/${slug}`} data-quickview-fullpage className="btn-primary mt-2.5 min-h-12 w-full text-center text-sm max-lg:px-2 max-lg:text-xs" onClick={onLeave}>
                  See full page: price history and details →
                </Link>
              </div>
            </div>
            <QuickTcgListings ads={data?.tcgAds} page="sealed" className="order-2 px-4 pb-4 lg:mt-4 lg:p-0" />
          </div>

          <div className="qv-main contents lg:block lg:min-w-0 lg:p-5">
        {data && m ? (
          <>
            <QuickEbayListings
              listings={ebayListings}
              searches={ebaySearchTiles({ name: data.name, image: data.imageUrl, more: data.tcgAds?.tiles })}
              country={country as Country}
              page="sealed"
              card={data.slug}
              className="order-3 px-4 pb-4 lg:mb-4 lg:p-0"
              search={
                <a href={m.ebaySearch} target="_blank" rel={outboundRel()} data-retailer="ebay_sealed_search" data-page="sealed" data-card={data.slug} data-surface="ebay_search" className={QUICK_SEARCH_LINK}>
                  Search eBay →
                </a>
              }
            />
            {data.history && data.history.length >= 2 ? (
              <div className="order-4 px-4 pb-4 lg:mb-4 lg:p-0">
                <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">{visitorHistory(data.history, country as Country).title}</p>
                <ProductHistoryChart history={{ id: data.id, points: data.history, recorded: data.recorded ?? {} }} country={country as Country} compact height={140} width={640} />
              </div>
            ) : null}
            <div className="order-5 px-4 pb-4 lg:p-0">
            {/* The same set's sealed case, right above the rows (owner, 2026-12-31). */}
            {data.kase ? <CaseBuy data={data.kase} country={country as Country} page="quickview" className="mb-3" /> : null}
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">Price comparison</div>
              <RegionSelect place="quickview" />
            </div>
            {/* TCGplayer, eBay and Amazon open the list, always (owner, 2027-01-02): a live row, else the last known price, else a tagged
                search whose button says "Check on …". Then the stores, by stock and price. */}
            {listings.length === 0 && fallbacks.length === 0 ? <p className="py-2 text-sm text-slate-400">No store is listing this in {cur.place} right now.</p> : null}
            {(() => {
              const liveRow = (l: (typeof listings)[number]) => {
                  const state = offerStock(l);
                  const isOpen = state === "open";
                  const isBest = l === best;
                  // Loud only on a paid cheapest row (owner, 2026-11-18); a plain store gets the neutral tag and a note.
                  const bt = bestTreatment(isBest, { ebay: Boolean(l.ebay), source: l.source, paid: isPaidLink(l.href) });
                  // Bigger quick-view rows (2026-12-02, as on RiftCompare): a pinned marketplace row, and the cheapest row, are the
                  // ads the visitor decides on - larger row, larger price, larger CTA. Other rows stay compact.
                  const big = false; // every row is the same size as a store row (owner, 2026-12-05)
                  const row = (
                    <li key={l.source} data-stock={state} data-price-row="" data-cents={isOpen && l.priceCents > 0 ? l.priceCents : undefined} data-paid={l.ebay || l.source === "tcgplayer" ? 1 : 0} className={`flex items-center gap-3 ${big ? "py-3.5" : "py-2.5"} ${isOpen ? "" : "opacity-55"} ${bt === "loud" && listings.length > 1 ? `-mx-1 rounded-md px-1 ${PIN_OUTLINE.cheapest}` : ""}`}>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-white">{l.label}</div>
                        {bt === "plain" ? <BestPriceNote has={{ ebay: listings.some((x) => x.ebay), tcgplayer: tcgExtra || listings.some((x) => x.source === "tcgplayer") }} /> : null}
                        <div className="flex flex-wrap items-center gap-x-2 text-[11px]">
                          <span className={isOpen ? "text-brand-400" : "text-slate-500"}>● {offerStockLabel(state, data.preRelease)}</span>
                          <span className="text-slate-500">checked {ago(l.lastSeen)}</span>
                          {isOpen ? <StoreCodeChip href={l.href} /> : null}
                        </div>
                      </div>
                      {isBest && bt !== "plain" ? <span className="chip shrink-0 bg-gold/20 text-gold">Best price</span> : null}
                      {bt === "plain" ? <BestPriceTag className="shrink-0" /> : null}
                      <div className={`num text-right ${big ? "text-lg font-extrabold" : "text-sm font-bold"} text-white ${!isOpen ? "text-slate-500 line-through" : ""}`}>{money(l.priceCents, country as Country)}</div>
                      {/* "Add to cart" beside the buy button (owner, 2026-11-14): every open row, TCGplayer's too (2026-11-17). */}
                      {isOpen ? (
                        <CartAddButton href={l.href} productUrl={l.url} storeName={l.label} title={data.name} priceCents={l.priceCents} currency={COUNTRIES[country as Country].currency} image={data.imageUrl} className="text-slate-300" />
                      ) : null}
                      <a
                        href={l.href}
                        target="_blank"
                        rel={outboundRel()}
                        data-retailer={l.retailer}
                        data-page="sealed"
                        data-card={data.slug}
                        data-surface={pins.includes(l) ? "quickview_pinned" : "sealed_quickview"}
                        className={isOpen ? `${big ? "px-4 py-2 text-sm" : "px-3 py-1.5 text-xs"} whitespace-nowrap ${buyButtonClass(l.ebay ? "ebay" : l.source)}` : "px-3 py-1.5 text-xs text-slate-500 underline-offset-2 hover:underline"}
                      >
                        {DEAL_LABEL}
                      </a>
                    </li>
                  );
                  return row;
              };
              // The last price with its last-checked time (owner, 2026-12-02), never the best price: not struck through, not dimmed.
              const staleRow = (l: (typeof listings)[number]) => (
                    <li key={`stale-${l.source}`} data-stock="unknown" data-price-row="" className="flex items-center gap-3 py-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-white">{l.label}</span>
                          <span className="rounded bg-ink-800 px-1.5 py-0.5 text-[10px] text-slate-400">Stale price</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 text-[11px]">
                          <span className="text-slate-500">Last known price · checked {ago(l.lastSeen)}</span>
                          {isPaidLink(l.href) ? <span className="rounded bg-ink-800 px-1 text-[10px] text-slate-400">Paid link</span> : null}
                        </div>
                      </div>
                      <div className="num text-right text-sm font-bold text-white">{money(l.priceCents, country as Country)}</div>
                      <CartAddButton href={l.href} productUrl={l.url} storeName={l.label} title={data.name} priceCents={l.priceCents} currency={COUNTRIES[country as Country].currency} image={data.imageUrl} className="text-slate-300" />
                      <a
                        href={l.href}
                        target="_blank"
                        rel={outboundRel()}
                        data-retailer={l.retailer}
                        data-page="sealed"
                        data-card={data.slug}
                        data-surface="sealed_stale"
                        className={`${buyButtonClass(l.ebay ? "ebay" : l.source)} whitespace-nowrap px-3 py-1.5 text-xs`}
                      >
                        {DEAL_LABEL}
                      </a>
                    </li>
              );
              const check = { country: country as Country, title: data.name, image: data.imageUrl, page: "sealed", card: data.slug } as const;
              const amazon = amazonFor(country as Country);
              const amazonHref = amazonSearchUrl(country as Country, data.name, "sealed-quickview-amazon");
              const staleTcg = fallbacks.find((l) => l.source === "tcgplayer");
              const staleEbay = fallbacks.find((l) => l.ebay);
              const head = [
                pinTcg ? liveRow(pinTcg) : tcgExtraRow ?? (staleTcg ? staleRow(staleTcg) : <MarketCheckRow key="tcg-check" {...check} shop="tcgplayer" label="TCGplayer" note="No TCGplayer price on file. See its listings." href={data.tcgHref} productUrl={data.tcgUrl ?? undefined} retailer="tcgplayer" surface="tcg_fallback" />),
                pinEbay ? liveRow(pinEbay) : staleEbay ? staleRow(staleEbay) : <MarketCheckRow key="ebay-check" {...check} shop="ebay" label={ebayLabel(country as Country)} note="See what eBay sellers ask now." href={m.ebaySearch} retailer="ebay_sealed_search" surface="ebay_fallback" />,
                amazon && amazonHref ? <MarketCheckRow key="amazon-check" {...check} shop="amazon" label={amazon.label} note="See what Amazon has for this." href={amazonHref} retailer={`amazon_${country.toLowerCase()}`} surface="amazon_check" /> : null,
              ].filter(Boolean);
              const rest = [...listings.filter((l) => !pins.includes(l)).map(liveRow), ...fallbacks.filter((l) => l !== staleTcg && l !== staleEbay).map(staleRow)];
              return (
                <ul className="divide-y divide-ink-800">
                  {/* f1 (lib/fold-test.ts): the three marketplaces and the first store (the cheapest open one: listings rank stock, then
                      price) always show; in the fold arm the rest waits behind "Compare N more stores". */}
                  <F1FoldRows keep={head.length + 1} others={Math.max(0, open.filter((l) => !pins.includes(l)).length - 1)} rows={[...head, ...rest]} />
                </ul>
              );
            })()}
            {listings.length > 0 && !ebayListings.length ? (
              <p className="mt-2 border-t border-ink-800 pt-2 text-right text-xs">
                <a href={m.ebaySearch} target="_blank" rel={outboundRel()} data-retailer="ebay_sealed_search" data-page="sealed" data-card={data.slug} data-surface="ebay_search" className="font-semibold text-brand-400 hover:underline">
                  Search eBay for more listings →
                </a>
              </p>
            ) : null}
            {reportable.length > 0 ? (
              <div className="mt-2 text-center">
                <ReportPriceButton productId={data.id} market={country as Country} offers={reportable} />
              </div>
            ) : null}
            <AffiliateDisclosure partner="both" />
            <div className="mt-4">
              <SealedWatchButton sealedId={data.id} slug={data.slug} name={data.name} />
            </div>
            </div>
          </>
        ) : failed ? null : (
          <div className="order-3 min-h-[44rem] px-4 pb-4 lg:p-0" aria-busy="true">
            <QuickEbayShimmer />
            <div aria-hidden className="mt-4 h-48 animate-pulse rounded-lg bg-ink-800/70" />
          </div>
        )}
          </div>
        </div>
      </div>
    </div>
  );
}
