import Link from "next/link";
import { CardTable, SimpleTable } from "@/components/blog/BlogBits";
import { COUNTRIES } from "../../country";
import type { CardLite, SealedLite } from "../../data";
import { fixedShortDate, longDate, money } from "../../format";
import type { Post } from "../types";
import { byMarketDesc, plural } from "../util";
import { CardLink, empty, setByCode, setCards, withArt } from "./set-reveal-shared";

// "ST37 and ST38 most valuable cards" (weekly new-set posts, 22 December 2026). TCGplayer lists a
// second, special printing (Alternate Art, Full Art or Parallel) of every card in the two December starter decks, and those hold
// nearly all the value, so the decks get one post together, shaped as the buyer's question: which deck, or just the single?
// Every card, count and price is the snapshot's at render. The typed facts are Bandai's product pages, read 22 December 2026:
// 51-card deck, 10 DON!!, a 3-card Bonus Pack, a playsheet, US$16.99. Bandai does not say what the Bonus Pack holds, and gives no
// odds, so neither does this post.

const DECKS = [
  { code: "ST-37", short: "ST37", leader: "Alabasta Luffy", guide: "/guides/alabasta-luffy-leader-guide-st37" },
  { code: "ST-38", short: "ST38", leader: "Crocodile", guide: "/guides/crocodile-leader-guide-st38" },
] as const;

const sum = (cs: CardLite[]) => cs.reduce((a, c) => a + (c.marketUsd ?? 0), 0);

