import Link from "next/link";
import { Callout, CardLink, SimpleTable } from "@/components/blog/BlogBits";
import { money } from "../../format";
import { setCosts } from "../../set-cost";
import type { Post } from "../types";

const pct = (x: number) => `${Math.round(x * 100)}%`;
const whole = (cents: number) => `US$${Math.round(cents / 100).toLocaleString("en-US")}`;

// Evergreen guide for the collector's question "how much does it cost to finish a set?". one-piece-set-value-concentration answers another
// one (where a master set's value sits): this counts each card number once, at its cheapest printing (lib/set-cost.ts), and adds the playset.
// Every figure is TCGplayer's US market price at render time.
export const completeSetCost: Post = {
  slug: "what-a-complete-one-piece-set-costs",
  title: () => "What a Complete One Piece Set Costs, Every Set Ranked",
  description: "One of every card in each One Piece booster set, added up at today's prices: the cheapest and dearest sets to finish, a playset of each, and what alt arts add.",
  tags: ["guide", "collecting", "buying"],
  category: "guide",
  faq: [
    {
      q: "Does one booster box complete a One Piece set?",
      a: "No. A box gives you most of the commons and uncommons and some of the rares. Most of the Super Rares, both Secret Rares and every alternate art are left to find, so singles are the way to finish.",
    },
    {
      q: "What counts as a complete One Piece set?",
      a: "Most collectors mean one of each card number, in any printing. A master set means every printing as well: Parallels, SPs, Manga Rares and Treasure Rares. That is a far bigger bill, and for most sets a few cards make up nearly all of the difference.",
    },
    {
      q: "What is a playset in the One Piece Card Game?",
      a: "Four copies of a card, because a deck may hold up to four cards with the same number. You only ever need one of each Leader.",
    },
    {
      q: "Do DON!! cards count towards a set?",
      a: "Not in our totals. They have no set number, and collectors who want the special DON!! cards treat them as a collection of their own.",
    },
  ],
  date: "2027-01-02",
  minutes: 6,
  related: [
    { href: "/sets", label: "Every set" },
    { href: "/blog/one-piece-set-value-concentration", label: "Where the value sits" },
    { href: "/guides/how-to-spot-fake-one-piece-cards", label: "Spot a fake" },
  ],
  build: ({ cat }) => {
    const sets = setCosts(cat);
    const low = sets[0];
    const high = sets[sets.length - 1];
    const mid = sets[Math.floor((sets.length - 1) / 2)];
    const gap = [...sets].sort((a, b) => b.master / b.one - a.master / a.one)[0];
    const newest = [...sets].sort((a, b) => Date.parse(b.set.releasedOn!) - Date.parse(a.set.releasedOn!)).slice(0, 8);

    return {
      heroCards: newest.slice(0, 3).map((s) => s.top),
      summary: low
        ? [
            <>
              One of every card in a One Piece set costs about <strong>{whole(mid.one)}</strong>, the middle of {sets.length} booster sets at today&apos;s TCGplayer market prices.
            </>,
            <>
              {low.set.code} is the cheapest to finish at {whole(low.one)}, and {high.set.code} the dearest at {whole(high.one)}.
            </>,
            <>
              Alternate arts are what make a set expensive: every printing in {gap.set.code} comes to {whole(gap.master)}, against {whole(gap.one)} for one of each card.
            </>,
          ]
        : [<>Today&apos;s prices could not be read, so there is no total to show. Each set&apos;s page lists its cards.</>],
      lede: (
        <p>
          Finishing a One Piece set is cheaper than it sounds, as long as you don&apos;t mind which printing you own. We took every card number in each set, used the price of its cheapest printing, and added
          them up. Nobody has to guess what a box will give them.
        </p>
      ),
      sections: [
        {
          id: "every-set",
          title: "Every booster set, cheapest to finish first",
          body: (
            <>
              <p>
                &ldquo;One of each&rdquo; is the collector&apos;s number. &ldquo;Playset&rdquo; is the player&apos;s: four of every card and one of every Leader, enough to build any deck the set allows.
              </p>
              <SimpleTable
                head={["Set", "Cards", "One of each", "Playset", "Every printing"]}
                align={["l", "r", "r", "r", "r"]}
                phone={3}
                rows={sets.map((s) => [
                  <Link key="s" href={`/sets/${s.set.slug}`}>
                    {s.set.code}
                  </Link>,
                  String(s.numbers),
                  whole(s.one),
                  whole(s.playset),
                  whole(s.master),
                ])}
              />
              <p>
                A set here is its own card numbers. Booster packs also hold a few reprints with another set&apos;s number on them, and those are only in the last column. Premium Boosters are left out, because
                almost everything in them is a reprint.
              </p>
            </>
          ),
        },
        {
          id: "dearest",
          title: "The card that holds you up",
          body: (
            <>
              <p>
                Commons and uncommons cost pennies. Every set has one or two cards that don&apos;t, usually Secret Rares or a Super Rare that lots of decks want. These are the dearest in the newest sets, in their
                cheapest printing, with the share of the whole set&apos;s cost that the top five cards make up.
              </p>
              <SimpleTable
                head={["Set", "Dearest card", "Market price", "Top five"]}
                align={["l", "l", "r", "r"]}
                phone={3}
                rows={newest.map((s) => [s.set.code, <CardLink key="c" c={s.top} />, money(s.top.marketUsd!, "US"), pct(s.top5)])}
              />
              <p>
                Leave those for last. Everybody finishing the set is after the same five cards, and if one of them gets reprinted in a Premium Booster or a deck you&apos;ll be glad you waited.
              </p>
            </>
          ),
        },
        {
          id: "how",
          title: "The cheap way to do it",
          body: (
            <>
              <ol>
                <li>
                  <strong>Open one box if you like opening boxes.</strong> It covers most of the low rarities. A second box mostly repeats the first.
                </li>
                <li>
                  <strong>Download the checklist.</strong> Every <Link href="/sets">set page</Link> has one. Tick off what you pulled and sort the rest by number.
                </li>
                <li>
                  <strong>Trade your spares.</strong> Shop tournaments are full of people missing exactly what you have four of.
                </li>
                <li>
                  <strong>Buy the small stuff from one seller.</strong> Sixty cards at ten cents each are cheap. Sixty stamps aren&apos;t.
                </li>
                <li>
                  <strong>Buy the last five one at a time.</strong> Each card&apos;s page compares every shop that has it, in your own country&apos;s prices.
                </li>
              </ol>
              <Callout title="Before you pay for a Manga Rare">
                The dearest printings get copied. <Link href="/guides/how-to-spot-fake-one-piece-cards">Eight checks take five minutes</Link>.
              </Callout>
            </>
          ),
        },
        {
          id: "master",
          title: "Going for every printing",
          body: (
            <>
              {gap ? (
                <p>
                  Look at the last column of the first table before you promise yourself a master set. In {gap.set.code} it is about {Math.round(gap.master / gap.one).toLocaleString("en-US")} times the price of one of
                  each, and a Manga Rare or two is the reason. <Link href="/guides/one-piece-card-rarities-explained">Our rarity guide</Link> shows what each kind looks like.
                </p>
              ) : null}
              <p>
                Plenty of people settle in between: one of each card, plus the Parallel of every Leader. It looks superb in a binder, and there are only a handful of Leaders in a set.
              </p>
            </>
          ),
        },
        {
          id: "notes",
          title: "What the numbers leave out",
          body: (
            <ul>
              <li>Prices are TCGplayer&apos;s market price in US dollars, for English Near Mint cards. Played copies cost less.</li>
              <li>Postage isn&apos;t in them, and with sixty small purchases it matters.</li>
              <li>A card TCGplayer has no price for isn&apos;t counted, so a brand new set can read a little low in its first days.</li>
              <li>The table is worked out again from each day&apos;s prices.</li>
            </ul>
          ),
        },
      ],
    };
  },
};
