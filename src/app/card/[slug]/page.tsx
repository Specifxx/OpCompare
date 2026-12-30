import { PageStage } from "@/components/PageStage";
import { AdSlot } from "@/components/AdSlot";
import { ebayJsonLdOffers } from "@/lib/board";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { cardIsThin, movedCardSlug, upcomingSetIds } from "@/lib/card-index";
import { CardArt, CardTile } from "@/components/CardTile";
import { EbayBuyCta } from "@/components/EbayBuyCta";
import { EbayTopButton, type EbayTopListing } from "@/components/EbayTopButton";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { CardViewBeacon } from "@/components/CardViewBeacon";
import { DecksUsingCard } from "@/components/decks/DecksUsingCard";
import { ShareButton } from "@/components/ShareButton";
import { CardConversionCta } from "@/components/CardConversionCta";
import { marketsTableData } from "@/components/CardMarketsTable";
import { MarketSectionNav } from "@/components/MarketSectionNav";
import { EbayPanelIntro } from "@/components/EbayPanelIntro";
import {
  MarketAlertCta,
  MarketBoard,
  MarketEbayPanel,
  MarketFaq,
  MarketHistory,
  MarketNoListings,
  MarketParagraphs,
  MarketPlace,
  MarketReference,
  MarketStickyBuyBar,
  MarketTable,
  MarketTiles,
  MarketTopBuy,
  type MarketTile,
} from "@/components/card/CardMarket";
import { KeywordText } from "@/components/KeywordTooltip";
import { RelatedGuides } from "@/components/RelatedGuides";
import { InlineSignupPrompt } from "@/components/InlineSignupPrompt";
import { PriceWatchButton } from "@/components/PriceWatchButton";
import { enabledProviders } from "@/lib/oauth";
import {
  Breadcrumbs,
  ColorBadge,
  Faq,
  JsonLd,
  PrintingBadge,
  RarityBadge,
  SectionHeader,
  StatTile,
} from "@/components/ui";
import { affiliateUrl, cardEbayQuery, outboundRel } from "@/lib/affiliate";
import { rarityLabel, SET_KINDS } from "@/lib/constants";
import { COUNTRIES, DEFAULT_COUNTRY, isoCountry, type Country } from "@/lib/country";
import { cardAnswer } from "@/lib/card-answer";
import { freeHistory, getCardDetail, getCardText, getCatalog, getEbayPanel, getEmailStatus, getProductHistory } from "@/lib/data";
import { traitHref, traitHubs } from "@/lib/traits";
import { InlineAds } from "@/components/InlineAds";
import { SmartAds } from "@/components/SmartAds";
import type { EbayPanelData } from "@/lib/listing-panel";
import { boardModel } from "@/lib/board-model";
import { fetchRowsFor } from "@/lib/fetchtcg";
import { perMarket, perMarketList } from "@/lib/per-market";
import { priceGap, shareText } from "@/lib/share-link";
import { longDate, money } from "@/lib/format";
import { cardImage } from "@/lib/images";
import { ReleaseAlertSlot } from "@/components/ReleaseAlertSlot";
import { headline } from "@/lib/price";
import { pageOg } from "@/lib/og/meta";
import { cheapestBuyRow, cheapestPaidRow, isPreRelease, paidAlternativeRow } from "@/lib/quick-view";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { isStoreSource } from "@/lib/stores";
import { aliasesFor } from "@/lib/card-aliases";
import { PRINTING_SHORT } from "@/lib/content/card-narrative";
import { faqLd } from "@/lib/jsonld";
import { buildNarrative } from "@/lib/content/card-narrative";
import { guidesForCatalogue } from "@/lib/content/catalogue-guides";
import { buildCardFaqs, cardMetaDescription, cardTitle } from "@/lib/card-seo";
import { cheaperAlternatives, priceToolChips, sameCharacter, sameNameCount } from "@/lib/card-related";
import { elsewhereLine, lastSeen, priceState } from "@/lib/card-price-state";
import { lastKnownIn } from "@/lib/last-known";
import { marketPriceListSentence, compareMarkets } from "@/lib/market-comparison";
import { KEYWORD_BY_SLUG, cardKeywords } from "@/lib/keywords";
import { buyRow, marketRows } from "@/lib/quick-view";
import { MARKETS } from "@/lib/country";
import { facetBySlug, PRINTING_FACETS, RARITY_FACETS, TYPE_FACETS, leaderSlug } from "@/lib/facets";
import { COLORS } from "@/lib/constants";

type Props = { params: { slug: string } };

