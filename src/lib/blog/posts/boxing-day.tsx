import Link from "next/link";
import type { ReactNode } from "react";
import { Callout, SimpleTable } from "@/components/blog/BlogBits";
import { COUNTRIES, type Country } from "../../country";
import type { SealedLite } from "../../data";
import { fixedShortDate, money } from "../../format";
import type { Post } from "../types";
import { byMarketDesc } from "../util";

// Boxing Day / after-Christmas guide (owner, 2026-12-25: "We need some boxing day guides to capture SEO for our websites that should be
// indexed ASAP"). One address for both names of the sale: Australia, the UK and Canada shop Boxing Day, the US after Christmas. It
// answers "is it cheaper than Black Friday?": today's cheapest store price is live, the Black Friday one is a fixed fact.

/**
 * Each product's cheapest in-stock store price from 27 to 30 November 2026, in cents of that market's own currency, by TCGplayer id. From
 * TCG Prices' daily record of the same stores we read (its data/store-lows, One Piece). A market with nothing in stock that weekend, or
 * a price 40% or more away from now (one odd listing), is left out.
 */
export const BLACK_FRIDAY_LOWS: Record<number, Partial<Record<Country, number>>> = {
  712901: { US: 17799, UK: 11900, CA: 23999, EU: 13500 }, // OP-18 box
  704752: { US: 19999, UK: 24999, CA: 37499, AU: 39999, EU: 19999 }, // OP-17 box
  689336: { US: 15999, CA: 23999, AU: 34900, EU: 16999 }, // OP-16 box
  682057: { US: 18999, CA: 24995, AU: 45900, EU: 17999 }, // OP-15 box
  665598: { US: 18999, CA: 32999, AU: 45000, EU: 13500 }, // OP-14 box
  628346: { US: 23999, UK: 18995, CA: 34995, AU: 55000, EU: 19900 }, // OP-12 box
  711385: { US: 13999, UK: 19900, CA: 29679, AU: 39999, EU: 13885 }, // Heroines Vol. 2 box
  666891: { US: 24999, CA: 34999, AU: 50000, EU: 22492 }, // Heroines box
  712907: { US: 2499, CA: 3499, AU: 5000, EU: 1600 }, // Double Pack Vol. 13
  704885: { US: 2300, UK: 2995, CA: 3611, AU: 6000, EU: 1499 }, // ST-31 Luffy
  704890: { US: 1499, UK: 1199, CA: 2499, AU: 3500, EU: 1200 }, // ST-33 Kuzan
  704894: { US: 1300, UK: 1199, CA: 2275, AU: 3500, EU: 1000 }, // ST-35 Sabo
};

/** How many One Piece products cost less, the same or more on 25 December than over Black Friday weekend (same record, same rule). */
const COUNTS: { c: Country; less: number; same: number; more: number }[] = [
  { c: "US", less: 40, same: 27, more: 38 },
  { c: "UK", less: 11, same: 32, more: 7 },
  { c: "CA", less: 55, same: 44, more: 18 },
  { c: "AU", less: 25, same: 64, more: 14 },
];

const MAX_GAP = 0.4;

/** Now against Black Friday in one market; null when either price is missing or the gap is too wide to be the same listing. */
export function againstBlackFriday(s: Pick<SealedLite, "id" | "low">, country: Country): { then: number; now: number; pct: number } | null {
  const then = BLACK_FRIDAY_LOWS[s.id]?.[country];
  const now = s.low[country];
  if (!then || !now || Math.abs(now / then - 1) >= MAX_GAP) return null;
  return { then, now, pct: Math.round((now / then - 1) * 100) };
}

const change = (pct: number): ReactNode => (pct === 0 ? "About the same" : pct < 0 ? <strong>{-pct}% less</strong> : `${pct}% more`);

