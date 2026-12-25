import { InlineAds } from "@/components/InlineAds";
import { HubIntro } from "@/components/HubIntro";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, InShort, SectionHeader } from "@/components/ui";
import { SET_KINDS } from "@/lib/constants";
import { COUNTRIES } from "@/lib/country";
import { setLine } from "@/lib/answer-lines";
import { CardImage } from "@/components/CardImage";
import { BoxFan } from "@/components/list/BoxFan";
import { TypeArt, shapeOf } from "@/components/list/TypeArt";
import { getCatalog, getSealedCatalog, type CardLite, type SealedLite, type SetLite } from "@/lib/data";
import { int, longDate, money, shortDate } from "@/lib/format";
import { getCountry } from "@/lib/get-country";
import { upcomingSets } from "@/lib/selectors";
import { pageOg } from "@/lib/og/meta";
import { withArticle } from "@/lib/filter-chips";

export const metadata: Metadata = {
  title: "One Piece Sets — Card Lists & Prices for Every Set",
  description:
    "Every One Piece Card Game set in release order — booster sets, extra boosters, premium boosters, starter decks and promos — each with its full card list and live prices.",
  alternates: { canonical: "/sets" },
  openGraph: pageOg("/sets"),
};

/** The set as people know it: its box (or deck) on a lit plate with its dearest card leaning out; the card alone where no box is sold. */
function SetArt({ s, box, top }: { s: SetLite; box: SealedLite | undefined; top: CardLite | undefined }) {
  return (
    <span className="set-art" data-k={shapeOf(box?.kind ?? "Booster Box")}>
      {top?.hasImage ? (
        <span className={box ? "set-lean" : "set-only"}>
          <CardImage id={top.id} hasImage size="thumb" alt={`${top.name}, the most valuable ${s.code} card`} />
        </span>
      ) : null}
      {box?.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="set-box" src={box.imageUrl.replace("_in_1000x1000", "_400w")} alt={`${s.code} ${s.name} ${box.kind.toLowerCase()}`} loading="lazy" decoding="async" width={112} height={112} />
      ) : top?.hasImage ? null : (
        <span className="pc-soon"><TypeArt type={box?.kind ?? "Booster Box"} /></span>
      )}
    </span>
  );
}

function SetCard({
  s,
  cards,
  box,
  country,
}: {
  s: SetLite;
  cards: CardLite[];
  /** The set's own booster box or deck, when a store sells one. */
  box: SealedLite | undefined;
  country: ReturnType<typeof getCountry>;
}) {
  const top = [...cards].sort(
    (a, b) => (b.marketUsd ?? 0) - (a.marketUsd ?? 0),
  )[0];
  const priced = cards.filter((c) => c.low[country] != null).length;
  return (
    <Link
      href={`/sets/${s.slug}`}
      className="set-card group"
    >
      <SetArt s={s} box={box} top={top} />
      <span className="set-words">
        <span className="set-code">
          {s.code} · {int(s.cardCount)} cards
        </span>
        <h3>{s.name}</h3>
        <span className="set-facts">
          {s.releasedOn
            ? `Released ${shortDate(s.releasedOn)}`
            : "Release date TBA"}
          {" · "}
          {int(priced)} with {withArticle(COUNTRIES[country].adjective)} listing
        </span>
        {top?.marketUsd ? (
          <span className="set-top">
            <span className="truncate">Top card: {top.name}</span>
            <b className="num">{money(top.marketUsd, "US")}</b>
          </span>
        ) : null}
      </span>
    </Link>
  );
}

export default async function SetsPage() {
  const country = getCountry();
  const c = COUNTRIES[country];
  const [cat, sealed, line] = await Promise.all([getCatalog(), getSealedCatalog(), setLine("newest", country).catch(() => null)]);
  const bySet = new Map<number, CardLite[]>();
  for (const card of cat.cards)
    (bySet.get(card.setId) ?? bySet.set(card.setId, []).get(card.setId)!).push(
      card,
    );
  // The product a set is known by: its booster box, else its deck, else its box of extra boosters; the plainest name of that kind.
  const LEAD = ["Booster Box", "Starter Deck", "Display"];
  const boxOf = new Map<number, SealedLite>();
  for (const x of sealed) {
    if (x.setId == null || !x.imageUrl || !LEAD.includes(x.kind)) continue;
    const now = boxOf.get(x.setId);
    const d = now ? LEAD.indexOf(x.kind) - LEAD.indexOf(now.kind) || x.name.length - now.name.length : -1;
    if (d < 0) boxOf.set(x.setId, x);
  }
  const today = new Date().toISOString().slice(0, 10);
  const released = cat.sets.filter(
    (s) => !s.releasedOn || s.releasedOn <= today,
  );
  const upcoming = upcomingSets(cat.sets);
  const groups = Object.entries(SET_KINDS)
    .sort((a, b) => a[1].order - b[1].order)
    .map(([kind, v]) => ({
      kind,
      label: v.plural,
      sets: released
        .filter((s) => s.kind === kind)
        .sort((a, b) => (b.releasedOn ?? "").localeCompare(a.releasedOn ?? "")),
    }))
    .filter((g) => g.sets.length);
  const boosters = released.filter((s) => s.kind === "booster").length;

  return (
    <div>
      <Breadcrumbs trail={[{ name: "Sets" }]} />
      <header>
        <div className="db-head">
          <div className="db-words">
            <h1>One Piece sets — card lists &amp; prices</h1>
            <HubIntro path="/sets" lead={line} />
          </div>
          <BoxFan srcs={(groups[0]?.sets ?? []).map((s) => boxOf.get(s.id)?.imageUrl)} />
        </div>
        <div className="mt-6">
          <InShort>
            The One Piece Card Game has {boosters} released booster sets plus
            extra boosters, premium boosters,{" "}
            {released.filter((s) => s.kind === "starter").length} starter and
            ultra decks and years of promos
            {upcoming.length ? `, with ${upcoming.length} more announced` : ""}.
            Every set below links to its complete card list with the lowest live
            price for each card.
          </InShort>
        </div>
      </header>

      {upcoming.length ? (
        <section className="mt-10">
          <SectionHeader
            title="Coming soon"
            sub="Announced sets, with pre-order prices where TCGplayer and stores list them."
          />
          <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((s) => (
              <Link
                key={s.id}
                href={`/sets/${s.slug}`}
                className="set-card group"
              >
                <SetArt s={s} box={boxOf.get(s.id)} top={undefined} />
                <span className="set-words">
                  <span className="set-code">{s.code}</span>
                  <b>{s.name}</b>
                  <span className="set-facts">Out {longDate(s.releasedOn)}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {groups.map((g) => (
        <section key={g.kind} className="mt-10">
          <SectionHeader title={g.label} />
          <div className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
            {g.sets.map((s) => (
              <SetCard
                key={s.id}
                s={s}
                cards={bySet.get(s.id) ?? []}
                box={boxOf.get(s.id)}
                country={country}
              />
            ))}
          </div>
        </section>
      ))}
      {/* Ads sit below the page's own content, never above it (2026-11-19, core-update quality pass). */}
      <InlineAds page="sets" className="mt-12" />
    </div>
  );
}
