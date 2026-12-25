import { InlineAds } from "@/components/InlineAds";
import { HubIntro } from "@/components/HubIntro";
import type { Metadata } from "next";
import Link from "next/link";
import { DiscoveryTip } from "@/components/DiscoveryTip";
import { SealedFilters } from "@/components/SealedFilters";
import { SealedSort } from "@/components/SealedSort";
import { SearchOutcome } from "@/components/SearchOutcome";
import { SealedTile } from "@/components/SealedTile";
import { AffiliateDisclosure } from "@/components/AffiliateDisclosure";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import { SEALED_KINDS } from "@/lib/constants";
import { ebaySearchUrl, outboundRel } from "@/lib/affiliate";
import { itemListLd } from "@/lib/jsonld";
import { filterSealed, isSealedFiltered, parseSealedQuery, sortSealed, type SealedCtx } from "@/lib/sealed-query";
import { COUNTRIES, type Country } from "@/lib/country";
import { getCatalog, getSealedCatalog, getSealedSoldOut, getSiteStats } from "@/lib/data";
import { int, longDate, money } from "@/lib/format";
import { getCountry } from "@/lib/get-country";
import { longDateOf, preorderGroups, preorderRouteOf } from "@/lib/preorders";
import { newestBoosterSet } from "@/lib/selectors";
import { pageOg } from "@/lib/og/meta";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { storesIn } from "@/lib/stores";

const SHORT_PLACE: Record<Country, string> = { AU: "Australia", US: "the US", UK: "the UK", SG: "Singapore", CA: "Canada", EU: "Europe" };

const TITLE = "One Piece Booster Box & Sealed Prices"; // + " | OP Compare" = 50 chars
const DESCRIPTION =
  "One Piece booster box prices, plus cases, packs, starter decks and collections, compared across the stores we track in six markets.";

