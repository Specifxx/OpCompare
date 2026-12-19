import type { Metadata } from "next";
import Link from "next/link";
import { MoverList } from "@/components/MoverList";
import { EmailOnly } from "@/components/EmailOnly";
import { NewsletterSignup } from "@/components/NewsletterSignup";
import { Breadcrumbs } from "@/components/ui";
import { getCatalog, getWinnersWeek, getWinnersWeeks } from "@/lib/data";
import { usd } from "@/lib/format";
import { cardImage } from "@/lib/images";
import { pageOg } from "@/lib/og/meta";
import { editionIndexable, editionName, editionPath } from "@/lib/winners";

// /winners-losers: every week's named post, newest first, with the latest week's top three each way (lib/winners.ts).

export async function generateMetadata(): Promise<Metadata> {
  const latest = (await getWinnersWeeks())[0];
  const e = latest ? await getWinnersWeek(latest) : null;
  const lead = e?.winners[0] ?? e?.losers[0];
  return {
    title: "One Piece card winners & losers, every week",
    description: "Each week's One Piece Card Game singles whose TCGplayer market price rose and fell most. A new week every Friday.",
    alternates: { canonical: "/winners-losers" },
    openGraph: pageOg("/winners-losers", lead?.card.hasImage ? { images: [{ url: cardImage.large(lead.card.id), alt: lead.card.name }] } : {}),
    ...(e && editionIndexable(e) ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function WinnersIndex() {
  const all = await getWinnersWeeks();
  const [e, cat] = await Promise.all([all[0] ? getWinnersWeek(all[0]) : Promise.resolve(null), getCatalog()]);
  const rows = (list: NonNullable<typeof e>["winners"]) => list.slice(0, 3).map(({ card, move }) => ({ card, price: move.after, right: <span className={`num text-xs font-semibold ${move.pct > 0 ? "text-up" : "text-down"}`}>{move.pct > 0 ? "+" : ""}{move.pct}% · from {usd(move.before)}</span> }));
  return (
    <div>
      <Breadcrumbs trail={[{ name: "Winners & losers" }]} />
      <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">One Piece card winners &amp; losers</h1>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-400">
        Every Friday, the One Piece singles whose TCGplayer market price rose and fell most in the week to Thursday. Nothing estimated, no predictions. The
        rolling seven days are on <Link href="/movers" className="text-brand-400 hover:underline">price movers</Link>.
      </p>
      {e?.held ? (
        <section className="mt-6">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold text-white">{editionName(e.iso)}</h2>
            <Link href={editionPath(e.iso)} prefetch={false} className="text-sm font-semibold text-brand-400 hover:underline">Read the week →</Link>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <MoverList title="Winners" tone="text-up" sub="Top three" rows={rows(e.winners)} setById={cat.setById} empty="No card rose by 10% or more." buy />
            <MoverList title="Losers" tone="text-down" sub="Top three" rows={rows(e.losers)} setById={cat.setById} empty="No card fell by 10% or more." buy />
          </div>
        </section>
      ) : (
        <p className="mt-6 text-sm text-slate-400">The first week fills in once there are eight days of price history.</p>
      )}
      {all.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-bold text-white">Every week</h2>
          <ul className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
            {all.map((d) => (
              <li key={d}>
                <Link href={editionPath(d)} prefetch={false} className="font-semibold text-brand-400 hover:underline">{editionName(d)}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="mt-8 max-w-2xl">
        <EmailOnly>
          <NewsletterSignup siteName="OP Compare" source="winners-losers" variant="card" heading="Get each week's winners & losers by email" cta="Email me the movers" done="Done. You'll get the movers digest each week." />
        </EmailOnly>
      </div>
    </div>
  );
}
