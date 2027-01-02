import Link from "next/link";
import type { ReactNode } from "react";
import { Callout, SimpleTable } from "@/components/blog/BlogBits";
import type { Country } from "../../country";
import type { SealedLite } from "../../data";
import { fixedShortDate, money } from "../../format";
import { listPriceCents } from "../list-prices";
import type { Post, PostContext } from "../types";
import { byMarketDesc } from "../util";

// Chain stores that sell One Piece cards, one guide for the US and one for the UK (owner, 2027-01-02: "we don't have the retailer guides ... mainly for the
// UK, and mainly for the US"). Every line about a chain was read on 2 January 2027 on the page linked beside it; what Pokémon's cards do at a chain is never
// said of One Piece. Our prices are the snapshot's at render, in the guide's own market whatever the reader's, and name no store.

const ext = (href: string, label: string) => (
  <a href={href} rel="nofollow noopener" target="_blank">
    {label}
  </a>
);

/** The newest released sets' packs and boxes with what the market's stores ask today. */
function newestSealed({ cat, sealed }: PostContext, market: Country): { s: SealedLite; code: string; set: string }[] {
  const today = new Date().toISOString().slice(0, 10);
  return sealed
    .filter((s) => (s.kind === "Booster Pack" || s.kind === "Booster Box") && s.setId != null && s.low[market] != null)
    .flatMap((s) => {
      const set = cat.setById.get(s.setId!);
      return set && (!set.releasedOn || set.releasedOn <= today) ? [{ s, code: set.code, set: set.name, on: set.releasedOn ?? "" }] : [];
    })
    .sort((a, b) => b.on.localeCompare(a.on) || a.s.kind.localeCompare(b.s.kind))
    .slice(0, 8);
}

function pricesTable(ctx: PostContext, market: Country, withList: boolean): ReactNode {
  const rows = newestSealed(ctx, market);
  if (!rows.length) return <p>No pack or box from a recent set has a price in this market right now.</p>;
  return (
    <SimpleTable
      head={["Product", ...(withList ? ["MSRP"] : []), "From today", "Stores"]}
      align={["l", ...(withList ? (["r"] as const) : []), "r", "r"]}
      rows={rows.map(({ s, code, set }) => [
        <Link key="n" href={`/sealed/${s.slug}`}>
          {set} {s.kind === "Booster Box" ? "booster box" : "booster pack"} <span className="text-xs text-slate-500">{code}</span>
        </Link>,
        ...(withList ? [listPriceCents(s.id) ? money(listPriceCents(s.id), "US") : "—"] : []),
        money(s.low[market], market),
        s.stores[market] || "—",
      ])}
    />
  );
}

/** Real cards of the newest set out, for the picture. */
const heroCards = ({ cat }: PostContext) => {
  const today = new Date().toISOString().slice(0, 10);
  const newest = [...cat.sets].filter((s) => s.kind === "booster" && s.releasedOn && s.releasedOn <= today).sort((a, b) => b.releasedOn!.localeCompare(a.releasedOn!))[0];
  const own = newest ? cat.cards.filter((c) => c.setId === newest.id) : [];
  return (own.length ? own : cat.cards).slice().sort(byMarketDesc).slice(0, 3);
};