// A filtered /sealed is a thin slice of the same list: noindex, follow, with the
// canonical on the unfiltered page (sort and layout alone do not count).
export function generateMetadata({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }): Metadata {
  const filtered = isSealedFiltered(parseSealedQuery(searchParams));
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: "/sealed" },
    openGraph: pageOg("/sealed"),
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function SealedPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const country = getCountry();
  const c = COUNTRIES[country];
  const [cat, sealed, soldOutIds, stats] = await Promise.all([getCatalog(), getSealedCatalog(), getSealedSoldOut().catch(() => null), getSiteStats().catch(() => null)]);
  const query = parseSealedQuery(searchParams);
  const filtered = isSealedFiltered(query);
  const ctx: SealedCtx = {
    country,
    setSlugOf: (id) => (id != null ? cat.setById.get(id)?.slug : undefined),
    setReleased: (id) => (id != null ? cat.setById.get(id)?.releasedOn ?? undefined : undefined),
    setTextOf: (id) => {
      const set = id != null ? cat.setById.get(id) : undefined;
      return set ? `${set.code} ${set.name}` : undefined;
    },
  };
  const rows = sortSealed(filterSealed(sealed, query, ctx), query.sort, ctx);
  const soldOut = new Set(soldOutIds?.[country] ?? []);
  const newest = newestBoosterSet(cat.sets);
  // A pre-order page is linked only while its set is unreleased (each retires itself afterwards), soonest release first.
  const preorderLinks = preorderGroups(sealed, cat.sets, new Date().toISOString().slice(0, 10)).flatMap((g) =>
    g.set && preorderRouteOf(g.set) ? [{ code: g.set.code, href: preorderRouteOf(g.set)!, releasedOn: g.releasedOn }] : [],
  );
  const sets = cat.sets
    .filter((s) => s.sealedCount > 0)
    .sort((a, b) => (b.releasedOn ?? "").localeCompare(a.releasedOn ?? ""))
    .map((s) => ({ slug: s.slug, code: s.code, name: s.name }));
  const types = SEALED_KINDS.filter((k) => sealed.some((s) => s.kind === k));
  const shown = rows.slice(0, 120);
  const inStockHere = sealed.filter((s) => s.stores[country] > 0 && s.kind !== "Promo Pack").length;
  // The first line's price and day (AI answers often have only the title and the first 200 characters; DECISIONS.md, 2026-12-22).
  const boxFrom = sealed.reduce<number | null>((min, s) => (s.kind === "Booster Box" && s.stores[country] > 0 && s.low[country] != null && (min == null || s.low[country]! < min) ? s.low[country] : min), null);
  const readAt = stats?.lastImportAt ?? null;
  const families = [
    { label: "Booster boxes", q: "One Piece Card Game booster box sealed" },
    { label: "Starter decks", q: "One Piece Card Game starter deck sealed" },
    { label: "Double pack sets", q: "One Piece Card Game double pack set" },
    { label: "Premium boosters", q: "One Piece Card Game premium booster box" },
  ];

  return (
    <div>
      {shown.length && !filtered ? (
        <JsonLd
          data={{
            ...itemListLd("One Piece sealed products", "/sealed", shown.slice(0, 24).map((s) => ({ name: s.name, path: `/sealed/${s.slug}` }))),
            itemListElement: shown.slice(0, 24).map((s, i) => ({
              "@type": "ListItem",
              position: i + 1,
              // A Product needs an image (AEO audit, 2026-12-18: "Product without image"); a product with no photo is listed by name only.
              item: {
                ...(s.imageUrl ? { "@type": "Product", image: s.imageUrl } : {}),
                name: s.name,
                url: `${SITE_URL}/sealed/${s.slug}`,
                ...(s.imageUrl && s.low[country] != null
                  ? { offers: { "@type": "AggregateOffer", priceCurrency: c.currency, lowPrice: (s.low[country]! / 100).toFixed(2), offerCount: Math.max(1, s.stores[country]), availability: "https://schema.org/InStock" } }
                  : {}),
              },
            })),
          }}
        />
      ) : null}
      <Breadcrumbs trail={[{ name: "Sealed" }]} />
      {/* DexCompare's sealed list (owner, 2026-12-18: OP onto the Dex/MTG engine, sealed first): the market in the h1, the count,
          then straight into the grid; pre-orders and the newest set are one compact row of links, not cards above the results. */}
      <header className="max-w-[65ch]">
        <h1 className="text-2xl font-extrabold text-white sm:text-3xl">Compare One Piece sealed prices in {SHORT_PLACE[country]}</h1>
        <p className="mt-2 text-[15px] text-slate-300">
          <span className="num font-semibold text-white">{int(inStockHere)}</span> products in stock at {c.adjective} stores
          {readAt ? ` on ${longDate(readAt)}` : ""}
          {boxFrom != null ? (
            <>
              , booster boxes from <span className="num font-semibold text-white">{money(boxFrom, country)}</span>
            </>
          ) : null}
          . {SITE_NAME} checks {storesIn(country).length} {c.adjective} stores, beside TCGplayer and eBay. Prices are in {c.currency} and exclude shipping.
        </p>
        <HubIntro path="/sealed" />
      </header>

      {preorderLinks.length || newest ? (
        <nav aria-label="Pre-orders and the newest set" className="mt-4 flex flex-wrap gap-2">
          {preorderLinks.map((l) => (
            <Link key={l.code} href={l.href} className="chip min-h-10" title={`Every store's pre-order price, out ${longDateOf(l.releasedOn)}`}>
              <span className="font-bold">{l.code}</span> pre-orders · out {longDateOf(l.releasedOn)} →
            </Link>
          ))}
          {newest ? (
            <Link href={`/sealed?set=${newest.slug}`} className="chip min-h-10">
              Newest set: <span className="font-bold">{newest.code}</span> →
            </Link>
          ) : null}
        </nav>
      ) : null}

      <DiscoveryTip id="sealed-watch" surface="tip:sealed" tier="plus" className="mt-4">
        Silver can watch a booster box and tell you when it restocks or drops to the price you set.
      </DiscoveryTip>

      <div className="mt-6 flex flex-col gap-6 xl:flex-row">
        <SealedFilters types={types} sets={sets} currency={c.currency} />
        <div id="results" className="min-w-0 flex-1 scroll-mt-20">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-400">
              <span className="num font-semibold text-white">{int(rows.length)}</span> products
            </p>
            <SealedSort />
          </div>
          {query.q ? <SearchOutcome query={query.q} fixedTo={null} results={rows.length} template="sealed" /> : null}
          {rows.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {shown.map((s) => (
                <SealedTile key={s.id} s={s} country={country} setCode={s.setId ? cat.setById.get(s.setId)?.code : null} soldOut={soldOut.has(s.id)} />
              ))}
            </div>
          ) : (
            <>
              <EmptyState icon="browse" title="No sealed products match" body="Try another set or product type." primary={{ href: "/sealed", label: "Clear filters" }} />
              {/* Never a dead end (owner, 2026-11-23 UX review, P2 18): the most widely stocked products here instead. */}
              <h2 className="mt-6 text-lg text-white">Most widely stocked</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {[...sealed]
                  .filter((s) => s.stores[country] > 0 && s.kind !== "Promo Pack")
                  .sort((a, b) => b.stores[country] - a.stores[country] || a.id - b.id)
                  .slice(0, 8)
                  .map((s) => (
                    <SealedTile key={s.id} s={s} country={country} setCode={s.setId ? cat.setById.get(s.setId)?.code : null} soldOut={soldOut.has(s.id)} />
                  ))}
              </div>
            </>
          )}
          {rows.length > 120 ? <p className="mt-4 text-sm text-slate-400">Showing 120 of {rows.length}. Narrow by set or type to see the rest.</p> : null}
        </div>
      </div>

      {/* Marketplace searches: sealed boxes are the biggest baskets on the site,
          and eBay carries them (no Amazon here since 2026-11-12: a category search is not a product; each
          product page carries its own). A search, never a price or a stock claim. */}
      <section className="card-surface mt-8 p-5">
        <h2 className="text-lg font-extrabold text-white">Search the big marketplaces too</h2>
        <p className="mt-1 max-w-2xl text-sm text-slate-400">Boxes sell out and restock constantly, so it can be worth searching eBay as well before you buy.</p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {families.map((x) => (
            <div key={x.q} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ink-700 bg-ink-900/60 px-3 py-2.5">
              <span className="text-sm font-semibold text-white">{x.label}</span>
              <a href={ebaySearchUrl(country, x.q, "sealed-page")} target="_blank" rel={outboundRel()} data-retailer="ebay_sealed_search" data-page="sealed" data-surface="ebay_family" className="btn-ghost px-2.5 py-1 text-xs">
                eBay →
              </a>
            </div>
          ))}
        </div>
        <AffiliateDisclosure partner="ebay" />
      </section>
      {/* Ads sit below the page's own content, never above it (2026-11-19, core-update quality pass). */}
      <InlineAds page="sealed-list" className="mt-12" />
    </div>
  );
}
