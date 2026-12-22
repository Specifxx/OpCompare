"use client";

import { useEffect, useState } from "react";
import { sendCardView } from "@/lib/card-views";
import { COUNTRIES } from "@/lib/country";
import { FETCH_PINNED, affiliateUrl, ebayAffiliateUrl, ebayLabel, isPaidLink, outboundRel } from "@/lib/affiliate";
import { bestTreatment } from "@/lib/best-price";
import { BestPriceTag, BestPriceNote } from "./BestPriceTag";
import { StoreCodeChip } from "./StoreCodeChip";
import { ago, money, usd } from "@/lib/format";
import { usdCentsToCountry } from "@/lib/fx";
import { cardImage } from "@/lib/images";
import { cardDisplayName, type QuickViewPayload } from "@/lib/quick-view";
import { EbayAdCarouselLive } from "./EbayAdCarouselLive";
import { CartAddButton } from "./cart/CartAddButton";
import { pushRecentCard } from "@/lib/recently-viewed";
import { ColorDots, Delta, PrintingBadge, RarityBadge } from "./ui";
import { useCountry } from "./CountryProvider";
import { Icon } from "./Icon";
import { LineChart } from "./LineChart";
import { ReportPriceButton } from "./ReportPriceButton";
import { TcgMarketPrice } from "./TcgMarketPrice";
import { PriceWatchButton } from "./PriceWatchButton";
import { ShareButton } from "./ShareButton";
import { PriceDropAlertCta } from "./PriceDropAlertCta";
import { AddToCollectionButton } from "./AddToCollectionButton";
import { LastKnownPrice } from "./LastKnownPrice";
import { F1FoldRows } from "./F1Fold";

// The QuickView panel (RiftCompare's QuickViewModal, adapted): art and the
// "Open full page" link on the left; on the right the printing, the visitor's
// cheapest price and store, the 7-day move, the top rows of the comparison with
// affiliate Buy buttons, the eBay search, every market's cheapest, and the
// TCGplayer market price as a reference block (never a row). Everything comes
// from one cached GET /api/card/[slug]; the visitor's market only picks which
// slice of it to show, so switching market needs no second request.
/** The cheapest of the popup's rows: the pinned eBay and TCGplayer rows come first, so it is not always the first. */
// Cheapest by delivered total (item + shipping where known), matching the board's rank (mobile test report, 2026-12-02, BUG-05).
const cheapestIndex = (rows: { priceCents: number; shippingCents?: number | null }[]) =>
  rows.reduce((b, r, i) => (r.priceCents + (r.shippingCents ?? 0) < rows[b].priceCents + (rows[b].shippingCents ?? 0) ? i : b), 0);

const PAGE = "quickview";

// One request per card while it is fresh: a hover prefetches, the click reuses
// it, reopening is instant. Entries expire after 10 minutes (the API's own CDN
// window) and a failed load is forgotten at once, so the next open retries.
const cache = new Map<string, { at: number; p: Promise<QuickViewPayload> }>();
const CACHE_MAX = 60;
const CACHE_MS = 10 * 60 * 1000;

export function loadQuickView(slug: string): Promise<QuickViewPayload> {
  const hit = cache.get(slug);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.p;
  const p = fetch(`/api/card/${encodeURIComponent(slug)}`)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<QuickViewPayload>;
    })
    .catch((e: unknown) => {
      cache.delete(slug);
      throw e;
    });
  cache.delete(slug);
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string);
  cache.set(slug, { at: Date.now(), p });
  return p;
}

function display(p: { name: string; variant: string | null }): string {
  return `${p.name}${p.variant ? ` (${p.variant})` : ""}`;
}

