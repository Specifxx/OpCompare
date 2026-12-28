import { PageStage } from "@/components/PageStage";
import { tierName } from "@/lib/sealed-rank";
import { SmartAds } from "@/components/SmartAds";
import { StoreSpotlight } from "@/components/advertise/StoreSpotlight";
import { ebayJsonLdOffers } from "@/lib/board";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LineChart } from "@/components/LineChart";
import { MarketSectionNav } from "@/components/MarketSectionNav";
import { RelatedGuides } from "@/components/RelatedGuides";
import { guidesForCatalogue, setOwnGuides } from "@/lib/content/catalogue-guides";
import { CardMarketsTable } from "@/components/CardMarketsTable";
import { EbayCardPanel } from "@/components/EbayCardPanel";
import { PriceBoard } from "@/components/PriceBoard";
import { SealedTile } from "@/components/SealedTile";
import { TcgMarketPrice } from "@/components/TcgMarketPrice";
import { ShareButton } from "@/components/ShareButton";
import { SealedWatchButton } from "@/components/SealedWatchButton";
import { Breadcrumbs, Faq, JsonLd, SectionHeader } from "@/components/ui";
import { affiliateUrl, ebayLabel, ebaySearchUrl, onePieceEbayQuery } from "@/lib/affiliate";
import { COUNTRIES, isoCountry } from "@/lib/country";
import { priceGap, shareText } from "@/lib/share-link";
import { buyRow, marketRows, sealedHeroRows } from "@/lib/quick-view";
import { SealedBuyBoot, SealedBuyHero } from "@/components/SealedBuyHero";
import {
  getCatalog,
  getProductHistory,
  getSealedCatalog,
  getSealedDetail,
} from "@/lib/data";
import { longDate, money, shortDate, usd } from "@/lib/format";
import { getCountry } from "@/lib/get-country";
import { InlineAds } from "@/components/InlineAds";
import { DiscordCta } from "@/components/DiscordCta";
import { TcgplayerCyberBanner } from "@/components/TcgplayerCyberBanner";
import { AmazonCheck } from "@/components/AmazonCheck";
import { amazonCarriesSealed } from "@/lib/amazon";
import { headline } from "@/lib/price";
import { SealedViewBeacon } from "@/components/SealedViewBeacon";
import { pageOg } from "@/lib/og/meta";
import { isPreRelease } from "@/lib/quick-view";
import { ReleaseAlertSlot } from "@/components/ReleaseAlertSlot";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { isStoreSource } from "@/lib/stores";
import { visitorHistory } from "@/lib/price-history-view";
import { BlackFridayStrip } from "@/components/BlackFridayStrip";
import { bfStripFor } from "@/lib/bf-strip-sealed";
import { BoxEvCard } from "@/components/BoxEvCard";
import { BOOSTER_SET_KINDS, boxEvOfSet, cheapestBoxOffer } from "@/lib/box-ev";
import { convertUsdCents } from "@/lib/fx";
import { PACKS_PER_BOX } from "@/lib/pack-composition";
import { sealedLine } from "@/lib/answer-lines";
import { cheapestStoreOffer, sealedHeading, sealedTitle, searchCode } from "@/lib/set-wording";
import { sourceLabel } from "@/lib/stores";

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [s, cat] = await Promise.all([getSealedDetail(params.slug), getCatalog().catch(() => null)]);
  if (!s) return { title: "Product not found" };
  // The set code searchers type ("op18 booster pack") leads the title and description (lib/set-wording.ts, 2026-12-15).
  const setCode = s.setId ? cat?.setById.get(s.setId)?.code ?? null : null;
  const sc = searchCode(setCode);
  const heading = sealedHeading(s.name, setCode);
  const best = cheapestStoreOffer(s.offers, "US");
  const lead = sc && heading !== s.name ? `One Piece ${sc.hyphen} ${s.name}` : heading;
  return {
    title: { absolute: sealedTitle(s.name, setCode) },
    description: `${lead}: ${best ? `from ${usd(best.priceCents)} at ${sourceLabel(best.source, "US")}, in stock` : "live prices"}, compared across stores in the US, Australia, the UK, Singapore, Canada and the EU${s.marketUsd ? `. TCGplayer market price ${usd(s.marketUsd)}` : ""}.`,
    alternates: { canonical: `/sealed/${s.slug}` },
    // A product with no offer in any market (and no pre-sale) is an empty page: noindex, still linked (growth report item 7, 2026-11-17).
    ...(s.offers.length === 0 && !s.presale ? { robots: { index: false, follow: true } } : {}),
    // The product shot on TCGplayer's CDN: nothing is generated here. No art: the site default.
    openGraph: pageOg(`/sealed/${s.slug}`, {
      title: `${s.name} | ${SITE_NAME}`,
      ...(s.imageUrl ? { images: [{ url: s.imageUrl, alt: s.name }] } : {}),
    }),
    twitter: { card: "summary_large_image", ...(s.imageUrl ? { images: [s.imageUrl] } : {}) },
  };
}

