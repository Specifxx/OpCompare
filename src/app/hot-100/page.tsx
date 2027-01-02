import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "next/link";
import CardQuickLink from "@/components/CardQuickLink";
import { EmailOnly } from "@/components/EmailOnly";
import { RisePrice } from "@/components/MoversBuy";
import { NewsletterSignup } from "@/components/NewsletterSignup";
import { ShareButton } from "@/components/ShareButton";
import { Breadcrumbs, Delta } from "@/components/ui";
import { getCatalog, getIndexSeries, type CardLite } from "@/lib/data";
import { fixedShortDate } from "@/lib/format";
import { hotCards, hotName } from "@/lib/hot100";
import { cardImage } from "@/lib/images";
import { pageOgOwnImage } from "@/lib/og/meta";
import { RegionLine } from "@/components/RegionLine";

// /hot-100: the weekly Hot 100 (lib/hot100.ts; owner, 2026-11-18), the one URL a week's post links. Reads only the cached
// catalogue every /movers visit already reads; nothing per card. A visitor comes for the list, so on a phone the first card is on
// the first screen, with its photo and its whole name (2026-12-22); how it is worked out stands under it.
export const metadata: Metadata = {
  title: "One Piece Hot 100: this week's biggest card price risers",
  description: "The One Piece Card Game cards whose TCGplayer market price rose most in the last seven days, ranked, worth US$3 or more. From OP Compare's daily price history.",
  alternates: { canonical: "/hot-100" },
  openGraph: pageOgOwnImage("/hot-100"),
};

/** The weekly email stands after this many rows. */
const BEFORE_EMAIL = 10;
/** Photos on or just under a phone's first screen; the rest load as they are scrolled to. */
const FIRST_SCREEN = 5;

function Rows({ cards, from, setCode }: { cards: CardLite[]; from: number; setCode: (c: CardLite) => string | undefined }) {
  return (
    <ol start={from + 1} className="card-surface mt-4 divide-y divide-ink-800">
      {cards.map((c, i) => {
        const code = setCode(c);
        return (
          <li key={c.id}>
            <CardQuickLink slug={c.slug} className="flex items-center gap-3 px-3 py-2.5 hover:bg-ink-800/50 sm:px-4">
              <span className="num w-7 shrink-0 text-right text-base font-extrabold text-white">{from + i + 1}</span>
              {c.hasImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={cardImage.thumb(c.id)} alt={c.name} loading={from + i < FIRST_SCREEN ? "eager" : "lazy"} width={40} height={56} className="h-14 w-10 shrink-0 rounded-sm bg-ink-800 object-cover" />
              ) : (
                <span className="h-14 w-10 shrink-0 rounded-sm bg-ink-800" aria-hidden />
              )}
              <span className="min-w-0 flex-1">
                <span data-card-name className="block text-[15px] font-semibold leading-snug text-slate-100">
                  {c.name}
                  {c.variant ? <span className="font-normal text-slate-400"> ({c.variant})</span> : null}
                </span>
                {/* A card's number starts with its set's code; a promo or a DON!! card needs the set named. */}
                <span className="block text-xs text-slate-500">{c.number && code && !c.number.startsWith(code) ? `${code} · ${c.number}` : (c.number ?? code)}</span>
              </span>
              <RisePrice low={c.low} marketUsd={c.marketUsd}>
                <Delta v={c.change7d} className="text-xs" />
              </RisePrice>
            </CardQuickLink>
          </li>
        );
      })}
    </ol>
  );
}

export default async function Hot100Page() {
  const [cat, series] = await Promise.all([getCatalog(), getIndexSeries().catch(() => [])]);
  const day = series.at(-1)?.day;
  const rows = hotCards(cat.cards);
  const n = rows.length;
  const name = `One Piece ${n ? hotName(n) : "Hot 100"}`;
  const setCode = (c: CardLite) => cat.setById.get(c.setId)?.code;
  return (
    <div className="max-w-3xl">
      <Breadcrumbs trail={[{ name: n ? hotName(n) : "Hot 100" }]} />
      <h1 className="text-2xl font-extrabold text-white sm:text-3xl">{name}</h1>
      <p className="mt-1 text-sm text-slate-300">The cards whose price rose most in {day ? `the week to ${fixedShortDate(day)}` : "the last seven days"}, worth US$3 or more.</p>
      <RegionLine />
      <TitleAds />
      {n ? (
        <>
          <Rows cards={rows.slice(0, BEFORE_EMAIL)} from={0} setCode={setCode} />
          <div className="mt-4 empty:hidden">
            <EmailOnly>
              <NewsletterSignup siteName="OP Compare" source="hot-100" variant="card" heading="Get the week's biggest movers in your inbox" cta="Email me the movers" done="Done. You'll get the movers digest each week." />
            </EmailOnly>
          </div>
          {n > BEFORE_EMAIL ? <Rows cards={rows.slice(BEFORE_EMAIL)} from={BEFORE_EMAIL} setCode={setCode} /> : null}
        </>
      ) : (
        <p className="card-surface mt-4 p-4 text-sm text-slate-300">No card worth US$3 or more rose this week.</p>
      )}
      <ShareButton className="mt-6" name={name} medium="movers" path="/hot-100" />
      <p className="mt-4 text-sm text-slate-400">
        How it works: each card&apos;s TCGplayer market price today against the same price seven days ago, from the price history we record every
        day. The Buy button shows the cheapest copy in stock in your market now. A week with fewer real risers is a shorter chart, never
        padded.{" "}
        <Link className="text-brand-400 hover:underline" href="/movers">
          Every riser and faller →
        </Link>
      </p>
    </div>
  );
}
