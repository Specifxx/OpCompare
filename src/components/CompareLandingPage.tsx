// The shared body for every "Compare One Piece Card Prices" landing page:
// the region-less head page (/compare-one-piece-card-prices, US) and the five
// per-region variants (/au|uk|ca|sg|eu/compare-one-piece-card-prices).
// Modelled on src/app/singles/page.tsx and src/app/price-guide/page.tsx:
// every figure comes from this site's own loaders at render time, prices are
// ranked cheapest first by delivered total (item + postage where known), and the
// "Popular now" list is the site's own most-looked-up cards (or, while search
// data is thin, the newest set's most valuable printings, labelled as such).
import { TitleAds } from "@/components/TitleAds";
import Link from "next/link";
import CardQuickLink from "@/components/CardQuickLink";
import { Breadcrumbs, Faq, JsonLd, SectionHeader, StatTile } from "@/components/ui";
import { cardLine } from "@/lib/answer-lines";
import { COUNTRIES, COUNTRY_LIST, type Country } from "@/lib/country";
import { getCatalog, getHomeStats, getPopular, getSealedCatalog } from "@/lib/data";
import { PRINTING_FACETS, RARITY_FACETS } from "@/lib/facets";
import { int, money, usd } from "@/lib/format";
import { breadcrumbLd, faqLd, itemListLd } from "@/lib/jsonld";
import { headline } from "@/lib/price";
import { COMPARE_PATH } from "@/lib/seo";
import { boosterBoxes, median, mostValuable, releasedSets } from "@/lib/selectors";
import { getTopDeals } from "@/lib/top-deals";
import { phoneTable } from "@/lib/phone-table";
import { RegionLine } from "@/components/RegionLine";

const PHONE = phoneTable(["Set", "Priced", "Median", "Dearest"], 3);

export const revalidate = 21600; // six hours, like the homepage