export default async function SealedDetailPage({ params }: Props) {
  const country = getCountry();
  const co = COUNTRIES[country];
  const [s, cat, all] = await Promise.all([
    getSealedDetail(params.slug),
    getCatalog(),
    getSealedCatalog(),
  ]);
  if (!s) notFound();
  const history = await getProductHistory(s.id);
  const vh = visitorHistory(history, country);
  const lite = all.find((x) => x.id === s.id);
  const h = lite
    ? headline(lite, country)
    : { kind: "none" as const, cents: null, stores: 0 };
  const set = s.setId ? cat.setById.get(s.setId) : undefined;
  const inMarket = s.offers.filter((o) => o.market === country && o.inStock);
  // "N stores" counts real stores only; the TCGplayer and eBay rows are listings, not stores.
  const inStores = inMarket.filter((o) => isStoreSource(o.source));
  // AEO (2026-12-08): the day the newest non-eBay listing in this market was read, shown as an absolute date above the
  // board so a crawler reading the server HTML can quote when the price was checked. From the offers already loaded.
  const newestCheck = s.offers
    .filter((o) => o.market === country && isStoreSource(o.source) && o.updatedAt)
    .reduce<string | null>((m, o) => (m == null || o.updatedAt > m ? o.updatedAt : m), null);
  const code = searchCode(set?.code);
  const line = sealedLine(`${sealedHeading(s.name, set?.code)}${code && set?.name ? ` (${code.hyphen} ${set.name})` : ""}`, s.offers, country, s.presale);
  const perPack =
    s.packCount && s.packCount > 1 && h.cents != null
      ? Math.round(h.cents / s.packCount)
      : null;
  // "Is this box worth it?" (components/BoxEvCard.tsx): Booster Box and Booster Case pages of a released booster set
  // whose cards are priced well enough, from the catalogue the page already reads (lib/box-ev.ts boxEvOfSet).
  const isCase = s.kind === "Booster Case";
  const boxPacks =
    (s.kind === "Booster Box" && s.packCount && s.packCount > 1 ? s.packCount : null) ??
    all.find((x) => x.setId === s.setId && x.kind === "Booster Box" && x.packCount != null && x.packCount > 1)?.packCount ??
    PACKS_PER_BOX;
  const boxEv =
    (s.kind === "Booster Box" || isCase) && set && BOOSTER_SET_KINDS.has(set.kind) && !s.presale ? boxEvOfSet(cat.cards, set.id, boxPacks) : null;
  const boxEvLocal = boxEv ? convertUsdCents(boxEv.evBoxCents, co.currency) : null;
  const boxStore = boxEv && !isCase ? cheapestBoxOffer(s.offers, country) : null;
  const sameSet = all
    .filter(
      (x) => x.setId === s.setId && x.id !== s.id && x.kind !== "Promo Pack",
    )
    .slice(0, 6);
  const sameKind = all
    .filter((x) => x.kind === s.kind && x.id !== s.id && x.setId !== s.setId)
    .sort((a, b) =>
      (
        b.releasedOn ??
        cat.setById.get(b.setId ?? 0)?.releasedOn ??
        ""
      ).localeCompare(
        a.releasedOn ?? cat.setById.get(a.setId ?? 0)?.releasedOn ?? "",
      ),
    )
    .slice(0, 6);
  const ebayQ = onePieceEbayQuery(
    `${s.name.replace(/\s+-\s+/, " ")} English`,
  ).replace(/\bbooster box\b/i, "booster (box,display)");

  // The Black Friday strip (lib/bf-strip-sealed.ts, 2026-11-19), through 1 Dec: facts this page already holds.
  const bf = bfStripFor({
    offers: s.offers,
    country,
    currentCents: h.kind === "listing" ? h.cents : null,
    history: vh.low.points,
    presale: s.presale,
    releasedOn: s.releasedOn ?? set?.releasedOn ?? null,
    name: s.name,
    slug: s.slug,
  });
  const ebayLd = ebayJsonLdOffers(inMarket, co.currency, isoCountry(country));
  // The sealed buy test (lib/sealed-buy-test.ts): the "buy" arm's button for this market's best price.
  const hero = sealedHeroRows(s.offers, country, `/sealed/${s.slug}`);
  // The page's questions, shown in the FAQ and as FAQPage JSON-LD (GEO, 18 Dec 2026).
  const faqItems: { q: string; a: string }[] = [
    {
      q: `How much is ${s.name}?`,
      a: `${h.kind === "listing" ? `The cheapest in-stock offer we track in ${co.place} is ${money(h.cents, country)}` : `No ${co.adjective} store we track has it in stock right now`}${
        s.marketUsd
          ? `; TCGplayer's market price is ${usd(s.marketUsd)}`
          : ""
      }. Postage is added at each store's checkout.`,
    },
    ...(s.packCount && s.packCount > 1
      ? [
          {
            q: "How many packs are inside?",
            a: `${s.packCount} booster packs.${perPack ? ` At the cheapest ${co.adjective} price that is ${money(perPack, country)} a pack.` : ""}`,
          },
        ]
      : []),
  ];

  return (
    // data-tier: every buy click on this page counts its product's tier (case, box, bundle, other) for the boxes and cases programme.
    <div data-tier={tierName(`${s.kind} ${s.name}`)}>
      <PageStage src={s.imageUrl?.replace("_in_1000x1000", "_400w")} />
      <SealedViewBeacon slug={s.slug} productId={s.id} />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: s.name,
          image: s.imageUrl ?? undefined,
          brand: { "@type": "Brand", name: "One Piece Card Game" },
          url: `${SITE_URL}/sealed/${s.slug}`,
          ...(inMarket.length
            ? {
                offers: {
                  "@type": "AggregateOffer",
                  priceCurrency: co.currency,
                  lowPrice: (
                    Math.min(...inMarket.map((o) => o.priceCents)) / 100
                  ).toFixed(2),
                  highPrice: (
                    Math.max(...inMarket.map((o) => o.priceCents)) / 100
                  ).toFixed(2),
                  offerCount: inMarket.length,
                  ...(ebayLd.length ? { offers: ebayLd } : {}),
                },
              }
            : {}),
        }}
      />
      {/* Phones: the trail is hidden to put the price rows on the first screen (2026-12-06); still in the HTML for search. */}
      <div className="hidden sm:block">
      <Breadcrumbs
        trail={[
          { href: "/sealed", name: "Sealed" },
          ...(set ? [{ href: `/sets/${set.slug}`, name: set.name }] : []),
          { name: s.name },
        ]}
      />
      </div>
      <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        {/* Phones show a small photo beside the title instead (below); this block sat alone on its own row and held the price
            table 136px lower on a 390px phone (design pass 2026-12-16). */}
        <div className="pp-plate hidden h-fit justify-self-center p-4 sm:block sm:w-72 lg:w-auto lg:justify-self-stretch lg:p-6">
          {s.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={s.imageUrl}
              alt={`${s.name} — One Piece Card Game sealed product`}
              className="mx-auto aspect-square w-full object-contain"
            />
          ) : (
            <div className="grid aspect-square place-items-center text-sm text-[#52525b]">
              No image yet
            </div>
          )}
        </div>
        <div className="min-w-0 space-y-6">
          <div className="pp-info">
            <div className="flex flex-wrap gap-2">
              <span className="chip border border-ink-700 bg-ink-850 font-semibold text-slate-200">
                {s.kind}
              </span>
              {set ? (
                <span className="chip border border-ink-700 bg-ink-850 text-slate-300">
                  {set.code}
                </span>
              ) : null}
              {s.presale ? (
                <span className="chip bg-gold/20 font-semibold text-gold">
                  Pre-order
                </span>
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap items-start justify-between gap-3 sm:mt-3">
              <div className="min-w-0 flex-[1_1_12rem]">
                {s.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={s.imageUrl}
                    alt={`${s.name} — One Piece Card Game sealed product`}
                    className="float-right mb-1.5 ml-3 pp-plate aspect-square w-28 object-contain p-2 sm:hidden"
                  />
                ) : null}
                <h1 className="text-white">
                  {sealedHeading(s.name, set?.code)}
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  {set ? (
                    <Link
                      href={`/sets/${set.slug}`}
                      className="hover:text-white"
                    >
                      {set.name}
                    </Link>
                  ) : (
                    "One Piece Card Game"
                  )}
                  {s.releasedOn || set?.releasedOn
                    ? ` · ${s.presale ? "out" : "released"} ${longDate(s.releasedOn ?? set?.releasedOn)}`
                    : ""}
                </p>
              </div>
              {/* The dated one-line answer (2026-12-15, "op18 booster pack"; price first since 2026-12-22, lib/answer-lines.ts): the
                  cheapest in-stock STORE price in this market, where, and how many stores have it. Never eBay or Amazon. Right after
                  the heading in the HTML, drawn under the buttons at full width: beside them it ran to nine short lines on a phone. */}
              {line ? (
                <p className="order-last basis-full text-sm leading-relaxed text-slate-300 [font-feature-settings:'lnum'_1]" data-answer-line>
                  {line.before}
                  <strong className="text-white">{line.price}</strong>
                  {line.after}
                </p>
              ) : null}
              {/* min-w-0 on the row and the watch block: at 390px the watch
                  block's note ran to its max-w-xs and pushed the Share button
                  past the screen edge (2026-11-03 phone audit). */}
              <div className="flex min-w-0 items-start gap-2">
                {/* The sealed buy test (lib/sealed-buy-test.ts): "watch" keeps this Watch button as the primary action; "buy"
                    shows the heart instead and the buy button below. The boot script picks the arm before paint. */}
                <SealedBuyBoot />
                <SealedWatchButton sealedId={s.id} slug={s.slug} name={s.name} className={`min-w-0 max-w-xs${hero ? " sb-watch" : ""}`} />
                {hero ? <span className="sb-heart"><SealedWatchButton compact sealedId={s.id} slug={s.slug} name={s.name} /></span> : null}
                <ShareButton responsive name={s.name} medium="sealed" text={shareText(s.name, priceGap(marketRows(s.offers, country).map((o) => ({ priceCents: o.priceCents, retailerName: buyRow(o, country, `/sealed/${s.slug}`).label }))), (c) => money(c, country))} />
              </div>
            </div>
            {hero ? <SealedBuyHero best={hero.best} paid={hero.paid} country={country} slug={s.slug} presale={s.presale} /> : null}
            <div className="pp-facts mt-6 hidden grid-cols-2 gap-3 sm:grid sm:grid-cols-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Cheapest · {co.place}
                </p>
                <p className="num mt-1 text-xl font-bold text-accent">
                  {h.kind === "listing"
                    ? money(h.cents, country)
                    : h.kind === "reference"
                      ? `≈ ${money(h.cents, country)}`
                      : "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  In stock at · {co.code}
                </p>
                <p className="num mt-1 text-xl font-bold text-white">
                  {inStores.length} {inStores.length === 1 ? "store" : "stores"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Per pack
                </p>
                <p className="num mt-1 text-xl font-bold text-white">
                  {perPack ? money(perPack, country) : "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  TCGplayer market
                </p>
                <p className="num mt-1 text-xl font-bold text-white">
                  {s.marketUsd ? usd(s.marketUsd) : "—"}
                </p>
              </div>
            </div>
          </div>
          {/* Jump links (owner, 2026-11-23 UX review, P1 13: the page is long). Plain anchors in the server HTML. */}
          <MarketSectionNav sections={[{ id: "prices", label: "Prices" }, { id: "history", label: "History" }, { id: "faq", label: "Questions" }]} />
          {bf && <BlackFridayStrip {...bf} />}
          {newestCheck && shortDate(newestCheck) && (
            <p className="mb-2 text-xs text-slate-400" data-prices-checked="">
              Prices checked <time dateTime={newestCheck}>{shortDate(newestCheck)}</time>
            </p>
          )}
          <PriceBoard
            id="prices"
            productId={s.id}
            offers={s.offers}
            country={country}
            ebayQuery={ebayQ}
            page="sealed"
            noun="product"
            slug={s.slug}
            name={s.name}
            image={s.imageUrl ?? null}
            tcgRef={{ marketUsd: s.marketUsd, href: affiliateUrl(s.tcgplayerUrl, "tcgplayer", `/sealed/${s.slug}`), url: s.tcgplayerUrl }}
            /* Amazon (lib/amazon.ts): a search on the visitor's Amazon, the third pinned row after eBay and TCGplayer
               (owner, 2026-11-03; above the board 2026-10-30 to 2026-11-03). */
            thirdRow={amazonCarriesSealed(s.kind) ? <AmazonCheck country={country} name={s.name} slug={s.slug} /> : undefined}
            preRelease={
              s.presale ||
              isPreRelease(
                s.releasedOn ?? set?.releasedOn ?? null,
                new Date().toISOString().slice(0, 10),
              )
            }
          />
          {/* A store's paid spotlight (owner, 2026-12-09): under the board, never in it; only where that store has it in stock here. */}
          <StoreSpotlight site="op" market={country} rows={s.offers.filter((o) => o.market === country && isStoreSource(o.source)).map((o) => ({ url: o.url, inStock: o.inStock }))} />
          {/* Fiverr usability review, 2026-11-25: "is this looking at all the pricing, or only the sites you get a commission from?" */}
          <p className="!mt-2 text-xs text-slate-400">
            Every store we track is listed, whether it pays us or not, in price order. <Link href="/methodology" className="underline underline-offset-2 hover:text-slate-100">How we compare</Link>
          </p>
          {/* The smart ad test (lib/smart-ads.ts, owner 2026-12-11): an empty, height-reserved slot; the visitor's arm draws in the browser. */}
          <SmartAds
            ctx={{
              kind: "sealed",
              setId: s.setId,
              key: `s${s.id}`,
              self:
                !s.presale && s.marketUsd && s.marketUsd > 0 && s.imageUrl && s.tcgplayerUrl
                  ? { k: `s${s.id}`, name: s.name, img: s.imageUrl, usd: s.marketUsd, tcg: s.tcgplayerUrl, q: ebayQ }
                  : null,
            }}
          />
          {/* The price history sits right under the prices (owner, 2026-11-23 UX review, P1 13), above the banners. */}
          <section id="history" className="card-surface scroll-mt-40 p-5 xl:scroll-mt-36">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg text-white">{vh.title}</h2>
              <p className="text-xs text-slate-400">TCGplayer market shown in {vh.currency} at an indicative rate{vh.lowSince && vh.lowDays < history.length ? `; ${co.place} listing history starts ${longDate(vh.lowSince)}` : ""}</p>
            </div>
            <LineChart
              series={[
                { label: `Cheapest ${co.adjective} listing`, color: "#ff6b6b", points: vh.low.points },
                { label: "TCGplayer market (converted)", color: "#e9b73a", points: vh.market.points, dashed: true },
              ]}
              format={(v) => money(Math.round(v), country)}
              empty="The chart draws once there are two days of prices."
            />
          </section>
          {s.presale && set ? <ReleaseAlertSlot setSlug={set.slug} setName={set.name} releasedOn={set.releasedOn} source="sealed" unreleasedOnly /> : null}
          <CardMarketsTable offers={s.offers} name={s.name} country={country} noun="price by market" />
          {/* The page's one ad block, right after the prices and their history (2026-12-27: it sat at the very end, where few got to). */}
          <InlineAds page="sealed" about={set ? { id: set.id, name: set.name, skip: s.slug } : null} />
          {boxEv && boxEvLocal != null && set && (
            <BoxEvCard
              setCode={set.code}
              setName={set.name}
              evText={money(boxEvLocal, country)}
              priceText={boxStore ? money(boxStore.priceCents, country) : null}
              ratio={boxStore && boxStore.priceCents > 0 ? boxEvLocal / boxStore.priceCents : null}
              chaseHeavy={boxEv.chaseShare >= 0.9}
              isCase={isCase}
              converted={co.currency !== "USD"}
            />
          )}
          {/* The Discord hub's restock and price-drop feed, under the comparison (owner, 2026-11-20). */}
          {/* TCGplayer's Cyber Weekend banner (lib/tcgplayer-cyber.ts): under the comparison, 22 Nov to 1 Dec, labelled Ad. */}
          <TcgplayerCyberBanner
            href={affiliateUrl(
              `https://www.tcgplayer.com/search/one-piece-card-game/product?productLineName=one-piece-card-game&q=${encodeURIComponent(s.name)}&ProductTypeName=Sealed+Products`,
              "tcgplayer",
              `/sealed/${s.slug}`,
            )}
            at={Date.now()}
            page="sealed"
            slug={s.slug}
            className="mt-4"
          />
          <DiscordCta className="mt-4" />
          {/* TCGplayer's market price: a reference under the comparison, with
              its affiliate button — never a row in it. */}
          <TcgMarketPrice
            marketUsd={s.marketUsd}
            href={affiliateUrl(s.tcgplayerUrl, "tcgplayer", `/sealed/${s.slug}`)}
            page="sealed"
            card={s.slug}
          />
          {/* Listings tab only: no graded slabs for sealed product. */}
          <EbayCardPanel productId={s.id} country={country} query={ebayQ} name={s.name} card={s.slug} page="sealed" sealed preRelease={s.presale || isPreRelease(s.releasedOn ?? set?.releasedOn ?? null, new Date().toISOString().slice(0, 10))} />
        </div>
      </div>
      {sameSet.length ? (
        <section className="mt-10">
          <SectionHeader title={`More ${set?.code ?? ""} sealed`} />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {sameSet.map((x) => (
              <SealedTile
                key={x.id}
                s={x}
                country={country}
                setCode={set?.code}
              />
            ))}
          </div>
        </section>
      ) : null}
      {sameKind.length ? (
        <section className="mt-10">
          <SectionHeader
            title={`Other ${s.kind.toLowerCase()}s`}
            sub="The same product type from other sets, newest first."
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {sameKind.map((x) => (
              <SealedTile
                key={x.id}
                s={x}
                country={country}
                setCode={x.setId ? cat.setById.get(x.setId)?.code : null}
              />
            ))}
          </div>
        </section>
      ) : null}
      <section id="faq" className="mt-10 scroll-mt-40 xl:scroll-mt-36">
        <SectionHeader title="Questions" />
        <Faq items={faqItems} />
        {/* GEO (Bill, 18 Dec 2026): the same visible questions as FAQPage, so answer engines can quote them. */}
        <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqItems.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      </section>
      <RelatedGuides
        guides={[...(set ? setOwnGuides(set.code, 1) : []), ...guidesForCatalogue("sealed")].filter((g, i, a) => a.findIndex((x) => x.slug === g.slug) === i).slice(0, 3)}
        className="card-surface mt-10 p-5"
      />
    </div>
  );
}