export const chainStoresUs: Post = {
  slug: "one-piece-cards-at-target-walmart-gamestop",
  title: () => "One Piece Cards at Target, Walmart, GameStop & Best Buy",
  description: "Which US chains sell One Piece cards, which have them in stock, when they restock, and the limits, drawings and returns rules to know before you go.",
  tags: ["guide", "stores", "buying", "sealed"],
  category: "guide",
  date: "2027-01-02",
  minutes: 5,
  related: [
    { href: "/guides/where-to-buy-one-piece-cards", label: "Where to buy, by country" },
    { href: "/guides/one-piece-booster-pack-price", label: "Booster pack prices and MSRP" },
    { href: "/sealed", label: "Every sealed product" },
  ],
  faq: [
    { q: "Does Target sell One Piece cards?", a: "Yes, but they sell out quickly. A stock tracker followed 33 One Piece products at Target on 26 December 2026 and two were in stock. Target also sells some One Piece products by drawing, which is free to enter." },
    { q: "Does Walmart sell One Piece cards?", a: "Yes. Forty-five One Piece products were tracked at Walmart on 26 December 2026 and four were in stock. Walmart has limited customers to five packs or boxes of trading cards a visit since 5 November 2025." },
    { q: "Does GameStop sell One Piece cards?", a: "Yes. Five of the six One Piece products tracked there were in stock on 26 December 2026, but its packs were US$12.99 to US$14.99 against a US$4.99 list price. Trading cards can't be returned." },
    { q: "Does Costco sell One Piece cards?", a: "We found no One Piece cards at Costco when we looked on 2 January 2027." },
    { q: "How much should a One Piece booster pack cost?", a: "Bandai's US list price for a recent main-set pack is US$4.99. A 24-pack box at that price comes to US$119.76." },
  ],
  build: (ctx) => ({
    heroCards: heroCards(ctx),
    summary: [
      <>
        <strong>Target, Walmart, GameStop and Best Buy all sell One Piece cards,</strong> but Target and Walmart are nearly always sold out.
      </>,
      <>GameStop had the best stock and the highest prices: packs at US$12.99 to US$14.99, when the list price is US$4.99.</>,
      <>Target sells some One Piece products by a free drawing. Walmart has a limit of five packs or boxes a visit.</>,
      <>Most One Piece restocks seen at Target and GameStop in late December came between 6 AM and noon Eastern.</>,
    ],
    lede: (
      <p>
        <strong>You can buy One Piece cards at Target, Walmart, GameStop and Best Buy.</strong> Finding them in stock is the hard part. This guide says what each chain carries,
        when they restock and what a fair price is, with today&apos;s prices at card stores beside them.
      </p>
    ),
    sections: [
      {
        id: "stock",
        title: "Who has One Piece cards in stock",
        body: (
          <>
            <p>
              These counts are from {ext("https://restockbuddy.app/collections/one-piece-card-game", "Restock Buddy")}, a stock tracker, on 26 December 2026. They change daily,
              so use them to choose where to look first.
            </p>
            <SimpleTable
              head={["Chain", "In stock", "Know first"]}
              rows={[
                ["GameStop", "5 of 6", "Priced above list, no returns"],
                ["Best Buy", "3 of 3", "Small range"],
                ["Walmart", "4 of 45", "Five packs or boxes a visit"],
                ["Target", "2 of 33", "Some products by drawing"],
                ["Costco", "None found", "—"],
              ]}
            />
          </>
        ),
      },
      {
        id: "fair-price",
        title: "What a fair price is today",
        body: (
          <>
            <p>
              A recent pack has a list price of US$4.99, so a full box of 24 comes to US$119.76. Here is what the newest sets cost at the US stores we compare on{" "}
              {fixedShortDate(ctx.cat.pricesAt)}, before shipping:
            </p>
            {pricesTable(ctx, "US", true)}
            <p>
              If a chain asks less than the store price here, buy it. If a popular set is at list price on a shelf, that&apos;s usually a good price too. More on both in{" "}
              <Link href="/guides/one-piece-booster-pack-price">our pack price list</Link>.
            </p>
          </>
        ),
      },
      {
        id: "target",
        title: "One Piece cards at Target",
        body: (
          <>
            <p>
              Target carries plenty of One Piece products and sells through them fast. {ext("https://parlae.io/restocks/one-piece-cards", "Another tracker")} saw three restocks there between
              18 December and 2 January.
            </p>
            <p>
              The scarce ones can go to a drawing instead. Illustration Box Vol. 9 and Vol. 10, the ST-37 and ST-38 starter decks and a Gift Collection have all been sold that way.
              You {ext("https://www.target.com/help/article/000229295", "sign in and enter once")}, free, and being early makes no difference. If you&apos;re picked you get 24 hours
              to buy, and it&apos;s shipped to you. So enter whenever you see one open.
            </p>
          </>
        ),
      },
      {
        id: "walmart",
        title: "One Piece cards at Walmart",
        body: (
          <>
            <p>
              Walmart listed the most One Piece products, 45, with four in stock. Look for “Sold by” on each page. Many trading card listings there belong to other sellers, who set
              their own price and returns.
            </p>
            <p>
              Since 5 November 2025 Walmart has limited trading cards to{" "}
              {ext("https://kotaku.com/pokemon-trading-card-tcg-scalper-walmart-purchase-limit-2000641073", "five packs or boxes a visit")}, in stores and online.
            </p>
          </>
        ),
      },
      {
        id: "gamestop",
        title: "One Piece cards at GameStop",
        body: (
          <>
            <p>
              GameStop is the likeliest place to find a pack today, and you pay for that. Its packs were US$12.99 to US$14.99, about three times the list price. For a pack of a sold
              out set that may be fair. For a set in the table above, it isn&apos;t.
            </p>
            <p>
              Trading cards {ext("https://gamestop-cs.freshdesk.com/support/solutions/articles/156000382589-what-items-can-t-be-returned-", "can't be returned")} at GameStop, online
              or in store. It has also hosted {ext("https://en.onepiece-cardgame.com/events/2026/game-stop/", "an official learn-to-play event")}, in February 2026, so ask your
              store about the next one.
            </p>
          </>
        ),
      },
      {
        id: "best-buy",
        title: "One Piece cards at Best Buy",
        body: <p>Best Buy had only three One Piece products, all in stock. Check it when you&apos;re already ordering there, but don&apos;t make the trip for it.</p>,
      },
      {
        id: "plan",
        title: "How to get a pack at list price",
        body: (
          <>
            <ul>
              <li>Look in the morning. Most restocks seen at Target and GameStop in late December came between 6 AM and noon Eastern.</li>
              <li>Enter every Target drawing for a product you want. It costs nothing.</li>
              <li>Check who the seller is before you compare a price.</li>
              <li>
                Pre-order the next set at a card store while it&apos;s near list price. <Link href="/release-dates">The release dates</Link> are here.
              </li>
              <li>Set a price alert on the product&apos;s page, and we&apos;ll email you when it drops.</li>
            </ul>
            <Callout title="Check the language">One Piece packs are sold in Japanese too, and the two look alike in a photo. If a listing doesn&apos;t say English, ask before you buy.</Callout>
            <p>
              Chain stock and rules were read on 2 January 2027. We aren&apos;t connected to any of these chains. For the UK, see{" "}
              <Link href="/guides/one-piece-cards-at-hmv-smyths-uk">One Piece cards at HMV and Smyths</Link>.
            </p>
          </>
        ),
      },
    ],
  }),
};

