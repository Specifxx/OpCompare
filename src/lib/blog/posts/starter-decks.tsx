import Link from "next/link";
import { Callout, SimpleTable } from "@/components/blog/BlogBits";
import { COUNTRIES } from "../../country";
import { fixedShortDate, money } from "../../format";
import { headline } from "../../price";
import { LIST_PRICE_SOURCE, listPriceCents } from "../list-prices";
import type { Post } from "../types";
import { monthYear } from "../util";

// One query: "one piece starter deck price". Every figure is read from the
// snapshot at render. Super Pre-Release decks are collector items, listed apart.
const isCollector = (name: string) => /super pre-release/i.test(name);

export const starterDecks: Post = {
  slug: "one-piece-starter-deck-prices",
  title: ({ cat }) => `One Piece Starter Deck Prices & MSRP Compared (${monthYear(cat.pricesAt)})`,
  description:
    "One Piece starter decks have an MSRP of US$11.99 to US$39.99. Every deck's list price, TCGplayer market price and cheapest in-stock copy, cheapest first.",
  tags: ["sealed", "starter deck", "prices", "buying"],
  date: "2026-10-23",
  category: "guide",
  minutes: 4,
  related: [
    { href: "/sealed", label: "Every sealed product" },
    { href: "/blog/cheapest-one-piece-leaders", label: "Cheapest Leaders" },
    { href: "/deck", label: "Deck Builder & Pricer" },
  ],
  faq: [
    {
      q: "What is the MSRP of a One Piece starter deck?",
      a: "It depends on the deck. On Bandai's English product pages ST-31 to ST-36 are US$11.99 each, ST-29 and ST-38 are US$16.99, the ST-30 EX deck is US$19.99, the Set Sail Deck Set is US$24.99 and the Learn Together Deck Set is US$39.99, before tax.",
    },
    {
      q: "What is the cheapest One Piece starter deck?",
      a: "The table on this page sorts every English starter deck by TCGplayer's market price, cheapest first, from today's data; the first row is the cheapest.",
    },
  ],
  build: ({ cat, sealed, country }) => {
    const c = COUNTRIES[country];
    const decks = sealed.filter((s) => s.kind === "Starter Deck" && s.marketUsd != null);
    const play = decks.filter((s) => !isCollector(s.name)).sort((a, b) => a.marketUsd! - b.marketUsd!);
    const collector = decks.filter((s) => isCollector(s.name)).sort((a, b) => b.marketUsd! - a.marketUsd!);
    const row = (s: (typeof decks)[number]) => {
      const h = headline(s, country);
      return [
        <Link key="n" href={`/sealed/${s.slug}`}>{s.name}</Link>,
        listPriceCents(s.id) ? money(listPriceCents(s.id), "US") : "—",
        money(s.marketUsd, "US"),
        h.kind === "listing" ? `${money(h.cents, country)} (${h.stores})` : "—",
      ];
    };
    const cheapest = play[0];
    const dearest = play[play.length - 1];
    const listed = play.filter((s) => listPriceCents(s.id) != null);
    const fair = listed.filter((s) => s.marketUsd! <= listPriceCents(s.id)!).length;
    const inStock = play.filter((s) => s.low[country] != null).length;
    return {
      heroCards: [],
      summary: [
        cheapest ? (
          <>
            On {fixedShortDate(cat.pricesAt)} the cheapest One Piece starter deck is <Link href={`/sealed/${cheapest.slug}`}>{cheapest.name}</Link> at{" "}
            {money(cheapest.marketUsd, "US")} and the dearest is <Link href={`/sealed/${dearest.slug}`}>{dearest.name}</Link> at {money(dearest.marketUsd, "US")}, by
            TCGplayer&apos;s market price.
          </>
        ) : null,
        <>
          {inStock} of {play.length} starter decks are in stock at a store we track in {c.place} today.
        </>,
        listed.length ? (
          <>
            Bandai lists the newest decks from US$11.99 to US$39.99. {fair} of the {listed.length} with a list price sell at or under it on TCGplayer today.
          </>
        ) : null,
        collector.length ? <>Super Pre-Release decks are collector items and listed separately.</> : null,
      ].filter(Boolean),
      lede: (
        <p>
          <strong>One Piece starter deck prices</strong> run from a few dollars for a current deck to hundreds for an early collector print. This guide lists
          every English starter deck and Ultra Deck we price, cheapest first, with TCGplayer&apos;s market price and the cheapest copy in stock in {c.place}.
        </p>
      ),
      sections: [
        {
          id: "table",
          title: "Every One Piece starter deck, cheapest first",
          body: <SimpleTable head={["Deck", "MSRP (US$)", "Market (US$)", `Cheapest in ${c.code} (stores)`]} rows={play.map(row)} align={["l", "r", "r", "r"]} phone={4} />,
        },
        ...(collector.length
          ? [
              {
                id: "collector",
                title: "Super Pre-Release starter decks",
                body: <SimpleTable head={["Deck", "MSRP (US$)", "Market (US$)", `Cheapest in ${c.code} (stores)`]} rows={collector.map(row)} align={["l", "r", "r", "r"]} phone={4} />,
              },
            ]
          : []),
        {
          id: "msrp",
          title: "What a starter deck should cost",
          body: (
            <>
              <p>
                Bandai prints a US list price for most recent decks on <a href={LIST_PRICE_SOURCE} rel="nofollow">its product pages</a>: US$11.99 for the six
                single-Leader decks ST-31 to ST-36, US$16.99 for ST-29 and ST-38, US$19.99 for the ST-30 EX deck, US$24.99 for the Set Sail Deck Set and US$39.99
                for the Learn Together Deck Set. A dash in the table means we found no published price.
              </p>
              <p>
                TCGplayer&apos;s market price for a small deck can sit well above its list price. A
                local game store selling at list price is usually the better deal, so check the in-stock column before the market one.
              </p>
            </>
          ),
        },
        {
          id: "after",
          title: "After the starter deck",
          body: (
            <Callout title="Upgrading a deck">
              Paste a list into the <Link href="/deck">Deck Builder &amp; Pricer</Link> to price every upgrade at the cheapest store, or start from one of
              the <Link href="/blog/cheapest-one-piece-leaders">cheapest One Piece Leaders</Link>.
            </Callout>
          ),
        },
      ],
    };
  },
};