// ONE COPY PER CARD, KEPT BY VERCEL'S CDN (owner, 2026-10-14: "cache these
// pages and refresh them every few hours"; ISR until 2026-10-17, when the owner
// asked for the Vercel bill to come down). Nothing in this route's tree reads a
// cookie, a header or the session (no getCountry(): tests/card-isr.test.ts walks
// the imports), so each card renders on the baseline market below and one CDN
// copy serves every visitor and crawler. Everything that depends on the
// visitor's market (the price tiles, the top buy block and the sticky bar, the
// board, the TCGplayer reference and banners, the chart, the prose that quotes
// prices, the FAQ, the markets table, the eBay panel) is computed here for ALL
// six markets (lib/per-market.ts) and drawn by the client islands in
// components/card/CardMarket.tsx, which pick the market CountryProvider
// resolves after hydration: RiftCompare's CardMarketSection.
//
// Rendered per request and cached at the CDN for six hours plus a day of
// stale-while-revalidate (next.config.js, CDN_PAGES). Not ISR: a card page is
// ~520 KB of HTML + RSC, about 65 ISR write units (billed per 8 KB) every time
// it was rewritten, and with 7,300 cards, a six-hour life and the import's
// twice-daily revalidateTag("prices") that was the largest line of the bill. A
// CDN copy is free to keep; a render costs about a twentieth of a write. The
// loaders keep their own Data Cache (tagged "prices", purged by the import), so
// a render after the purge reads the new snapshot. Nothing is prerendered.
export const dynamic = "force-dynamic";

// The market the cached HTML is rendered on, which the metadata, the JSON-LD
// prices and the first paint all state: the US (DEFAULT_COUNTRY, the market
// CountryProvider starts from before it reads the visitor's cookie).
const BASELINE: Country = DEFAULT_COUNTRY;

function displayTitle(c: {
  name: string;
  variant: string | null;
  number: string | null;
}): string {
  return `${c.name}${c.variant ? ` (${c.variant})` : ""}${c.number ? ` ${c.number}` : ""}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await getCardDetail(params.slug);
  if (!c) return { title: "Card not found" };
  const t = displayTitle(c);
  const title = cardTitle({ name: c.name, variant: c.variant, number: c.number, setName: c.set.name, setCode: c.set.code, printing: c.printing, hasPrice: c.marketUsd != null || c.offers.some((o) => o.inStock) });
  const cat = await getCatalog();
  const lite = cat.bySlug.get(c.slug);
  const art = c.hasImage ? cardImage.tile(c.id) : null;
  const description = cardMetaDescription({
    displayName: t,
    number: c.number,
    setName: c.set.name,
    setCode: c.set.code,
    printing: c.printing,
    rarity: c.rarity,
    cardType: c.cardType,
    colors: c.colors,
    textBit: c.effect ? c.effect.split("\n")[0].slice(0, 110) : null,
    marketUsd: c.marketUsd,
    lowUsCents: lite?.low.US ?? null,
    aliases: aliasesFor(c.slug),
  });
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/card/${c.slug}` },
    // A thin printing (lib/card-index.ts) stays linked but asks not to be indexed.
    ...(lite && cardIsThin(lite, cat.cards, upcomingSetIds(cat.sets)) ? { robots: { index: false, follow: true } } : {}),
    // The card's own scan on TCGplayer's CDN: nothing is generated here (a drawn share
    // image per card cost ~1.5 GB of ISR writes every 12 hours). No art: the site default.
    openGraph: pageOg(`/card/${c.slug}`, { title: `${t} | ${SITE_NAME}`, ...(art ? { images: [{ url: art, alt: t }] } : {}) }),
    twitter: { card: "summary_large_image", ...(art ? { images: [art] } : {}) },
  };
}