export const chainStoresUk: Post = {
  slug: "one-piece-cards-at-hmv-smyths-uk",
  title: () => "One Piece Cards at HMV, Smyths & Forbidden Planet (UK)",
  description: "Which UK high street shops sell One Piece cards, what delivery and pre-orders cost at each, and today's UK prices for packs and boxes beside them.",
  tags: ["guide", "stores", "buying", "uk"],
  category: "guide",
  date: "2027-01-02",
  minutes: 4,
  related: [
    { href: "/guides/where-to-buy-one-piece-cards", label: "Where to buy, by country" },
    { href: "/sealed", label: "Every sealed product" },
    { href: "/release-dates", label: "One Piece release dates" },
  ],
  faq: [
    { q: "Does HMV sell One Piece cards?", a: "Yes. HMV lists One Piece booster packs, including The World's Strongest Warriors (OP-17). UK delivery is £2.99 under £25 and free from £25, with some exclusions." },
    { q: "Does Smyths sell One Piece cards?", a: "Yes. Smyths lists One Piece boosters such as The World's Strongest Warriors (OP-17) and Heroines Edition Vol. 2." },
    { q: "Does Forbidden Planet sell One Piece cards?", a: "Yes. It lists single packs from several sets, among them OP-12, OP-13, OP-16 and EB-04." },
    { q: "Is there a UK RRP for One Piece packs?", a: "We found no published one. Bandai's US list price for a recent pack is US$4.99, and UK shops set their own price in pounds." },
  ],
  build: (ctx) => ({
    heroCards: heroCards(ctx),
    summary: [
      <>
        <strong>HMV, Smyths and Forbidden Planet all sell One Piece cards in the UK,</strong> mostly as single packs.
      </>,
      <>Forbidden Planet lists packs from the most sets. HMV and Smyths are the ones you&apos;re likeliest to have nearby.</>,
      <>For a whole box, look at UK card shops. The table below has today&apos;s prices.</>,
      <>At Smyths a pre-order on a card is charged when it&apos;s sent or collected. PayPal is charged straight away.</>,
    ],
    lede: (
      <p>
        <strong>You can buy One Piece cards on the UK high street at HMV, Smyths and Forbidden Planet.</strong> They&apos;re good for a pack or two. This guide says what each one
        lists and what delivery costs, and puts today&apos;s UK card shop prices beside them.
      </p>
    ),
    sections: [
      {
        id: "shops",
        title: "Who sells One Piece cards",
        body: (
          <SimpleTable
            head={["Shop", "What we found", "Know first"]}
            rows={[
              ["HMV", "OP-17 packs", "£2.99 delivery under £25"],
              ["Smyths", "OP-17 and Heroines Vol. 2 boosters", "Pre-orders on a card are charged at dispatch"],
              ["Forbidden Planet", "Packs from OP-12, OP-13, OP-16, EB-04", "Single packs"],
              ["Amazon UK", "Many sellers on one page", "Check who it's sold by"],
            ]}
          />
        ),
      },
      {
        id: "prices",
        title: "Today's UK prices for packs and boxes",
        body: (
          <>
            <p>
              From the UK shops we compare, on {fixedShortDate(ctx.cat.pricesAt)}, in pounds and before delivery. Newest set first:
            </p>
            {pricesTable(ctx, "UK", false)}
            <p>
              Hold the high street price against these. We found no published UK list price for a One Piece pack, so “RRP” on a shelf label is that shop&apos;s own figure. Choose the
              UK at the top of any page to see <Link href="/sealed">every sealed product</Link> in pounds.
            </p>
          </>
        ),
      },
      {
        id: "hmv",
        title: "One Piece cards at HMV",
        body: (
          <p>
            HMV keeps One Piece packs with its other trading cards, and lists OP-17, The World&apos;s Strongest Warriors. Ordering online costs £2.99 under £25 and nothing from £25,
            with some exclusions. For one pack, go in: delivery would cost you most of another.
          </p>
        ),
      },
      {
        id: "smyths",
        title: "One Piece cards at Smyths",
        body: (
          <p>
            Smyths sells One Piece boosters in its toy shops and online, such as OP-17 and Heroines Edition Vol. 2. On a {ext("https://www.smythstoys.com/uk/en-gb/pre-order", "pre-order")},
            a card is charged when the order is sent or collected, and PayPal is charged straight away. If the price falls before release you pay the lower one.
          </p>
        ),
      },
      {
        id: "forbidden-planet",
        title: "One Piece cards at Forbidden Planet",
        body: (
          <p>
            Forbidden Planet lists single packs from several sets, older ones included: OP-12, OP-13, OP-16 and EB-04. That makes it worth a look when the set you want has left the
            other shops.
          </p>
        ),
      },
      {
        id: "plan",
        title: "How to choose",
        body: (
          <>
            <ul>
              <li>One or two packs: the shop you&apos;re passing.</li>
              <li>A box: a UK card shop. Add delivery before you compare.</li>
              <li>
                A new set: pre-order early. <Link href="/release-dates">The release dates</Link> are here.
              </li>
              <li>One particular card: buy the single. Its page here compares the UK shops that have it.</li>
            </ul>
            <Callout title="Check the language">One Piece packs are sold in Japanese too, and the two look alike in a photo. Make sure the listing says English.</Callout>
            <p>
              We read these shops on 2 January 2027 and aren&apos;t connected to any of them. For the US, see{" "}
              <Link href="/guides/one-piece-cards-at-target-walmart-gamestop">One Piece cards at Target, Walmart and GameStop</Link>.
            </p>
          </>
        ),
      },
    ],
  }),
};