export const boxingDaySales: Post = {
  slug: "one-piece-boxing-day-sales-2026",
  title: () => "One Piece Card Game Boxing Day Deals 2026: Cheaper Than Black Friday?",
  description:
    "Booster boxes and starter decks at today's cheapest store against their Black Friday price, in your country, and which ones to buy or leave after Christmas.",
  tags: ["boxing day", "after christmas", "sealed", "booster box", "prices"],
  date: "2026-12-25",
  category: "guide",
  minutes: 4,
  related: [
    { href: "/boxing-day", label: "Today's Boxing Day deals" },
    { href: "/guides/op18-vs-op17-vs-op16-booster-box", label: "OP-18 vs OP-17 vs OP-16" },
    { href: "/sealed", label: "Sealed products" },
  ],
  faq: [
    {
      q: "Is One Piece cheaper on Boxing Day than on Black Friday?",
      a: "Often the same, sometimes less. On 25 December 2026, 25 of the 103 One Piece products we could compare at Australian stores cost less than over Black Friday weekend, 64 cost the same and 14 cost more. In Canada 55 of 117 cost less, and in the UK 11 of 50.",
    },
    {
      q: "Are there after-Christmas One Piece sales in the US?",
      a: "We found no US card shop with one big sale. Prices moved both ways: of 105 products at US stores, 40 cost less on 25 December than over Black Friday weekend, 27 cost the same and 38 cost more. So check the box you want, not the sale.",
    },
    {
      q: "Should I wait for the January sales?",
      a: "Nobody can tell you what a box will cost next month. If the price is at or under its Black Friday price and you want it, that is a fair reason to buy. If not, set a price alert on the product's page and we email you when a store goes under your price.",
    },
  ],
  build: ({ cat, sealed, country }) => {
    const c = COUNTRIES[country];
    const rows = Object.keys(BLACK_FRIDAY_LOWS)
      .map((id) => sealed.find((s) => s.id === Number(id)))
      .filter((s): s is SealedLite => !!s)
      .flatMap((s) => {
        const x = againstBlackFriday(s, country);
        return x ? [{ s, ...x }] : [];
      })
      .sort((a, b) => a.pct - b.pct);
    const best = rows.find((r) => r.pct < 0);
    const worst = [...rows].reverse().find((r) => r.pct > 0);
    const name = (s: SealedLite) => <Link href={`/sealed/${s.slug}`}>{s.name}</Link>;
    const newest = cat.sets.find((x) => /^OP-?18$/i.test(x.code ?? ""));
    const heroCards = cat.cards.filter((x) => !newest || x.setId === newest.id).sort(byMarketDesc).slice(0, 3);
    const day = fixedShortDate(cat.pricesAt);
    return {
      heroCards,
      summary: [
        <>
          <strong>Yes for some boxes, no for others.</strong> On 25 December, 40 of 105 One Piece products at US stores cost less than over Black Friday weekend and 38 cost more. Canada (55 of 117 cost
          less) and Australia (25 less, 64 the same, 14 more) look better.
        </>,
        best ? (
          <>
            <strong>Best against Black Friday in {c.place} on {day}:</strong> {name(best.s)} at {money(best.now, country)}, against {money(best.then, country)}.
          </>
        ) : null,
        worst ? (
          <>
            <strong>Leave for now:</strong> {name(worst.s)} at {money(worst.now, country)}. It was {money(worst.then, country)} over Black Friday weekend.
          </>
        ) : null,
      ].filter(Boolean),
      lede: (
        <p>
          Boxing Day in Australia, the UK and Canada, after Christmas in the US: either way, a sale banner does not tell you whether the box is cheap. So we put today&apos;s cheapest in-stock store
          price beside the cheapest one from 27 to 30 November 2026, Black Friday weekend. The deals of the day are on the <Link href="/boxing-day">Boxing Day deals page</Link>.
        </p>
      ),
      sections: [
        {
          id: "prices",
          title: "Boxes and decks: today against Black Friday",
          body: rows.length ? (
            <>
              <p>
                The cheapest store in {c.place} on {day}, in its own currency and before postage. Each name opens that product&apos;s page with every store&apos;s price.
              </p>
              <SimpleTable
                head={["Product", "Cheapest now", "Black Friday", "Now"]}
                rows={rows.map((r) => [name(r.s), money(r.now, country), money(r.then, country), change(r.pct)])}
                align={["l", "r", "r", "r"]}
              />
            </>
          ) : (
            <p>
              None of these products can be compared in {c.place} today. <Link href="/sealed">Every sealed product</Link> has today&apos;s store prices.
            </p>
          ),
        },
        {
          id: "countries",
          title: "Is it better in your country?",
          body: (
            <>
              <p>Every sealed One Piece product a store had in stock both over Black Friday weekend and on 25 December 2026.</p>
              <SimpleTable
                head={["Country", "Compared", "Costs less", "Same", "Costs more"]}
                rows={COUNTS.map((x) => [COUNTRIES[x.c].label, String(x.less + x.same + x.more), String(x.less), String(x.same), String(x.more)])}
                align={["l", "r", "r", "r", "r"]}
              />
            </>
          ),
        },
        {
          id: "which",
          title: "What to buy, and what to leave",
          body: (
            <>
              <p>
                <strong>You want a box to open:</strong> start with OP-18, the newest set. Our <Link href="/guides/op18-vs-op17-vs-op16-booster-box">three-box comparison</Link> has the price per pack.
              </p>
              <p>
                <strong>You want to start playing:</strong> a starter deck. The newest ones cost far less than a box and are ready to play. See <Link href="/guides/one-piece-starter-deck-prices">which starter deck to buy</Link>.
              </p>
              <p>
                <strong>The box costs more than it did on Black Friday:</strong> leave it, or set a price alert on its page. We email you when a store goes under the price you name.
              </p>
            </>
          ),
        },
        {
          id: "check",
          title: "Before you pay",
          body: (
            <>
              <p>
                Add delivery to both prices before you compare. Check that the listing says English, because Japanese boxes carry the same set code. And check that it ships now and is not a pre-order.
              </p>
              <Callout title="What is counted">
                Store prices only: eBay, TCGplayer and Amazon are left out of every figure here. So is any product whose price is 40% or more away from Black Friday, which is usually one odd listing.
              </Callout>
            </>
          ),
        },
      ],
    };
  },
};
