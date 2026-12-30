import Link from "next/link";
import { SimpleTable } from "@/components/blog/BlogBits";
import { storyBars, storyFigures, storyTimeline } from "../../story";
import type { CardLite } from "../../data";
import type { Post } from "../types";
import { byMarketDesc } from "../util";

// New-year guide, 29 Dec 2026 (owner's ask). One question: pre-order a 2027 One Piece box, or wait? Answered with what each 2026 box did.
// Prices: TCGplayer market in our own history files (history/days on the data branch), 3 Oct to 29 Dec 2026, written as dated figures and never
// live, so the comparison stays true. Dates, pack prices and pack sizes: Bandai's English product pages (EB06, OP19, PEB01). US$119.76 is 24 packs
// at Bandai's US$4.99, our own sum: Bandai publishes no box price. No forecast.
const Story = ({ html }: { html: string }) => <div className="not-prose" dangerouslySetInnerHTML={{ __html: html }} />;
const Box = ({ slug, children }: { slug: string; children: string }) => <Link href={`/sealed/${slug}`}>{children}</Link>;

/** The seven booster and extra booster boxes released in 2026: 3 October, then 29 December, in US cents. */
export const BOXES_2026 = [
  { code: "EB05", name: "Heroines Edition Vol. 2", slug: "extra-booster-one-piece-heroines-edition-vol-2-booster-box", out: "30 Oct", then: 38419, now: 18900 },
  { code: "OP18", name: "The Dominance of God", slug: "the-dominance-of-god-booster-box", out: "20 Nov", then: 37269, now: 16453 },
  { code: "EB03", name: "Heroines Edition", slug: "extra-booster-one-piece-heroines-edition-box", out: "20 Feb", then: 32297, now: 26155 },
  { code: "OP17", name: "The World's Strongest Warriors", slug: "the-worlds-strongest-warriors-booster-box", out: "28 Aug", then: 31207, now: 21647 },
  { code: "OP14", name: "The Azure Sea's Seven", slug: "the-azure-seas-seven-booster-box", out: "16 Jan", then: 26844, now: 22601 },
  { code: "OP15", name: "Adventure on Kami's Island", slug: "adventure-on-kamis-island-booster-box", out: "3 Apr", then: 25504, now: 24721 },
  { code: "OP16", name: "The Time of Battle", slug: "the-time-of-battle-booster-box", out: "12 Jun", then: 22399, now: 17776 },
];
const usd = (c: number) => `$${Math.round(c / 100)}`;
const fall = (b: { then: number; now: number }) => `${Math.round((1 - b.now / b.then) * 100)}%`;

