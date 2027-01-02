import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { Breadcrumbs } from "@/components/ui";
import { AffiliateDisclosure } from "@/components/AffiliateDisclosure";
import { MetaDeckTable } from "@/components/decks/MetaDeckTable";
import { getLibraryDecks } from "@/lib/data";
import { metaDeckRows, type MetaDeckRow } from "@/lib/deck-library";
import { LIMITLESS_CREDIT_URL, META_PAGE_DAYS, META_PAGE_MIN } from "@/lib/meta-decks";
import { pageOg } from "@/lib/og/meta";
import { RegionLine } from "@/components/RegionLine";

// WHAT THE META COSTS THIS WEEK (owner, 2026-12-21; lib/meta-decks.ts): the weekly guide that writes itself. Every tournament deck
// the Monday import took in the last fortnight, cheapest first in the visitor's market, each with its whole-deck TCGplayer cart,
// and its Leader's own card photo as its picture (the guide-thumbnail rule, 2026-12-18; the top deck's Leader is the link preview).
// Noindex and out of the sitemap below META_PAGE_MIN decks: a near-empty week is not a page for Google.
export const revalidate = 21600; // six hours: Vercel cost ceiling (owner, 2026-11-02)

const load = cache(async (): Promise<MetaDeckRow[] | null> => {
  const decks = await getLibraryDecks().catch(() => null);
  return decks ? metaDeckRows(decks) : null;
});

const weekOf = (rows: MetaDeckRow[]) => {
  const at = rows.length ? Math.max(...rows.map((r) => Date.parse(r.createdAt))) : Date.now();
  return new Date(at).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
};

export async function generateMetadata(): Promise<Metadata> {
  const rows = await load();
  const title = "What the One Piece meta costs this week — tournament decklists priced";
  const description = `The top One Piece Card Game tournament decks of the last two weeks, each priced card by card at the cheapest store in your market, with a one-click TCGplayer cart.${rows?.length ? ` ${rows.length} decks, updated ${weekOf(rows)}.` : ""}`;
  const top = rows?.find((r) => r.img);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/decks/meta" },
    openGraph: pageOg("/decks/meta", { title, description, ...(top?.img ? { images: [{ url: top.img, alt: `${top.leaderName} card` }] } : {}) }),
    ...(rows !== null && rows.length < META_PAGE_MIN ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function MetaDecksPage() {
  const rows = (await load()) ?? [];
  return (
    <div>
      <Breadcrumbs trail={[{ href: "/decks", name: "Decks" }, { name: "This week's meta" }]} />
      <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">What the One Piece meta costs this week</h1>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
        The decks that finished top 4 at the biggest Standard events on Limitless Play in the last {META_PAGE_DAYS} days, priced card by card at the
        cheapest store in your market today. Each one opens as a full TCGplayer cart in one click, or card by card on its own page. Updated every
        Monday{rows.length ? `; last updated ${weekOf(rows)}` : ""}.
      </p>
      <RegionLine />
      <TitleAds />

      {rows.length === 0 ? (
        <section className="card-surface mt-6 p-8 text-center">
          <h2 className="text-lg font-bold text-white">No tournament decks this week yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">The Monday import has not found a big enough event with published lists. Players&apos; own decks are in the library.</p>
          <Link href="/decks" prefetch={false} className="btn-primary mt-5 inline-flex">
            Browse the deck library →
          </Link>
        </section>
      ) : (
        <section className="mt-6">
          <MetaDeckTable decks={rows} />
        </section>
      )}

      <p className="mt-6 text-xs text-slate-500">
        Decklists from{" "}
        <a href={LIMITLESS_CREDIT_URL} target="_blank" rel="nofollow noopener" className="underline">
          Limitless TCG
        </a>
        , as each player submitted them to the event. Prices are the cheapest in-stock store per card in your market, before postage; a card a market
        has no price for leaves that deck unpriced rather than counted short.
      </p>
      <AffiliateDisclosure partner="both" />
    </div>
  );
}