export function QuickView({
  slug,
  thumb,
  label,
  onClose,
  providers = [],
}: {
  slug: string;
  thumb: string | null;
  label: string | null;
  onClose: () => void;
  /** The enabled OAuth providers (env-only, from the root layout), for the alert row. */
  providers?: ("google" | "discord")[];
}) {
  const { country } = useCountry();
  const co = COUNTRIES[country];
  const [data, setData] = useState<QuickViewPayload | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    setFailed(false);
    loadQuickView(slug)
      .then((d) => live && setData(d))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [slug, attempt]);

  // Opening a card's QuickView counts as viewing it (RiftCompare): it joins the
  // recently viewed rail and the empty search box's list, like the card page.
  useEffect(() => {
    if (!data || data.slug !== slug) return;
    pushRecentCard({ slug: data.slug, name: data.name, variant: data.variant, setCode: data.set.code, number: data.number, img: data.hasImage ? cardImage.thumb(data.id) : null });
    sendCardView(data.slug, "view", String(data.id));
  }, [data, slug]);

  const href = `/card/${slug}`;
  const m = data?.markets[country];
  // Fetch TCG (AU only) and TCGplayer's converted market price outside the US are rows on the card page's board
  // (PriceBoardView), so the popup draws them too: it said "no store has this" beside a page that listed both (owner, 2026-11-16).
  const fetchHere = country === "AU" ? data?.fetch?.rows ?? [] : [];
  const tcgExtra = country !== "US" && data?.marketUsd != null && !m?.rows.some((r) => r.source === "tcgplayer");
  const best = m?.rows[0] ?? null;
  // Only where the price line would say "—" (no open row here, no TCGplayer market price).
  const lastKnown = !best && data?.marketUsd == null ? (data?.lastKnown?.[country] ?? null) : null;
  const name = data ? display(data) : label;
  const ebay = ebayLabel(country);

  return (
    <div className="relative overflow-hidden rounded-t-2xl border border-ink-700 bg-ink-900 shadow-2xl sm:rounded-xl">
      <div aria-hidden className="mx-auto mt-2 h-1 w-10 rounded-full bg-ink-700 sm:hidden" />
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="tap-icon absolute right-2 top-2 z-10 rounded-full bg-ink-950/80 text-slate-300 ring-1 ring-ink-700 hover:text-white"
      >
        <Icon name="x" className="h-4 w-4" />
      </button>

      <div className="grid sm:grid-cols-[240px_minmax(0,1fr)]">
        {/* Art + the real page. Capped on phones so the prices sit higher. */}
        {/* Phones (2026-12-22): a thumbnail with the full-page button beside it, so a whole shop button is on the first screen. */}
        <div className="bg-ink-950/40 p-3 pr-14 max-sm:flex max-sm:items-center max-sm:gap-3 sm:p-4">
          <div className="w-20 shrink-0 sm:mx-auto sm:w-full">
            {data?.hasImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cardImage.large(data.id)}
                alt={`${name ?? "Card"} — One Piece Card Game`}
                width={300}
                height={419}
                className="aspect-[300/419] w-full rounded-md bg-ink-800 object-cover"
                style={thumb ? { backgroundImage: `url(${thumb})`, backgroundSize: "cover" } : undefined}
              />
            ) : thumb && !data ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={thumb} alt="" width={300} height={419} className="aspect-[300/419] w-full rounded-md bg-ink-800 object-cover" />
            ) : (
              <div className="grid aspect-[300/419] w-full place-items-center rounded-md bg-ink-800 text-xs text-slate-500">
                {data ? "No image" : ""}
              </div>
            )}
          </div>
          {/* A plain anchor: the URL is already /card/<slug>, so this loads the
              full server-rendered page. */}
          <a href={href} data-quickview-fullpage className="btn-primary min-h-12 w-full text-sm max-sm:min-w-0 max-sm:flex-1 max-sm:text-center sm:mt-3">
            See full page: price history and details →
          </a>
        </div>

        <div className="min-w-0 p-4 sm:p-5">
          {data ? (
            <div className="flex flex-wrap items-center gap-1.5 pr-10">
              {data.colors.length ? (
                <span className="chip border border-ink-700 bg-ink-850 text-slate-200">
                  <ColorDots colors={data.colors} size="h-2 w-2" />
                  {data.colors.join(" / ")}
                </span>
              ) : null}
              <RarityBadge rarity={data.rarity} />
              {data.cardType ? <span className="chip border border-ink-700 bg-ink-850 text-slate-200">{data.cardType}</span> : null}
              <PrintingBadge printing={data.printing} variant={data.variant} />
            </div>
          ) : null}

          <div className="mt-2 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
            <div className="min-w-0 flex-1 basis-56">
              <h2 id="quickview-title" className="break-words text-xl leading-tight text-white sm:text-2xl">
                {data ? data.name : (label ?? "Loading card…")}
                {data?.variant ? <span className="block text-base font-bold text-slate-300">{data.variant}</span> : null}
              </h2>
              {data ? (
                <p className="num mt-1 text-xs text-slate-400">
                  {data.set.name} ({data.set.code}){data.number ? ` · ${data.number}` : ""}
                </p>
              ) : null}
            </div>
            {data ? (
              <div className="flex shrink-0 items-start gap-2">
                <PriceWatchButton cardId={data.id} slug={data.slug} name={display(data)} variant="full" limitInline />
                <ShareButton responsive name={display(data)} rows={(m?.rows ?? []).map((r) => ({ priceCents: r.priceCents, retailerName: r.label }))} path={href} medium="card" />
              </div>
            ) : null}
          </div>

          {failed ? (
            <div className="mt-4 rounded-lg border border-ink-700 bg-ink-950/50 p-4 text-sm text-slate-300">
              <p>We couldn&apos;t load this card&apos;s prices just now.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => setAttempt((a) => a + 1)} className="btn-ghost min-h-10 text-xs">
                  Try again
                </button>
                <a href={href} className="btn-primary min-h-10 text-xs">
                  Open the card page →
                </a>
              </div>
            </div>
          ) : !data || !m ? (
            <div className="mt-4 space-y-3" aria-busy="true" aria-live="polite">
              <div className="h-[76px] animate-pulse rounded-lg bg-ink-800/70" />
              <p className="flex items-center gap-2 text-sm text-slate-400">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-500 border-t-transparent" />
                Loading live prices…
              </p>
            </div>
          ) : (
            <>
              {/* The visitor's market: the cheapest open listing and its store,
                  or TCGplayer's market price marked ≈ when no store has it. */}
              <div className="mt-3 flex flex-wrap items-end justify-between gap-3 rounded-lg bg-ink-950/50 p-3 sm:p-4">
                {lastKnown ? (
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">No live price · {co.place}</p>
                    <LastKnownPrice lk={lastKnown} country={country} amountClass="text-2xl font-semibold" noteClass="text-xs" />
                  </div>
                ) : (
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Cheapest · {co.place}</p>
                    <p className="num text-3xl font-extrabold text-accent">
                      {best ? money(best.shippingCents != null ? best.priceCents + best.shippingCents : best.priceCents, country) : data.marketUsd != null ? `≈ ${money(usdCentsToCountry(data.marketUsd, country), country)}` : "—"}
                    </p>
                    <p className="truncate text-xs text-slate-400">
                      {best
                        ? `at ${best.label} · ${m.count} ${m.count === 1 ? "listing" : "listings"} in stock`
                        : data.marketUsd != null
                          ? country === "US"
                            ? "TCGplayer market price — no store we track has it in stock"
                            : "TCGplayer market price, converted — no store we track has it"
                          : "No price yet"}
                    </p>
                  </div>
                )}
                <div className="text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">7 days</p>
                  <Delta v={data.change7d} className="text-sm" />
                </div>
              </div>

              <div className="mt-4">
                <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">Price comparison</p>
                {!m.rows.length && !fetchHere.length && !tcgExtra ? (
                  <p className="py-3 text-sm text-slate-400">No {co.adjective} store we track has this in stock right now.</p>
                ) : null}
                {/* Paid rows on top (owner, 2026-12-05): eBay, then TCGplayer, then the stores, all in this one list, styled as
                    store rows. A live row keeps its place; with none, the eBay search (or the last known price) and TCGplayer's
                    converted or last known row stand in at the top. The stores keep their price order. */}
                <ol className="divide-y divide-ink-800">
                  {(() => {
                    const renderRow = (r: (typeof m.rows)[number], i: number) => {  const lowIdx = i === cheapestIndex(m.rows) && m.count > 1; const bt = bestTreatment(lowIdx, { ebay: r.ebay, source: r.source, paid: isPaidLink(r.href) }); const low = bt === "loud"; const pin = i < (m.pinned ?? 0); return (
                      <li key={`${r.source}-${i}`} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2 sm:flex-nowrap">
                        <div className="min-w-0 flex-1">
                          <p className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-white">{r.label}</span>
                            {low ? (
                              <span className="rounded bg-emerald-400/15 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-400">Cheapest</span>
                            ) : null}
                            {bt === "plain" ? <BestPriceTag /> : null}
                          </p>
                          {bt === "plain" ? <BestPriceNote has={{ ebay: m.rows.some((x) => x.ebay), tcgplayer: m.rows.some((x) => x.source === "tcgplayer") || Boolean(tcgExtra) }} /> : null}
                          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                            {r.condition ? <span className="font-semibold text-slate-300">{r.condition}</span> : null}
                            {r.source === "tcgplayer" ? <span>lowest listing</span> : null}
                            <span>{r.postage}</span>
                            <span>In stock as of {ago(r.updatedAt)}</span>
                            {isPaidLink(r.href) ? <span className="rounded bg-ink-800 px-1 text-[11px] text-slate-400">Paid link</span> : null}
                            <StoreCodeChip href={r.href} />
                          </p>
                        </div>
                        <span className="num shrink-0 text-sm font-bold text-white">{money(r.shippingCents != null ? r.priceCents + r.shippingCents : r.priceCents, country)}</span>
                        {/* "Add to cart" beside the buy button (owner, 2026-11-14), as on the card page: every row, TCGplayer included (2026-11-16). */}
                        <div className="order-last flex w-full basis-full items-stretch gap-2 sm:order-none sm:w-auto sm:basis-auto">
                        {r.url ? (
                          <CartAddButton href={r.href} productUrl={r.url} storeName={r.label} title={cardDisplayName(data)} detail={r.condition} priceCents={r.priceCents} currency={COUNTRIES[country].currency} image={data.hasImage ? cardImage.thumb(data.id) : null} className="text-slate-300" />
                        ) : null}
                        <a
                          href={r.href}
                          target="_blank"
                          rel={outboundRel()}
                          data-retailer={r.retailer}
                          data-page={PAGE}
                          data-card={data.slug}
                          data-surface={pin ? "quickview_pinned" : "quickview_row"}
                          className="btn-primary min-h-10 flex-1 px-3 py-1.5 text-xs sm:flex-none"
                        >
                          {r.source === "tcgplayer" ? "Buy on TCGplayer →" : r.ebay ? "Buy on eBay →" : "View deal →"}
                        </a>
                        </div>
                      </li>
                    ); };
                    const staleRow = (r: (typeof m.rows)[number]) => (
                      <li key={`stale-${r.source}`} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2 sm:flex-nowrap">
                        <div className="min-w-0 flex-1">
                          <p className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-white">{r.label}</span>
                            <span className="rounded bg-ink-800 px-1.5 py-0.5 text-[10px] text-slate-400">Stale price</span>
                          </p>
                          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500">
                            <span>Last known price · checked {ago(r.updatedAt)}</span>
                            {isPaidLink(r.href) ? <span className="rounded bg-ink-800 px-1 text-[10px] text-slate-400">Paid link</span> : null}
                          </p>
                        </div>
                        <span className="num shrink-0 text-sm font-bold text-white">{money(r.shippingCents != null ? r.priceCents + r.shippingCents : r.priceCents, country)}</span>
                        <div className="order-last flex w-full basis-full items-stretch gap-2 sm:order-none sm:w-auto sm:basis-auto">
                          {r.url ? (
                            <CartAddButton href={r.href} productUrl={r.url} storeName={r.label} title={cardDisplayName(data)} detail={r.condition} priceCents={r.priceCents} currency={COUNTRIES[country].currency} image={data.hasImage ? cardImage.thumb(data.id) : null} className="text-slate-300" />
                          ) : null}
                          <a
                            href={r.href}
                            target="_blank"
                            rel={outboundRel()}
                            data-retailer={r.retailer}
                            data-page={PAGE}
                            data-card={data.slug}
                            data-surface="quickview_stale"
                            className="btn-primary min-h-10 flex-1 px-3 py-1.5 text-xs sm:flex-none"
                          >
                            {r.source === "tcgplayer" ? "Buy on TCGplayer →" : r.ebay ? "Buy on eBay →" : "View deal →"}
                          </a>
                        </div>
                      </li>
                    );
                    const pinnedN = m.pinned ?? 0;
                    const ebayIdx = m.rows.findIndex((r) => r.ebay);
                    const tcgIdx = m.rows.findIndex((r) => r.source === "tcgplayer");
                    const ebayStale = ebayIdx < 0 ? m.stale?.find((r) => r.ebay) ?? null : null;
                    const tcgStale = tcgIdx < 0 && !tcgExtra ? m.stale?.find((r) => r.source === "tcgplayer") ?? null : null;
                    const tcgExtraRow = tcgExtra && data.marketUsd != null ? (
                      <li key="tcg-extra" className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2 sm:flex-nowrap">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-white">TCGplayer</p>
                          <p className="text-[11px] text-slate-500">{isPaidLink(data.tcgHref) ? <span className="rounded bg-ink-800 px-1 text-[11px] text-slate-400">Paid link</span> : null}</p>
                        </div>
                        <span className="num shrink-0 text-sm font-bold text-white">{money(usdCentsToCountry(data.marketUsd, country), country)}</span>
                        <div className="order-last flex w-full basis-full items-stretch gap-2 sm:order-none sm:w-auto sm:basis-auto">
                          <CartAddButton href={data.tcgHref} productUrl={data.tcgUrl} storeName="TCGplayer" title={cardDisplayName(data)} priceCents={usdCentsToCountry(data.marketUsd, country)} currency={COUNTRIES[country].currency} image={data.hasImage ? cardImage.thumb(data.id) : null} className="text-slate-300" />
                          <a href={data.tcgHref} target="_blank" rel={outboundRel()} data-retailer="tcgplayer" data-page={PAGE} data-card={data.slug} data-surface="quickview_pinned" className="btn-primary min-h-10 flex-1 px-3 py-1.5 text-xs sm:flex-none">
                            Buy on TCGplayer →
                          </a>
                        </div>
                      </li>
                    ) : null;
                    const ebaySearchRow = (
                      <li key="ebay-search" data-ebay-search-row className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2 sm:flex-nowrap">
                        <div className="min-w-0 flex-1">
                          <p className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-semibold text-white">{ebay}</span>
                            <span className="rounded bg-ink-800 px-1 text-[10px] text-slate-400">Ad</span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {data.preRelease ? "This set hasn't released yet: eBay sellers set their own dispatch dates, so check each listing." : `No ${ebay} price on file for this card right now. Search its current listings.`}
                          </p>
                        </div>
                        <div className="order-last flex w-full basis-full items-stretch gap-2 sm:order-none sm:w-auto sm:basis-auto">
                          <CartAddButton href={m.ebaySearch} productUrl={m.ebaySearch} storeName={ebay} title={cardDisplayName(data)} detail="Search results" priceCents={0} currency={COUNTRIES[country].currency} image={data.hasImage ? cardImage.thumb(data.id) : null} className="text-slate-300" />
                          <a href={m.ebaySearch} target="_blank" rel={outboundRel()} data-retailer="ebay_no_listing" data-page={PAGE} data-card={data.slug} data-surface="ebay_fallback" className="btn-primary min-h-10 px-3 py-1.5 text-xs sm:flex-none">
                            Search eBay →
                          </a>
                        </div>
                      </li>
                    );
                    const ebaySlot = ebayIdx >= 0 ? (ebayIdx < pinnedN ? renderRow(m.rows[ebayIdx], ebayIdx) : null) : ebayStale ? staleRow(ebayStale) : ebaySearchRow;
                    const tcgSlot = tcgIdx >= 0 ? (tcgIdx < pinnedN ? renderRow(m.rows[tcgIdx], tcgIdx) : null) : tcgExtraRow ?? (tcgStale ? staleRow(tcgStale) : null);
                    const otherStale = (m.stale ?? []).filter((r) => !r.ebay && r.source !== "tcgplayer");
                    const fetchLi = (r: (typeof fetchHere)[number]) => { const fhref = affiliateUrl(r.url, "fetchtcg", "/card"); return (
                      <li key={`fetchtcg-${r.condition}-${r.priceCents}`} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2 sm:flex-nowrap">
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5"><span className="truncate text-sm font-semibold text-white">Fetch TCG</span><span className="rounded bg-ink-800 px-1 text-[10px] text-slate-400">Ad</span></p>
                          <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
                            <span className="font-semibold text-slate-300">{r.condition}</span>
                            <span>postage at checkout</span>
                          </p>
                        </div>
                        <span className="num shrink-0 text-sm font-bold text-white">{money(r.priceCents, country)}</span>
                        <div className="order-last flex w-full basis-full items-stretch gap-2 sm:order-none sm:w-auto sm:basis-auto">
                          <CartAddButton href={fhref} productUrl={r.url} storeName="Fetch TCG" title={cardDisplayName(data)} detail={r.condition} priceCents={r.priceCents} currency={COUNTRIES[country].currency} image={data.hasImage ? cardImage.thumb(data.id) : null} className="text-slate-300" />
                          <a href={fhref} target="_blank" rel={outboundRel()} data-retailer="fetchtcg" data-page={PAGE} data-card={data.slug} data-surface={FETCH_PINNED ? "quickview_pinned" : "quickview"} className="btn-ghost min-h-10 flex-1 px-3 py-1.5 text-xs sm:flex-none">
                            View on Fetch TCG →
                          </a>
                        </div>
                      </li>
                    ); };
                    // Unpinned (FETCH_PINNED false, owner 2026-12-16): each Fetch row goes before the first store row that costs more.
                    const fetchAt = (i: number) => (FETCH_PINNED || i < pinnedN ? [] : fetchHere.filter((f) => m.rows.findIndex((x, j) => j >= pinnedN && x.priceCents > f.priceCents) === i).map(fetchLi));
                    const fetchEnd = FETCH_PINNED ? [] : fetchHere.filter((f) => !m.rows.some((x, j) => j >= pinnedN && x.priceCents > f.priceCents)).map(fetchLi);
                    // f1 (lib/fold-test.ts): the paid rows and the first store always show; in the fold arm the rest waits behind
                    // "Compare N more stores". The cheapest store is the first unpinned row (m.rows keeps the stores in price order).
                    const paidHead = [ebaySlot, tcgSlot, ...(FETCH_PINNED ? fetchHere.map(fetchLi) : [])].filter(Boolean);
                    const storeNodes = [...m.rows.flatMap((r, i) => [...fetchAt(i), i < pinnedN ? null : renderRow(r, i)]), ...fetchEnd].filter(Boolean);
                    return (
                      <F1FoldRows
                        rows={[
                          ...paidHead,
                          // Fetch TCG pays us now (owner, 2026-12-14): pinned under the paid rows with the Ad tag, as on the card page.
                          ...storeNodes,
                          ...otherStale.map((r) => staleRow(r)),
                        ]}
                        keep={paidHead.length + 1}
                        others={Math.max(0, storeNodes.length - 1)}
                      />
                    );
                  })()}
                </ol>
                {m.count > m.rows.length ? (
                  <a href={href} className="mt-1 block text-center text-xs font-semibold text-brand-400 hover:underline">
                    See all {m.count} listings →
                  </a>
                ) : null}
                {m.rows.length ? (
                  <div className="mt-1 text-center">
                    <ReportPriceButton productId={data.id} market={country} offers={m.rows.map((r) => ({ source: r.source, label: r.label }))} />
                  </div>
                ) : null}
              </div>

              {m.ebayRow ? (
                <a
                  href={m.ebaySearch}
                  target="_blank"
                  rel={outboundRel()}
                  data-retailer="ebay_search"
                  data-page={PAGE}
                  data-card={data.slug}
                  data-surface="ebay_more"
                  className="btn-ghost mt-3 min-h-10 w-full text-sm"
                >
                  More listings on {ebay} →
                </a>
              ) : null}

              {/* The eBay ad carousel (owner, 2026-11-18: "ads can show in the quick view"): the card page's live listings in
                  this market, labelled Ad; nothing when the market has none (the search above already covers it). */}
              {data.ebayListings?.some((l) => l.market === country) ? (
                <EbayAdCarouselLive listings={data.ebayListings} country={country} query={cardDisplayName(data)} name={display(data)} page={PAGE} card={data.slug} compact preRelease={data.preRelease} className="mt-3" />
              ) : null}

              {/* The one-click price-drop alert, compact (RiftCompare's QuickView
                  row; wave 2): after the buy path, ghost buttons only. */}
              <PriceDropAlertCta
                compact
                placement="quickview_alert"
                cardId={data.id}
                slug={data.slug}
                name={display(data)}
                cardPath={href}
                providers={providers}
                unpriced={!m.rows.length}
                preorder={data.preRelease}
              />
              {/* Add to collection — track & value your whole binder (collection-alerts, wave 2). */}
              <AddToCollectionButton cardId={data.id} cardPath={`/card/${data.slug}`} />
              {m.graded.length ? (
                <div className="mt-3">
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">Graded on {ebay}</p>
                  <ul className="space-y-1">
                    {m.graded.map((g) => (
                      <li key={g.url}>
                        <a href={ebayAffiliateUrl(g.url, "quickview-graded")} target="_blank" rel={outboundRel()} data-retailer="ebay_graded" data-page={PAGE} data-card={data.slug} data-surface="ebay_graded" className="flex items-center justify-between gap-3 rounded-md border border-ink-700 bg-ink-850 px-2.5 py-1.5 text-xs hover:border-ink-600">
                          <span className="font-semibold text-slate-200">
                            {g.grader}
                            {g.grade !== "Graded" ? <span className="num ml-1">{g.grade}</span> : null}
                          </span>
                          <span className="num font-bold text-white">{money(g.priceCents, country)}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1 text-[11px] text-slate-500">Slabs are a different product from the raw copies above and never part of the comparison.</p>
                </div>
              ) : null}


              <div className="mt-4">
                <TcgMarketPrice marketUsd={data.marketUsd} country={country} href={data.tcgHref} page={PAGE} card={data.slug} compact disclosure={false} />
              </div>

              {/* Price history, right in the preview (RiftCompare): the card
                  page's own series, last 90 days, US dollars. */}
              <div className="mt-4">
                <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Price history · 90 days</p>
                  <p className="text-[11px] text-slate-500">US$ · TCGplayer market and cheapest US listing</p>
                </div>
                <LineChart
                  height={220}
                  width={520}
                  series={[
                    { label: "TCGplayer market", color: "#e9b73a", points: (data.history ?? []).map((p) => ({ x: p.day, y: p.marketUsd })) },
                    { label: "Cheapest US listing", color: "#ff6b6b", points: (data.history ?? []).map((p) => ({ x: p.day, y: p.lowUsd })), dashed: true },
                  ]}
                  format={(v) => usd(Math.round(v))}
                  // The chart is the US's: "Now" only while the US has a live price (an open row or TCGplayer's market price).
                  live={data.marketUsd != null || data.markets.US.count > 0}
                  empty="Not enough price history yet — the chart draws once there are two days of prices."
                />
              </div>

              <p className="mt-3 text-[11px] leading-snug text-slate-500">
                Item prices, cheapest first; postage is added at each seller&apos;s checkout. Affiliate links: as an eBay Partner Network affiliate and a
                TCGplayer affiliate, OP Compare earns from qualifying purchases — at no extra cost to you.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