export const preOrder2027: Post = {
  slug: "one-piece-pre-order-or-wait-2027",
  title: () => "Should You Pre-Order One Piece Boxes in 2027?",
  description:
    "OP18 cost US$373 seven weeks before release and US$165 five weeks after it. What all seven 2026 One Piece boxes did, and the 2027 dates and prices to plan by.",
  tags: ["sealed", "pre-order", "booster box", "2027"],
  date: "2026-12-29",
  minutes: 7,
  related: [
    { href: "/release-dates", label: "Release dates" },
    { href: "/sealed", label: "Sealed products" },
    { href: "/preorders", label: "Pre-orders" },
  ],
  faq: [
    {
      q: "Should I pre-order a One Piece booster box?",
      a: "Only at or near list price. In 2026 the OP18 box went from US$348 three weeks before release to US$192 on release day and US$165 on 29 December, and EB05 from US$354 two weeks before release to US$189. A shop that sells at about US$120 is worth a pre-order; paying a market price of US$200 or more to be early was not in either case.",
    },
    {
      q: "What One Piece sets come out in 2027?",
      a: "Three booster sets are dated: EB06 East Blue on 29 January, OP19 Come In, World on 5 March and PEB01 The Drawing of Your Dreams on 23 April 2027. Bandai has not dated OP20.",
    },
    {
      q: "What is the cheapest One Piece booster box from 2026?",
      a: "OP18 The Dominance of God, at US$165 on TCGplayer's market on 29 December 2026, followed by OP16 The Time of Battle at US$178.",
    },
    {
      q: "What should a One Piece booster box cost?",
      a: "Bandai lists EB06 and OP19 packs at US$4.99. A main-set box holds 24 packs, so list price works out at US$119.76. Bandai doesn't publish a price for the box itself.",
    },
  ],
  build: ({ cat }) => {
    const top = (code: string) => {
      const set = cat.sets.find((s) => s.code === code);
      return set ? cat.cards.filter((c) => c.setId === set.id && c.hasImage).sort(byMarketDesc)[0] : undefined;
    };
    return {
      heroCards: [top("OP18"), top("EB05"), top("OP17")].filter((c): c is CardLite => !!c),
      summary: [
        <>
          <strong>Pre-order only near list price, about US$120 a box.</strong> The two sets we tracked through release this year, EB05 and OP18, each lost about half their
          pre-order market price by the end of December.
        </>,
        <>All seven boxes released in 2026 cost less on 29 December than on 3 October. The falls run from 3% to 56%.</>,
        <>The cheapest 2026 box is OP18 at US$165. The one that moved least is OP15.</>,
        <>Three 2027 booster sets are dated: EB06 on 29 January, OP19 on 5 March and PEB01 on 23 April.</>,
      ],
      lede: (
        <>
          <p>
            Three One Piece boxes are already on the way for early 2027, and shops want your money now. We record TCGplayer&apos;s market price for every sealed box each day, so
            we can check what happened to people who paid early in 2026. All figures below are those market prices in US dollars, on the dates shown.
          </p>
          <Story
            html={storyFigures([
              { show: "$373", label: "OP18 box on 3 October, seven weeks before release" },
              { show: "$192", label: "OP18 box on release day, 20 November" },
              { show: "$165", label: "OP18 box on 29 December" },
            ])}
          />
        </>
      ),
      sections: [
        {
          id: "every-2026-box",
          title: "What every 2026 box did this autumn",
          body: (
            <>
              <Story
                html={storyBars(
                  "Booster box market price, 29 December 2026. The pale end of each bar is what it cost on 3 October.",
                  BOXES_2026.map((b) => ({ label: `${b.code} ${b.name}`, value: b.now, show: usd(b.now), before: b.then, beforeShow: `${usd(b.then)} on 3 October, down ${fall(b)}` })),
                )}
              />
              <p>
                The two biggest falls belong to the two sets that hadn&apos;t come out yet on 3 October. The boxes that had been on shelves since spring or earlier moved much less. OP15,
                out since April, lost US$8.
              </p>
              <p>
                It wasn&apos;t only new boxes. Older ones slipped too: the OP13 box went from US$443 to US$393 and OP09 from US$648 to US$573. Every live price is on{" "}
                <Link href="/blog/one-piece-booster-box-prices">One Piece booster box prices</Link>.
              </p>
              <SimpleTable
                head={["Box", "Released", "3 October", "29 December", "Change"]}
                align={["l", "l", "r", "r", "r"]}
                phone={4}
                rows={BOXES_2026.map((b) => [
                  <Box key="b" slug={b.slug}>{`${b.code} ${b.name}`}</Box>,
                  b.out,
                  usd(b.then),
                  usd(b.now),
                  `−${fall(b)}`,
                ])}
              />
            </>
          ),
        },
        {
          id: "through-release",
          title: "When did the price actually drop?",
          body: (
            <>
              <p>We watched EB05 and OP18 from pre-order to shelf, and most of the fall came before or around release rather than long after it.</p>
              <SimpleTable
                head={["Moment", "EB05", "OP18"]}
                align={["l", "r", "r"]}
                rows={[
                  ["Three weeks before release", "$359", "$348"],
                  ["One week before", "$340", "$229"],
                  ["Release day", "$258", "$192"],
                  ["Three weeks after", "$220", "$190"],
                  ["29 December", "$189", "$165"],
                ]}
              />
              <p>
                OP18 did most of its falling two weeks before it came out, between 31 October and 6 November. Early prices rest on a handful of sales, so a few more sellers can move them a
                long way. EB05 kept drifting for a month after release.
              </p>
              <p>
                Two sets can&apos;t prove a rule, and a set with a famous card can go the other way. What they do show is that the market price of a box nobody has opened is a poor
                guide to what it will cost once it ships.
              </p>
            </>
          ),
        },
        {
          id: "2027-dates",
          title: "Which One Piece booster sets come out in 2027?",
          body: (
            <>
              <Story
                html={storyTimeline([
                  {
                    when: "29 January 2027",
                    title: `<a href="/sealed/extra-booster-east-blue-box">EB06 East Blue</a>`,
                    text: "An extra booster at US$4.99 a pack. The box is US$254 on TCGplayer's market a month out.",
                    photo: { src: 733408, alt: "EB06 East Blue booster box", href: "/sealed/extra-booster-east-blue-box" },
                  },
                  {
                    when: "5 March 2027",
                    title: `<a href="/sealed/come-in-world-booster-box">OP19 Come In, World</a>`,
                    text: "The next main set, US$4.99 a pack, with release events from 26 February. The box is US$217 on the market.",
                    photo: { src: 736730, alt: "OP19 Come In, World booster box", href: "/sealed/come-in-world-booster-box" },
                  },
                  { when: "23 April 2027", title: `<a href="/preorders/peb01">PEB01 The Drawing of Your Dreams</a>`, text: "A new kind of set: 16-card packs at US$7.99.", soon: true },
                ])}
              />
              <p>
                Dates and pack prices are Bandai&apos;s own, from its pages for{" "}
                <a href="https://en.onepiece-cardgame.com/products/eb06.html" rel="nofollow">EB06</a>, <a href="https://en.onepiece-cardgame.com/products/op19.html" rel="nofollow">OP19</a> and{" "}
                <a href="https://en.onepiece-cardgame.com/products/peb01.html" rel="nofollow">PEB01</a>. OP20 has no date yet. Any change shows up on our{" "}
                <Link href="/release-dates">release dates</Link> page.
              </p>
            </>
          ),
        },
        {
          id: "fair-price",
          title: "What is a fair pre-order price?",
          body: (
            <>
              <p>
                Start from the pack. Twenty-four packs at Bandai&apos;s US$4.99 come to <strong>US$119.76</strong>. At that price a pre-order is a good deal, because no 2026 box is
                anywhere near that low on the market now. OP18, the cheapest, is US$165.
              </p>
              <ul>
                <li>
                  <strong>US$120 to US$150:</strong> take it, if the shop is one you trust and it will actually ship. Shops sometimes cancel or cut pre-orders when their own supply is
                  short.
                </li>
                <li>
                  <strong>US$150 to US$190:</strong> that is where EB05 and OP18 ended up after release. You gain nothing by paying it early.
                </li>
                <li>
                  <strong>Over US$200:</strong> wait. EB06 at US$254 and OP19 at US$217 are in the range where EB05 and OP18 buyers lost out.
                </li>
              </ul>
              <p>
                Prices per shop, for the set most people ask about, are in <Link href="/guides/op19-booster-box-price">OP19 booster box price</Link>.
              </p>
            </>
          ),
        },
        {
          id: "what-we-would-do",
          title: "What we'd do",
          body: (
            <>
              <ul>
                <li>
                  <strong>You want packs to open now:</strong> <Box slug="the-dominance-of-god-booster-box">OP18</Box> or <Box slug="the-time-of-battle-booster-box">OP16</Box>. They are
                  the two cheapest boxes of the year.
                </li>
                <li>
                  <strong>You want EB06 on day one:</strong> ask a local shop about list price first. If the answer is US$200 or more, set a price alert on the box page and wait for
                  February.
                </li>
                <li>
                  <strong>You want one card, not a box:</strong> buy the card. The <Link href="/tools/box-ev">box value calculator</Link> estimates what the cards inside are worth beside
                  the price of the box.
                </li>
                <li>
                  <strong>You are tempted by PEB01:</strong> hold on until it has a real market. A new pack size has no earlier set to compare with.
                </li>
              </ul>
            </>
          ),
        },
      ],
    };
  },
};