export async function CompareLandingPage({ country }: { country: Country }) {
  const info = COUNTRIES[country];
  const path = COMPARE_PATH[country];
  const [cat, stats, popular, deals, sealed, answer] = await Promise.all([
    getCatalog(),
    getHomeStats(),
    getPopular(24),
    getTopDeals(country),
    getSealedCatalog().catch(() => []),
    cardLine(country).catch(() => null),
  ]);
  const market = stats.statsByCountry[country];
  const singles = cat.cards.filter((c) => c.printing !== "don");
  const priced = singles.filter((c) => c.low[country] != null);
  const cheapest = [...priced].sort((a, b) => (a.low[country] ?? 0) - (b.low[country] ?? 0)).slice(0, 8);
  const valuable = mostValuable(cat.cards, 8);
  const popularCards = popular.cards.slice(0, 8);
  const boxes = boosterBoxes(sealed, cat.setById).slice(0, 6);
  const sealedPriced = sealed.filter((s) => s.low[country] != null).length;
  const sets = releasedSets(cat.sets).slice(0, 8);
  const cheapestCard = cheapest[0];
  const dearestCard = valuable[0];
  const faqs = [
    {
      q: `How does OP Compare compare One Piece card prices in ${info.place}?`,
      a: `We read the One Piece listings of ${market.stores} ${info.adjective} ${market.stores === 1 ? "store" : "stores"} twice a day, match each listing to its exact printing, and list every store's price cheapest first by delivered total (item price plus postage where known).`,
    },
    {
      q: `What is the cheapest One Piece single in ${info.place} right now?`,
      a: cheapestCard
        ? `The cheapest in-stock single we track is ${cheapestCard.name}${cheapestCard.variant ? ` (${cheapestCard.variant})` : ""} at ${money(cheapestCard.low[country], country)}. The full list is on this page, cheapest first.`
        : `No One Piece singles are in stock in ${info.place} right now.`,
    },
    {
      q: "Which One Piece card is the most valuable?",
      a: dearestCard
        ? `By TCGplayer's US market price, the most valuable One Piece printing we track is ${dearestCard.name}${dearestCard.variant ? ` (${dearestCard.variant})` : ""} at ${usd(dearestCard.marketUsd)}. That is a market reference, not a store's asking price.`
        : "No card has a TCGplayer market price right now.",
    },
    {
      q: "Do the prices include postage?",
      a: "No. The big price on each row is the delivered total (item price plus postage where known), with the item price under it. Where a store publishes no postage, the row ranks by its item price alone.",
    },
    {
      q: "How often are prices updated?",
      a: "Twice a day, at 07:07 and 19:07 UTC. A price can change or sell out between imports, so always confirm on the store's own site before buying.",
    },
  ];

  return (
    <div>
      <JsonLd data={faqLd(faqs)} />
      <JsonLd data={breadcrumbLd([{ name: "Compare One Piece card prices", path }])} />
      <JsonLd
        data={itemListLd(
          "Most popular One Piece cards",
          path,
          popularCards.map((c) => ({ name: `${c.name}${c.variant ? ` (${c.variant})` : ""} ${c.number ?? ""}`.trim(), path: `/card/${c.slug}` })),
        )}
      />
      <Breadcrumbs trail={[{ name: "Compare One Piece card prices" }]} />
      <h1 className="text-2xl font-extrabold text-white sm:text-4xl">
        {country === "US" ? "Compare One Piece card prices" : `Compare One Piece card prices in ${info.place}`}
      </h1>
      {/* One price first (AI answers, 2026-12-23): a card people look for, its store and the day; the tiles below hold the counts. */}
      <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-slate-300">
        {answer ? `${answer} ` : null}
        {int(singles.length)} One Piece Card Game printings compared across {int(market.stores)} {info.adjective} {market.stores === 1 ? "store" : "stores"}
        {country === "US" ? " and TCGplayer" : ""}, cheapest delivered total first. Prices are imported twice a day.
      </p>
      <RegionLine />
      <TitleAds />

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Printings listed" value={int(singles.length)} sub="Every printing has its own row" />
        <StatTile label={`Priced in ${info.place}`} value={int(priced.length)} sub={`${Math.round((priced.length / Math.max(1, singles.length)) * 100)}% have a seller in stock`} />
        <StatTile label={`Stores in ${info.place}`} value={int(market.stores)} sub="Plus TCGplayer in the US" />
        <StatTile label="Sealed priced" value={int(sealedPriced)} sub="Booster boxes, packs and decks" />
      </div>

      <section className="mt-8">
        <SectionHeader title="Most popular right now" />
        <p className="mb-3 text-sm text-slate-400">
          {popular.kind === "popular"
            ? "The cards searched most on OP Compare."
            : "The newest booster set's most valuable printings."}
        </p>
        <ol className="grid gap-2 sm:grid-cols-2">
          {popularCards.map((c, i) => {
            const h = headline(c, country);
            return (
              <li key={c.id} className="card-surface flex items-center justify-between gap-3 p-3">
                <span className="min-w-0 truncate">
                  <span className="num mr-2 text-slate-500">{i + 1}</span>
                  <CardQuickLink slug={c.slug} className="font-semibold text-white hover:text-brand-400">
                    {c.name}
                    {c.variant ? ` (${c.variant})` : ""}
                  </CardQuickLink>{" "}
                  <span className="text-xs text-slate-400">{c.number}</span>
                </span>
                <span className="num shrink-0 text-sm font-semibold text-slate-200">
                  {h.kind === "listing" ? money(h.cents, country) : h.kind === "reference" ? `≈ ${money(h.cents, country)}` : "—"}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mt-8">
        <SectionHeader title={`Cheapest singles in stock in ${info.place}`} />
        <ol className="grid gap-2 sm:grid-cols-2">
          {cheapest.map((c, i) => (
            <li key={c.id} className="card-surface flex items-center justify-between gap-3 p-3">
              <span className="min-w-0 truncate">
                <span className="num mr-2 text-slate-500">{i + 1}</span>
                <CardQuickLink slug={c.slug} className="font-semibold text-white hover:text-brand-400">
                  {c.name}
                  {c.variant ? ` (${c.variant})` : ""}
                </CardQuickLink>{" "}
                <span className="text-xs text-slate-400">{c.number}</span>
              </span>
              <span className="num shrink-0 text-sm font-semibold text-accent">{money(c.low[country], country)}</span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-slate-500">
          Item price alone; postage is added at the seller&apos;s checkout.{" "}
          <Link href="/price-guide" className="text-brand-400 hover:underline">
            Every card in the price guide →
          </Link>
        </p>
      </section>

      <section className="mt-8">
        <SectionHeader title="Most valuable singles" action={<Link href="/price-guide" className="text-brand-400 hover:underline text-sm">Full price guide →</Link>} />
        <ol className="grid gap-2 sm:grid-cols-2">
          {valuable.map((c, i) => (
            <li key={c.id} className="card-surface flex items-center justify-between gap-3 p-3">
              <span className="min-w-0 truncate">
                <span className="num mr-2 text-slate-500">{i + 1}</span>
                <CardQuickLink slug={c.slug} className="font-semibold text-white hover:text-brand-400">
                  {c.name}
                  {c.variant ? ` (${c.variant})` : ""}
                </CardQuickLink>{" "}
                <span className="text-xs text-slate-400">{c.number}</span>
              </span>
              <span className="num shrink-0 text-sm font-semibold text-slate-200">{usd(c.marketUsd)}</span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-slate-500">TCGplayer US market price, for reference. A store&apos;s asking price can be higher or lower.</p>
      </section>

      {deals.drops.length > 0 ? (
        <section className="mt-8">
          <SectionHeader title="Price drops this week" />
          <ol className="grid gap-2 sm:grid-cols-2">
            {deals.drops.map((d) => (
              <li key={d.id} className="card-surface flex items-center justify-between gap-3 p-3">
                <span className="min-w-0 truncate">
                  <CardQuickLink slug={d.slug} className="font-semibold text-white hover:text-brand-400">
                    {d.title}
                    {d.variant ? ` (${d.variant})` : ""}
                  </CardQuickLink>{" "}
                  <span className="text-xs text-slate-400">{d.subtitle}</span>
                </span>
                <span className="num shrink-0 text-sm font-semibold text-slate-200">
                  {money(d.priceCents, country)} <span className="text-emerald-400">{d.badge}</span>
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-xs text-slate-500">
            Seven-day move in TCGplayer&apos;s market price.{" "}
            <Link href="/movers" className="text-brand-400 hover:underline">
              Every mover →
            </Link>
          </p>
        </section>
      ) : null}

      {boxes.length > 0 ? (
        <section className="mt-8">
          <SectionHeader title="Sealed: newest booster boxes" action={<Link href="/sealed" className="text-brand-400 hover:underline text-sm">All sealed →</Link>} />
          <ol className="grid gap-2 sm:grid-cols-2">
            {boxes.map((s) => (
              <li key={s.id} className="card-surface flex items-center justify-between gap-3 p-3">
                <span className="min-w-0 truncate">
                  <Link href={`/sealed/${s.slug}`} className="font-semibold text-white hover:text-brand-400">
                    {s.name}
                  </Link>{" "}
                  <span className="text-xs text-slate-400">{cat.setById.get(s.setId ?? -1)?.code ?? ""}</span>
                </span>
                <span className="num shrink-0 text-sm font-semibold text-slate-200">
                  {s.low[country] != null ? money(s.low[country], country) : s.marketUsd != null ? `≈ ${usd(s.marketUsd)}` : "—"}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <section className="mt-8">
        <SectionHeader title="Compare by set" />
        <div className="card-surface overflow-hidden">
          <table className={`${PHONE.className} w-full text-sm`} style={PHONE.style}>
            <thead>
              <tr className="border-b border-ink-800 text-left text-slate-400">
                <th className="px-4 py-3 font-semibold">Set</th>
                <th className="px-4 py-3 text-right font-semibold">Priced</th>
                <th className="px-4 py-3 text-right font-semibold">Median</th>
                <th className="px-4 py-3 font-semibold">Dearest card</th>
              </tr>
            </thead>
            <tbody>
              {sets.map((s) => {
                const cs = cat.cards.filter((x) => x.setId === s.id && x.printing !== "don");
                const ps = cs.filter((x) => x.low[country] != null);
                const top = [...ps].sort((a, b) => (b.low[country] ?? 0) - (a.low[country] ?? 0))[0];
                return (
                  <tr key={s.id} className="border-b border-ink-800/60 last:border-0">
                    <td className="px-4 py-3">
                      <Link href={`/sets/${s.slug}`} className="font-semibold text-brand-400 hover:underline">
                        {s.name}
                      </Link>{" "}
                      <span className="text-xs text-slate-500">{s.code}</span>
                    </td>
                    <td className="num px-4 py-3 text-right text-slate-300">
                      {ps.length}/{cs.length}
                    </td>
                    <td className="num px-4 py-3 text-right font-semibold text-accent">{money(median(ps.map((x) => x.low[country]!)), country)}</td>
                    <td className="truncate px-4 py-3 text-slate-200">
                      {top ? (
                        <CardQuickLink slug={top.slug} className="hover:text-brand-400 hover:underline">
                          {top.name}
                          {top.variant ? ` (${top.variant})` : ""}{" "}
                          <span className="num text-xs text-slate-400">{money(top.low[country], country)}</span>
                        </CardQuickLink>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          <Link href="/sets" className="text-brand-400 hover:underline">
            Every set →
          </Link>
        </p>
      </section>

      <section className="mt-8">
        <SectionHeader title="Compare by market" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {COUNTRY_LIST.map((c) => {
            const st = stats.statsByCountry[c.code];
            return (
              <Link key={c.code} href={COMPARE_PATH[c.code]} className="card-surface block p-4 hover:border-ink-600">
                <p className="text-sm font-semibold text-white">{c.label}</p>
                <p className="num mt-1 text-xl font-bold text-accent">{int(st.priced)}</p>
                <p className="text-xs text-slate-400">
                  printings priced · {st.stores} {st.stores === 1 ? "store" : "stores"}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <LinkBlock
          title="Compare by printing"
          links={PRINTING_FACETS.map((f) => ({ href: `/cards/printing/${f.slug}`, label: f.label }))}
        />
        <LinkBlock
          title="Compare by rarity"
          links={RARITY_FACETS.map((f) => ({ href: `/cards/rarity/${f.slug}`, label: f.label }))}
        />
        <LinkBlock
          title="Singles and sealed"
          links={[
            { href: "/singles", label: "All singles" },
            { href: "/sealed", label: "All sealed" },
            { href: "/price-guide", label: "Price guide" },
            { href: "/sets", label: "Sets" },
            { href: "/hot-100", label: "Hot 100" },
            { href: "/movers", label: "Movers" },
          ]}
        />
        <LinkBlock
          title="Compare in another market"
          links={COUNTRY_LIST.filter((c) => c.code !== country).map((c) => ({ href: COMPARE_PATH[c.code], label: c.label }))}
        />
      </div>

      <section className="mt-10 max-w-3xl">
        <h2 className="mb-3 text-2xl text-white">Questions</h2>
        <Faq items={faqs} />
      </section>
    </div>
  );
}

function LinkBlock({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <section className="card-surface p-5">
      <h2 className="mb-3 text-lg text-white">{title}</h2>
      <ul className="flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="chip border border-ink-700 bg-ink-850 text-slate-200 hover:border-ink-600">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