export default async function CardPage({ params }: Props) {
  const co = COUNTRIES[BASELINE];
  const [card, cat, text] = await Promise.all([
    getCardDetail(params.slug),
    getCatalog(),
    getCardText(),
  ]);
  const traits = traitHubs(text);
  if (!card) {
    // An old URL of a printing that moved: one sure answer redirects, anything else is a 404.
    const moved = movedCardSlug(params.slug, cat.cards);
    if (moved) permanentRedirect(`/card/${moved}`);
    notFound();
  }
  const history = await getProductHistory(card.id);
  const lite = cat.bySlug.get(card.slug);
  // When this render ran: the islands' "updated 3h ago" lines count from it until the browser's clock takes over.
  const now = Date.now();
  const headlineIn = (m: Country) => (lite ? headline(lite, m) : { kind: "none" as const, cents: null, stores: 0 });
  const siblings = card.number
    ? cat.cards
        .filter((x) => x.number === card.number && x.id !== card.id)
        .sort((a, b) => (b.marketUsd ?? 0) - (a.marketUsd ?? 0))
    : [];
  const fromSet = cat.cards
    .filter(
      (x) =>
        x.setId === card.set.id && x.id !== card.id && x.number !== card.number,
    )
    .sort((a, b) => (b.marketUsd ?? 0) - (a.marketUsd ?? 0))
    .slice(0, 6);
  const title = displayTitle(card);
  const leader = card.cardType === "Leader";
  const stats: { label: string; value: string | number }[] = [];
  if (leader && card.life != null)
    stats.push({ label: "Life", value: card.life });
  else if (card.cost != null) stats.push({ label: "Cost", value: card.cost });
  if (card.power != null)
    stats.push({ label: "Power", value: card.power.toLocaleString("en-US") });
  if (card.counter != null)
    stats.push({
      label: "Counter",
      value: `+${card.counter.toLocaleString("en-US")}`,
    });
  const inMarketOf = (m: Country) => card.offers.filter((o) => o.market === m && o.inStock);
  // The buy surfaces (top block, sticky bar, TCGplayer reference) tag their
  // links with the card's own path, like the board's rows ("-card" sub-ids).
  const loc = `/card/${card.slug}`;
  const tcgHref = affiliateUrl(card.tcgplayerUrl, "tcgplayer", loc);
  const today = new Date(now).toISOString().slice(0, 10);
  const preRelease = isPreRelease(card.set.releasedOn, today);
  // Alert copy promises an email only once a mailer is configured (cached Meta flag).
  const emailOn = (await getEmailStatus()) === "on";
  const noListingAnywhere = !card.offers.some((o) => o.inStock);
  const ebayQuery = cardEbayQuery(card);
  const cardText = card.effect ? (
    <div className="card-surface p-4">
      <p className="rb-eyebrow text-slate-500 mb-2">Card text</p>
      {card.effect.split("\n").map((l, i) => (
        <p
          key={i}
          className="mb-2 text-sm leading-relaxed text-slate-200 last:mb-0"
        >
          <KeywordText text={l} />
        </p>
      ))}
    </div>
  ) : null;

  // ── Every market's view (the islands pick the visitor's) ──
  const stateIn = (m: Country) => priceState(card.offers, m, { marketUsd: card.marketUsd, setKind: card.set.kind, printing: card.printing });
  // "Any listing anywhere" does not depend on the market: the baseline's answers it.
  const state = stateIn(BASELINE);
  const tiles = perMarket((m): MarketTile => {
    const h = headlineIn(m);
    const seen = h.kind === "none" ? lastSeen(card.offers, m) : null;
    return {
      kind: h.kind,
      cents: h.cents,
      seen: seen ? { cents: seen.priceCents, at: seen.at } : null,
      // Where the tile would say "—": the newest price this printing's own history
      // holds for this market (the year the chart below already read), same series
      // and currency as the headline. Shown muted and labelled; nothing else on the
      // page (JSON-LD, metadata, FAQ, prose) reads it.
      lastKnown: h.kind === "none" && !seen ? lastKnownIn(history, m) : null,
      // "N stores" counts real stores only; the TCGplayer and eBay rows are listings, not stores.
      stores: inMarketOf(m).filter((o) => isStoreSource(o.source)).length,
      elsewhere: elsewhereLine(stateIn(m)),
    };
  });
  // The answer line under the h1 (lib/card-answer.ts): the baseline market, store rows only, never eBay or Amazon.
  const answerLine = cardAnswer(card.offers, BASELINE, title);
  const best = perMarket((m) => cheapestBuyRow(card.offers, m, loc));
  // The buy bar test (lib/bar-test.ts, from 3 Dec): the cheapest paid row, for the "paid" arm, where the cheapest pays nothing.
  const paidBest = perMarket((m) => cheapestPaidRow(card.offers, m, loc));
  // The share message per market: the real gap between the cheapest and dearest open row (lib/share-link.ts).
  const shareTexts = perMarket((m) => shareText(title, priceGap(marketRows(card.offers, m).map((o) => ({ priceCents: o.priceCents, retailerName: buyRow(o, m, loc).label }))), (c) => money(c, m)));
  const paidAlt = perMarket((m) => paidAlternativeRow(card.offers, m, loc));
  const unpriced = perMarket((m) => inMarketOf(m).length === 0);
  const noListings = perMarket((m) => {
    const st = stateIn(m);
    return !st.hasListings || (st.noRetailChannel && !st.inMarket) ? st : null;
  });
  // Fetch TCG's own listing of this card (Australia only, lib/fetchtcg.ts): null without the build-time file.
  const fetchRows = fetchRowsFor(card);
  const boards = perMarket((m) => boardModel(card.offers, m, { page: "card", ebayQuery, ...(m === "AU" ? { fetch: fetchRows } : {}) }));
  const tables = perMarket((m) => marketsTableData(card.offers, card.name, m));
  // The free week only: this page is one copy for everyone (lib/history-access.ts; owner, 2026-12-30).
  const shownHistory = await freeHistory(card.id, history);
  // The chart's summary line says "Now" only in a market with a live price (a listing or TCGplayer's market price).
  const liveIn = perMarket((m) => headlineIn(m).kind !== "none");

  // ── Narrative, FAQ, cross-links ──
  const keys = cardKeywords(card.effect).map((sl) => KEYWORD_BY_SLUG.get(sl)).filter((k): k is NonNullable<typeof k> => !!k);
  const setPriced = cat.cards.filter((x) => x.setId === card.set.id && (x.marketUsd ?? 0) > 0);
  const sortedPrices = setPriced.map((x) => x.marketUsd as number).sort((a, b) => a - b);
  const marketViews = MARKETS.map((m) => {
    const rows = marketRows(card.offers, m);
    return {
      country: m,
      place: COUNTRIES[m].place,
      currency: COUNTRIES[m].currency,
      lowestCents: rows[0]?.priceCents ?? null,
      secondCents: rows[1]?.priceCents ?? null,
      storeCount: new Set(rows.filter((r) => isStoreSource(r.source)).map((r) => r.source)).size,
      listingCount: rows.length,
    };
  });
  const baseSibling = siblings.find((x) => x.printing === "standard");
  const narrativeIn = (m: Country) => buildNarrative({
    name: card.name,
    variant: card.variant,
    number: card.number,
    printing: card.printing,
    setName: card.set.name,
    setCode: card.set.code,
    setKind: card.set.kind,
    releasedOn: card.set.releasedOn,
    today,
    rarity: card.rarity,
    cardType: card.cardType,
    colors: card.colors,
    cost: card.cost,
    power: card.power,
    counter: card.counter,
    life: card.life,
    attribute: card.attribute,
    subtypes: card.subtypes,
    keywords: keys.filter((k) => k.kind === "keyword").map((k) => k.name),
    timings: keys.filter((k) => k.kind === "timing").map((k) => k.name),
    hasText: !!card.effect,
    marketUsd: card.marketUsd,
    change7d: card.change7d,
    change30d: card.change30d,
    high90Usd: lite?.high90Usd ?? null,
    baseline: marketViews.find((v) => v.country === m)!,
    markets: marketViews,
    printings: siblings.map((x) => ({ label: PRINTING_SHORT[x.printing] ?? "Other", marketUsd: x.marketUsd })),
    setContext:
      card.marketUsd != null && setPriced.length >= 10
        ? { pricedInSet: setPriced.length, cheaperThan: sortedPrices.filter((v) => v < card.marketUsd!).length, medianUsd: sortedPrices[Math.floor(sortedPrices.length / 2)] ?? null }
        : null,
    sameNameElsewhere: lite ? sameNameCount(lite, cat.cards) : 0,
  });
  const paragraphs = perMarketList((m) => narrativeIn(m).paragraphs);
  const faqsIn = (m: Country) => {
    const h = headlineIn(m);
    const cmp = compareMarkets(card.offers, COUNTRIES[m].currency);
    return buildCardFaqs({
      name: card.name,
      displayName: title,
      number: card.number,
      setName: card.set.name,
      setCode: card.set.code,
      rarity: card.rarity,
      cardType: card.cardType,
      colors: card.colors,
      printing: card.printing,
      country: m,
      lowest: h.kind === "listing" ? h.cents : null,
      stores: h.kind === "listing" ? h.stores : 0,
      printingCount: siblings.length,
      marketUsd: card.marketUsd,
      baseMarketUsd: baseSibling?.marketUsd ?? null,
      currencyAnswer: cmp.quotes.length >= 2 ? marketPriceListSentence(cmp) : null,
      preRelease,
    });
  };
  // The visible FAQ follows the visitor; the FAQPage JSON-LD is the baseline's, the cached HTML's own.
  const faqs = perMarketList(faqsIn);
  const baselineFaqs = faqsIn(BASELINE);
  const cheaper = lite ? cheaperAlternatives(lite, cat.cards) : [];
  const sameChar = lite ? sameCharacter(lite, cat.cards) : [];
  const tools = priceToolChips({ cardType: card.cardType, name: card.name, setSlug: card.set.slug, hasSealed: card.set.sealedCount > 0, priced: state.hasListings || card.marketUsd != null });
  const inStockPrintings = siblings.filter((x) => Object.values(x.low).some((v) => v != null)).length;
  const typeFacet = card.cardType ? facetBySlug(TYPE_FACETS, card.cardType.toLowerCase()) : undefined;
  const rarityFacet = card.rarity ? RARITY_FACETS.find((f) => f.key === card.rarity) : undefined;
  const printingFacet = PRINTING_FACETS.find((f) => f.key === card.printing);
  const guides = guidesForCatalogue("card");

  // Structured data states ONE market and its currency: the baseline's, which
  // the cached HTML shows first (offers in the US, in USD).
  const inBaseline = inMarketOf(BASELINE);
  const ebayLd = ebayJsonLdOffers(inBaseline, co.currency, isoCountry(BASELINE));
  // Each market's headline eBay listing (the daily eBay pass's rank-0 row, the
  // same data as the listings panel and the homepage strip) for the big button,
  // and the panel itself (every market's: the island picks).
  let panel: EbayPanelData = { listings: [], graded: [] };
  try {
    panel = await getEbayPanel(card.id);
  } catch {
    /* the button falls back to an eBay search, the panel to its search CTA */
  }
  const ebayTop: Partial<Record<string, EbayTopListing>> = {};
  for (const l of panel.listings) {
    if (!ebayTop[l.market]) ebayTop[l.market] = { priceCents: l.priceCents, currency: l.currency, url: l.url };
  }
  const rawIn = Object.fromEntries(MARKETS.map((m) => [m, lite?.low[m] ?? null])) as Record<Country, number | null>;
  return (
    <div>
      <PageStage src={card.hasImage ? cardImage.tile(card.id) : null} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: title,
          sku: card.number ?? String(card.id),
          image: card.hasImage ? cardImage.large(card.id) : undefined,
          brand: { "@type": "Brand", name: "One Piece Card Game" },
          category: "Trading card",
          url: `${SITE_URL}/card/${card.slug}`,
          ...(inBaseline.length
            ? {
                offers: {
                  "@type": "AggregateOffer",
                  priceCurrency: co.currency,
                  lowPrice: (
                    Math.min(...inBaseline.map((o) => o.priceCents)) / 100
                  ).toFixed(2),
                  highPrice: (
                    Math.max(...inBaseline.map((o) => o.priceCents)) / 100
                  ).toFixed(2),
                  offerCount: inBaseline.length,
                  availability: "https://schema.org/InStock",
                  // The import runs daily, so a price is good until tomorrow (schema.org priceValidUntil).
                  priceValidUntil: new Date(Date.now() + 86400e3).toISOString().slice(0, 10),
                  eligibleRegion: { "@type": "Country", name: isoCountry(BASELINE) },
                  ...(ebayLd.length ? { offers: ebayLd } : {}),
                },
              }
            : {}),
        }}
      />
      {baselineFaqs.length ? <JsonLd data={faqLd(baselineFaqs)} /> : null}
      <Breadcrumbs
        trail={[
          { href: "/browse", name: "Cards" },
          { href: `/sets/${card.set.slug}`, name: card.set.name },
          { name: card.name },
        ]}
      />

      {/* Phones: the eBay button first, above the art (the header copy is lg only). */}
      <EbayTopButton query={ebayQuery} name={card.name} listings={ebayTop} card={card.slug} className="mb-4 lg:hidden" />
      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* ── Art + card text ── */}
        <div className="min-w-0 space-y-4">
          {/* Phones (design pass 2026-12-16): art at 3/5 width, centred; full width put the name at ~960px and the prices at ~1770px. */}
          <div className="pp-art mx-auto w-[56%] sm:w-72 lg:w-auto" style={{ "--dc": COLORS[card.colors[0] as keyof typeof COLORS]?.hex } as React.CSSProperties}>
            <CardArt
              id={card.id}
              hasImage={card.hasImage}
              alt={`${title} — One Piece Card Game`}
              size="large"
            />
          </div>
          {cardText ? <div className="hidden lg:block">{cardText}</div> : null}
        </div>

        {/* ── Header, stats, board ── */}
        <div className="min-w-0 space-y-6">
          <div className="pp-info">
            <div className="flex flex-wrap items-center gap-2">
              {card.colors.map((c) => (
                <ColorBadge key={c} color={c} />
              ))}
              <RarityBadge rarity={card.rarity} />
              {card.cardType ? (
                <span className="chip border border-ink-700 bg-ink-850 text-slate-200">
                  {card.cardType}
                </span>
              ) : null}
              <PrintingBadge printing={card.printing} variant={card.variant} />
            </div>
            <div className="mt-2 flex flex-wrap items-start justify-between gap-3 sm:mt-3">
              <div className="min-w-0 flex-[1_1_12rem]">
                <h1 className="text-white">
                  {card.name}
                  {card.variant ? (
                    <span className="mt-1 block text-lg font-bold tracking-normal text-slate-300 sm:text-xl">
                      {card.variant}
                    </span>
                  ) : null}
                </h1>
                <p className="mt-1 text-sm tabular-nums text-slate-400">
                  <Link
                    href={`/sets/${card.set.slug}`}
                    className="hover:text-white"
                  >
                    {card.set.name} ({card.set.code})
                  </Link>
                  {card.number ? (
                    <>
                      {" · "}
                      <span className="whitespace-nowrap">{card.number}</span>
                    </>
                  ) : null}
                </p>
              </div>
              {/* Right after the heading in the HTML, drawn under the buttons at full width: beside them it ran to many short lines on a phone. */}
              {answerLine ? <p data-answer className="order-last basis-full text-sm leading-relaxed text-slate-300">{answerLine}</p> : null}
              <div className="flex shrink-0 items-start gap-2">
                <PriceWatchButton cardId={card.id} slug={card.slug} name={title} variant="responsive" />
                <ShareButton responsive name={title} texts={shareTexts} medium="card" />
              </div>
            </div>
            {aliasesFor(card.slug).length ? <p className="mt-2 text-sm text-slate-400">Also known as {aliasesFor(card.slug).map((a) => `“${a}”`).join(", ")}</p> : null}
            <EbayTopButton query={ebayQuery} name={card.name} listings={ebayTop} card={card.slug} className="mt-4 hidden lg:block" />
            <MarketTopBuy best={best} alt={paidAlt} page="card" slug={card.slug} />
            <MarketAlertCta
              cardId={card.id}
              slug={card.slug}
              name={title}
              cardPath={loc}
              providers={enabledProviders()}
              unpriced={unpriced}
              preorder={preRelease}
              emailOn={emailOn}
            />
            <div className="pp-facts mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MarketTiles tiles={tiles} now={now} />
              {stats.slice(0, 2).map((s) => (
                <div key={s.label}>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {s.label}
                  </p>
                  <p className="num mt-1 text-xl font-bold text-white">
                    {s.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* A card from an unreleased set, or one no market stocks: eBay's
              search is the way to buy it (RiftCompare's EbayBuyCta). */}
          {preRelease || noListingAnywhere ? (
            <EbayBuyCta
              query={ebayQuery}
              name={title}
              heading={preRelease ? undefined : `Search eBay for ${title}`}
              preRelease={preRelease}
              source={preRelease ? "card-prerelease" : "card-no-listing"}
              page="card"
              card={card.slug}
            />
          ) : null}

          <ReleaseAlertSlot setSlug={card.set.slug} setName={card.set.name} releasedOn={card.set.releasedOn} source="card" cardId={card.id} cardName={title} unreleasedOnly />

          <p className="text-right text-xs text-slate-400">
            Cheapest first by item price; postage is added at each store&apos;s
            checkout.{" "}
            <Link href="/methodology" className="text-brand-400 hover:underline">
              How we compare prices →
            </Link>
          </p>

          {/* Jump links (owner, 2026-11-23 UX review, P1 13: long product pages). Plain anchors; no request reads. */}
          <MarketSectionNav sections={[{ id: "price-comparison", label: "Prices" }, { id: "history", label: "History" }, { id: "faq", label: "Questions" }, { id: "printings", label: "Printings" }]} />
          <MarketNoListings states={noListings} cardId={card.id} name={title} slug={card.slug} setName={card.set.name} setSlug={card.set.slug} preRelease={preRelease} inStockPrintings={inStockPrintings} />

          <MarketBoard
            boards={boards}
            productId={card.id}
            page="card"
            now={now}
            id="price-comparison"
            slug={card.slug}
            name={title}
            image={card.hasImage ? cardImage.large(card.id) : null}
            preRelease={preRelease}
            tcgRef={{ marketUsd: card.marketUsd, href: tcgHref, url: card.tcgplayerUrl }}
          />
          <CardConversionCta cardId={card.id} slug={card.slug} name={title} />
          {/* Under the comparison, never in it: TCGplayer's market price as a
              reference with its affiliate button, then the card's eBay banner
              and TCGplayer's (ads: kept for every plan). */}
          <MarketReference marketUsd={card.marketUsd} tcgHref={tcgHref} page="card" card={card.slug} />
          {/* The smart ad test (lib/smart-ads.ts, owner 2026-12-11): an empty, height-reserved slot; the visitor's arm draws in the browser. */}
          <SmartAds
            ctx={{
              kind: "card",
              setId: card.set.id,
              key: `c${card.id}`,
              self:
                card.marketUsd && card.marketUsd > 0 && card.tcgplayerUrl && card.hasImage
                  ? { k: `c${card.id}`, name: title, img: cardImage.thumb(card.id), usd: card.marketUsd, tcg: card.tcgplayerUrl, q: ebayQuery }
                  : null,
            }}
          />
          {cardText ? <div className="lg:hidden">{cardText}</div> : null}

          <div id="history" className="scroll-mt-40 xl:scroll-mt-36">
            <MarketHistory history={shownHistory} live={liveIn} />
          </div>
          {/* The page's one ad block, right after the prices and their history (2026-12-27: it sat at the very end, where few got to). */}
          <InlineAds page="card" about={{ id: card.set.id, name: card.set.name }} />

          <InlineSignupPrompt surface="card" title="Get the top deals in your market, free" body="A free account shows Deal Finder's three biggest savings in your market right now, and is how you get a paid plan if you ever want one." />

          {/* ── Our own analysis: leads over the FAQ and the affiliate blocks ── */}
          <section className="pp-read" aria-label={`About ${card.name}`}>
            <h2 className="font-bold text-white">About {card.name}</h2>
            <div className="mt-3 max-w-3xl space-y-3 text-sm leading-relaxed text-slate-300">
              <MarketParagraphs paras={paragraphs} />
              {card.effect ? (
                <p className="text-slate-400">
                  <KeywordText text={card.effect.replace(/\n+/g, " ")} />
                </p>
              ) : null}
            </div>
            {card.subtypes.length || keys.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {card.subtypes.map((t) => (
                  <Link key={t} href={traitHref(traits, t) ?? `/browse?q=${encodeURIComponent(t)}`} className="chip bg-ink-800 text-slate-400 transition-colors hover:bg-ink-700 hover:text-slate-200">
                    {t}
                  </Link>
                ))}
                {keys.map((k) => (
                  <Link key={k.slug} href={`/keywords/${k.slug}`} className="chip bg-ink-800 text-slate-400 transition-colors hover:bg-ink-700 hover:text-slate-200">
                    [{k.name}]
                  </Link>
                ))}
              </div>
            ) : null}
            {/* Facet chips render only where the page they point at exists. */}
            <div className="mt-4 flex flex-wrap gap-2 border-t border-ink-800 pt-4">
              {typeFacet ? (
                <Link href={`/cards/type/${typeFacet.slug}`} className="chip bg-ink-800 text-slate-400 transition-colors hover:bg-ink-700 hover:text-slate-200">
                  More {typeFacet.label} cards →
                </Link>
              ) : null}
              {rarityFacet ? (
                <Link href={`/cards/rarity/${rarityFacet.slug}`} className="chip bg-ink-800 text-slate-400 transition-colors hover:bg-ink-700 hover:text-slate-200">
                  More {rarityFacet.label} cards →
                </Link>
              ) : null}
              {printingFacet && card.printing !== "standard" ? (
                <Link href={`/cards/printing/${printingFacet.slug}`} className="chip bg-ink-800 text-slate-400 transition-colors hover:bg-ink-700 hover:text-slate-200">
                  More {printingFacet.label} cards →
                </Link>
              ) : null}
              {card.colors.map((c) =>
                COLORS[c as keyof typeof COLORS] ? (
                  <Link key={c} href={`/colors/${COLORS[c as keyof typeof COLORS].slug}`} className="chip bg-ink-800 text-slate-400 transition-colors hover:bg-ink-700 hover:text-slate-200">
                    More {c} cards →
                  </Link>
                ) : null,
              )}
              {card.cardType === "Leader" && card.number ? (
                <Link href={`/leaders/${leaderSlug(card.name, card.number)}`} className="chip bg-ink-800 text-slate-400 transition-colors hover:bg-ink-700 hover:text-slate-200">
                  {card.name} decks and cards →
                </Link>
              ) : null}
            </div>
          </section>

          <section id="faq" className="pp-read scroll-mt-40 xl:scroll-mt-36">
            <h2 className="font-bold text-white">Frequently asked questions</h2>
            <dl className="mt-3 space-y-4">
              <MarketFaq faqs={faqs} />
            </dl>
          </section>

          <MarketTable tables={tables} name={card.name} />
          <AdSlot slot="card" thin={!state.hasListings && card.marketUsd == null} />

          <section className="pp-read" aria-label="Do more with this price">
            <h2 className="font-bold text-white">Do more with this price</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {tools.map((t) => (
                <li key={t.href}>
                  <Link href={t.href} className="block rounded-lg border border-ink-700 bg-ink-850 p-3 transition-colors hover:border-ink-600 hover:bg-ink-800">
                    <span className="block text-sm font-semibold text-white">{t.label} →</span>
                    <span className="mt-0.5 block text-xs text-slate-400">{t.sub}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="pp-read">
            <h2 className="mb-3 text-lg text-white">Card details</h2>
            <dl className="grid grid-cols-1 gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
              {[
                ["Card number", card.number ?? "—"],
                ["Set", `${card.set.name} (${card.set.code})`],
                ["Set type", SET_KINDS[card.set.kind]?.label ?? card.set.kind],
                [
                  "Released",
                  card.set.releasedOn ? longDate(card.set.releasedOn) : "—",
                ],
                [
                  "Rarity",
                  `${rarityLabel(card.rarity)}${card.rarity && card.rarity !== rarityLabel(card.rarity) ? ` (${card.rarity})` : ""}`,
                ],
                ["Printing", card.variant ?? "Standard"],
                ["Card type", card.cardType ?? "—"],
                ["Colour", card.colors.join(" / ") || "—"],
                ...stats.map(
                  (s) => [s.label, String(s.value)] as [string, string],
                ),
                ["Attribute", card.attribute ?? "—"],
                ["Types", card.subtypes.join(", ") || "—"],
                ["Finish", card.finish ?? "—"],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between gap-4 border-b border-ink-800 py-1.5"
                >
                  <dt className="text-slate-400">{k}</dt>
                  <dd className="text-right font-medium text-slate-100">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-slate-500">
              TCGplayer listing:{" "}
              <a
                href={tcgHref}
                className="underline hover:text-slate-300"
                rel={outboundRel()}
                target="_blank"
                data-retailer="tcgplayer"
                data-page="card"
                data-card={card.slug}
                data-surface="card_details"
              >
                {card.tcgName}
              </a>
            </p>
          </section>

          {/* The last in-column section: captured eBay listings and slabs. */}
          <section className="card-surface p-5" aria-label="Also available on eBay">
            <h2 className="font-bold text-white">Also available on eBay</h2>
            <EbayPanelIntro />
            <MarketEbayPanel data={panel} raw={rawIn} query={ebayQuery} name={title} card={card.slug} preRelease={preRelease} />
          </section>
        </div>
      </div>

      {siblings.length ? (
        <section id="printings" className="mt-10 scroll-mt-20">
          <SectionHeader
            title={`Other printings of ${card.number}`}
            sub={<>The same card in other art, finishes and promo releases — priced in <MarketPlace />.</>}
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {siblings.slice(0, 12).map((s) => (
              <CardTile
                key={s.id}
                card={s}
                setCode={cat.setById.get(s.setId)?.code ?? ""}
              />
            ))}
          </div>
        </section>
      ) : null}

      {cheaper.length ? (
        <section className="mt-10">
          <SectionHeader title={`Cheaper ${card.colors[0] ?? ""} ${card.cardType ?? "card"}s in ${card.set.name}`.replace(/\s+/g, " ")} sub="Same set, colour and type, strictly cheaper on TCGplayer." />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {cheaper.map((s) => (
              <CardTile key={s.id} card={s} setCode={card.set.code} />
            ))}
          </div>
        </section>
      ) : null}

      {sameChar.length ? (
        <section className="mt-10">
          <SectionHeader title={`More ${card.name} cards`} sub="Every other card with this name, across sets." />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {sameChar.map((s) => (
              <CardTile key={s.id} card={s} setCode={cat.setById.get(s.setId)?.code ?? ""} />
            ))}
          </div>
        </section>
      ) : null}

      {fromSet.length ? (
        <section className="mt-10">
          <SectionHeader
            title={`More from ${card.set.name}`}
            action={
              <Link href={`/sets/${card.set.slug}`} className="btn-ghost">
                Full {card.set.code} list →
              </Link>
            }
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {fromSet.map((s) => (
              <CardTile
                key={s.id}
                card={s}
                setCode={card.set.code}
              />
            ))}
          </div>
        </section>
      ) : null}

      {/* The one in-page ad block (owner, 2026-11-13): chase cards on eBay and TCGplayer, below every price, chart and related card,
          never between a buyer and the board. */}

      <DecksUsingCard cardId={card.id} />

      <CardViewBeacon slug={card.slug} cardId={card.id} cardName={card.name} rarity={card.rarity} />
      <RecentlyViewed className="mt-10" record={{ slug: card.slug, name: card.name, variant: card.variant, setCode: card.set.code, number: card.number, img: card.hasImage ? cardImage.thumb(card.id) : null }} />

      <RelatedGuides guides={guides} className="card-surface mt-10 p-5" />
      <MarketStickyBuyBar best={best} paid={paidBest} boardId="price-comparison" page="card" slug={card.slug} name={title} cardId={card.id} />
    </div>
  );
}
