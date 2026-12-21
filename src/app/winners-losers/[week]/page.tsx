import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MoverList } from "@/components/MoverList";
import { EmailOnly } from "@/components/EmailOnly";
import { NewsletterSignup } from "@/components/NewsletterSignup";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { breadcrumbLd } from "@/lib/jsonld";
import { getCatalog, getWinnersWeek, getWinnersWeeks } from "@/lib/data";
import { usd } from "@/lib/format";
import { cardImage } from "@/lib/images";
import { pageOg } from "@/lib/og/meta";
import { editionIndexable, editionName, editionPath, isEditionIso, MIN_PCT } from "@/lib/winners";

// /winners-losers/<yyyy-mm-dd>: one week's named post (owner, 2026-12-19: the MTGStocks habit loop; lib/winners.ts). The date is
// the week's Thursday. Not a Thursday, or newer than the history: 404. A Thursday the history no longer holds: an honest empty
// state, noindex, never a 404 (URL freeze). Under EDITION_MIN_MOVES moves: noindex (core update rules). Reads only lib/data.ts
// loaders: the two pinned day files (a month in the fetch cache) and the catalogue. No cookie, header or session.

const SHORT = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

async function check(week: string) {
  if (!isEditionIso(week)) notFound();
  const all = await getWinnersWeeks();
  if (all.length && week > all[0]) notFound();
  return all;
}

export async function generateMetadata({ params }: { params: { week: string } }): Promise<Metadata> {
  await check(params.week);
  const e = await getWinnersWeek(params.week);
  const name = editionName(params.week);
  const title = `One Piece card winners & losers, ${name.toLowerCase()}`;
  const lead = e.winners[0] ?? e.losers[0];
  const description = e.held
    ? `The One Piece Card Game singles whose TCGplayer market price rose and fell most in the ${name.toLowerCase()}: ${e.winners.length} winners, ${e.losers.length} losers.`
    : "This week is older than the price history OP Compare keeps.";
  return {
    title,
    description,
    alternates: { canonical: editionPath(params.week) },
    // A real card photo as the link preview (the guide-thumbnail rule, owner 2026-12-18): the week's biggest mover.
    openGraph: pageOg(editionPath(params.week), lead?.card.hasImage ? { images: [{ url: cardImage.large(lead.card.id), alt: lead.card.name }] } : {}),
    ...(e.held && editionIndexable(e) ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function WinnersWeek({ params }: { params: { week: string } }) {
  const all = await check(params.week);
  const [e, cat] = await Promise.all([getWinnersWeek(params.week), getCatalog()]);
  const name = editionName(params.week);
  const at = all.indexOf(params.week);
  const newer = at > 0 ? all[at - 1] : null;
  const older = at >= 0 && at + 1 < all.length ? all[at + 1] : null;
  const rows = (list: typeof e.winners) => list.map(({ card, move }) => ({ card, price: move.after, right: <span className={`num text-xs font-semibold ${move.pct > 0 ? "text-up" : "text-down"}`}>{move.pct > 0 ? "+" : ""}{move.pct}% · from {usd(move.before)}</span> }));
  const span = `${SHORT(e.from)} to ${SHORT(e.iso)}`;
  return (
    <div>
      <JsonLd data={breadcrumbLd([{ name: "Winners & losers", path: "/winners-losers" }, { name, path: editionPath(params.week) }])} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Article", headline: `One Piece card winners & losers: ${name}`, datePublished: `${params.week}T22:00:00Z`, dateModified: `${params.week}T22:00:00Z`, author: { "@type": "Organization", name: "OP Compare" }, publisher: { "@type": "Organization", name: "OP Compare" } }} />
      <Breadcrumbs trail={[{ name: "Winners & losers", href: "/winners-losers" }, { name }]} />
      <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">One Piece card winners &amp; losers: {name.toLowerCase()}</h1>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-400">
        {e.held ? (
          <>
            Of {e.compared.toLocaleString("en")} One Piece singles with a TCGplayer market price on both {SHORT(e.from)} and {SHORT(e.iso)}, these moved most,{" "}
            {MIN_PCT}% or more either way (US$3 and up). It says what prices did, not why or where they go next.
          </>
        ) : (
          <>This week is older than the price history OP Compare keeps, so its moves can no longer be shown.</>
        )}
      </p>
      {e.held && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <MoverList title="Winners" tone="text-up" sub={`Biggest rises, ${span}`} rows={rows(e.winners)} setById={cat.setById} empty={`No card rose by ${MIN_PCT}% or more this week.`} buy />
          <MoverList title="Losers" tone="text-down" sub={`Biggest falls, ${span}`} rows={rows(e.losers)} setById={cat.setById} empty={`No card fell by ${MIN_PCT}% or more this week.`} buy />
        </div>
      )}
      <nav className="mt-8 flex flex-wrap gap-3" aria-label="Other weeks">
        {older && <Link href={editionPath(older)} prefetch={false} className="btn-ghost">← {editionName(older)}</Link>}
        {newer && <Link href={editionPath(newer)} prefetch={false} className="btn-ghost">{editionName(newer)} →</Link>}
        <Link href="/winners-losers" prefetch={false} className="btn-ghost">Every week</Link>
        <Link href="/movers" prefetch={false} className="btn-ghost">Price movers</Link>
      </nav>
      <div className="mt-8 max-w-2xl">
        <EmailOnly>
          <NewsletterSignup siteName="OP Compare" source="winners-losers" variant="card" heading="Get each week's winners & losers by email" cta="Email me the movers" done="Done. You'll get the movers digest each week." />
        </EmailOnly>
      </div>
    </div>
  );
}