export const st37St38Value: Post = {
  slug: "st37-st38-most-valuable-cards",
  title: () => "ST37 & ST38 Most Valuable Cards: Every Full Art by Price",
  description:
    "The most valuable cards from One Piece Starter Decks 37 and 38: alternate art Leaders and full arts by live price, and whether to buy the deck or the single.",
  tags: ["st37", "st38", "starter deck", "chase cards", "most valuable"],
  date: "2026-12-22",
  minutes: 5,
  related: [
    { href: "/guides/alabasta-luffy-leader-guide-st37", label: "ST37 Alabasta Luffy leader guide" },
    { href: "/guides/crocodile-leader-guide-st38", label: "ST38 Crocodile leader guide" },
    { href: "/guides/one-piece-starter-deck-prices", label: "Every starter deck, cheapest first" },
  ],
  faq: [
    {
      q: "What is the most expensive card in ST37 and ST38?",
      a: "The first row of the top-10 table on this page, read from TCGplayer's market price every time the page is built. The special printings of the two Leaders and the Super Rares are the ones to look for.",
    },
    {
      q: "Does every ST37 or ST38 deck contain a full art card?",
      a: "We cannot confirm that. Bandai's product pages list a 51-card deck, 10 DON!! cards, a playsheet and a 3-card Bonus Pack, but they do not say which cards the Bonus Pack holds or give any odds. Do not buy a deck counting on one particular card.",
    },
    {
      q: "Should I buy a starter deck or the single card?",
      a: "Buy the deck to play it: it is the cheapest way to get the whole list at once. Buy the single when you want one particular full art or the alternate art Leader, because no deck promises it.",
    },
    {
      q: "What is the MSRP of ST37 and ST38?",
      a: "US$16.99 each on Bandai's English product pages, which list both decks for 18 December 2026. The comparison table on this page shows what each deck costs today in your market.",
    },
  ],
  build: ({ cat, sealed, country }) => {
    const m = COUNTRIES[country];
    const decks = DECKS.flatMap((d) => {
      const set = setByCode(cat, d.code);
      if (!set) return [];
      const priced = setCards(cat, set)
        .filter((c) => c.marketUsd != null && c.printing !== "promo")
        .sort(byMarketDesc);
      const special = priced.filter((c) => c.printing !== "standard");
      const deck: SealedLite | undefined = sealed.find((s) => s.setId === set.id && s.kind === "Starter Deck");
      return [{ ...d, set, priced, special, standard: priced.filter((c) => c.printing === "standard"), deck }];
    });
    if (decks.length < DECKS.length) return empty("ST37 or ST38");

    const priced = decks.flatMap((d) => d.priced).sort(byMarketDesc);
    const special = priced.filter((c) => c.printing !== "standard");
    const top = priced.slice(0, 10);
    const top1 = top[0];
    const total = sum(priced);
    const share = total ? Math.round((sum(special) / total) * 100) : 0;
    const standard = decks.flatMap((d) => d.standard).sort(byMarketDesc);
    const overDeck = decks.map((d) => ({ d, n: d.deck?.marketUsd != null ? d.special.filter((c) => c.marketUsd! > d.deck!.marketUsd!).length : null }));
    const [richer] = [...decks].sort((a, b) => sum(b.special) - sum(a.special));

    return {
      heroCards: withArt(top),
      summary: [
        top1 ? (
          <>
            On {fixedShortDate(cat.pricesAt)} the most valuable card in ST37 and ST38 is <CardLink c={top1} /> ({top1.number}), at {money(top1.marketUsd, "US")} on TCGplayer.
          </>
        ) : null,
        total ? (
          <>
            <strong>The special printings hold {share}% of the value.</strong> The standard cards of both decks are mostly worth cents.
          </>
        ) : null,
        special.length ? (
          <>
            <strong>{richer.short}&apos;s special printings are worth more in total</strong>: {money(sum(richer.special), "US")} across {richer.special.length}.
          </>
        ) : null,
        <>Want one particular full art? Buy the single. Want to play the deck? Buy the deck.</>,
      ].filter(Boolean),
      lede: (
        <>
          <p>
            <strong>Starter Decks 37 and 38</strong>
            {decks[0].set.releasedOn ? <>, released on {longDate(decks[0].set.releasedOn)},</> : null} look like ordinary US$16.99 decks, but TCGplayer lists a second,
            special printing for their cards: alternate art Leaders, full art Characters and parallel Events. Those printings are where the money is. This page ranks them
            by TCGplayer&apos;s market price, with the cheapest copy we track in {m.place}, and helps you choose between a deck and a single.
          </p>
          <p>Every price is read from OP Compare&apos;s data when the page is built. The decks are new, so expect these prices to move.</p>
        </>
      ),
      sections: [
        { id: "top", title: "The 10 most valuable ST37 and ST38 cards", body: <CardTable cards={top} setById={cat.setById} country={country} /> },
        {
          id: "compare",
          title: "ST37 or ST38: which deck has the better cards?",
          body: (
            <>
              <SimpleTable
                head={["", ...decks.map((d) => `${d.short} (${d.leader})`)]}
                align={["l", "r", "r"]}
                phone="each"
                rows={[
                  ["Deck, TCGplayer market", ...decks.map((d) => money(d.deck?.marketUsd ?? null, "US"))],
                  [`Deck, cheapest in ${m.place}`, ...decks.map((d) => (d.deck?.low[country] != null ? money(d.deck.low[country], country) : "—"))],
                  ["Special printings priced", ...decks.map((d) => d.special.length)],
                  ["All of them together", ...decks.map((d) => money(sum(d.special), "US"))],
                  ["Dearest one", ...decks.map((d) => (d.special[0] ? <CardLink key={d.code} c={d.special[0]} /> : "—"))],
                ]}
              />
              <p>
                The totals are for one of each special printing, and Bandai promises none of them in a deck. If you are buying to play, choose by the Leader instead: our{" "}
                <Link href={decks[0].guide}>Alabasta Luffy guide</Link> and <Link href={decks[1].guide}>Crocodile guide</Link> explain how each deck wins.
              </p>
            </>
          ),
        },
        {
          id: "deck-or-single",
          title: "Buy the deck or the single?",
          body: (
            <>
              {overDeck.map(({ d, n }) =>
                n != null && d.deck ? (
                  <p key={d.code}>
                    <strong>{d.short}:</strong> {n ? `${plural(n, "special printing")} ${n === 1 ? "is" : "are"}` : "no special printing is"} worth more than the{" "}
                    <Link href={`/sealed/${d.deck.slug}`}>whole deck</Link> at {money(d.deck.marketUsd, "US")}.
                  </p>
                ) : null,
              )}
              <p>
                That can make a deck look like a cheap ticket. Before you buy one for that reason, know what Bandai states: a 51-card deck, 10 DON!! cards, a playsheet and
                a 3-card Bonus Pack. Its product pages do not say what the Bonus Pack holds or how often a given card appears, so the odds of any one full art are unknown.
              </p>
              <p>
                For one card, the single is the sure way to get it. For a playable list, the deck is the better buy, and the standard versions play exactly the same as the
                special ones.
              </p>
            </>
          ),
        },
        ...decks.map((d) => ({
          id: d.short.toLowerCase(),
          title: `Every ${d.short} full art and alternate art`,
          body: d.special.length ? (
            <>
              <p>
                {plural(d.special.length, "special printing")} of {d.set.name} {d.special.length === 1 ? "is" : "are"} priced, dearest first. The standard cards are on{" "}
                <Link href={`/sets/${d.set.slug}`}>the full {d.short} card list</Link>.
              </p>
              <CardTable cards={d.special} setById={cat.setById} country={country} />
            </>
          ) : (
            <p>TCGplayer has no price for a special printing of this deck yet.</p>
          ),
        })),
        {
          id: "standard",
          title: "Are any standard cards worth money?",
          body: standard.length ? (
            <>
              <p>
                {plural(standard.filter((c) => c.marketUsd! >= 100).length, "standard card")} of {standard.length} {standard.filter((c) => c.marketUsd! >= 100).length === 1 ? "is" : "are"}{" "}
                worth US$1 or more. These are the five dearest:
              </p>
              <CardTable cards={standard.slice(0, 5)} setById={cat.setById} country={country} />
            </>
          ) : (
            <p>No standard card is priced yet.</p>
          ),
        },
      ],
    };
  },
};
