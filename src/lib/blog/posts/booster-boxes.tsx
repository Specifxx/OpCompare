import Link from "next/link";
import { Callout, SimpleTable } from "@/components/blog/BlogBits";
import { COUNTRIES } from "../../country";
import { fixedShortDate, money, shortDate } from "../../format";
import { headline } from "../../price";
import type { Post } from "../types";
import { byMarketDesc, monthYear } from "../util";

export const boosterBoxes: Post = {
  slug: "one-piece-booster-box-prices",
  title: ({ cat }) => `One Piece Booster Box Prices & MSRP: Every Set Compared (${monthYear(cat.pricesAt)})`,
  description:
    "How much is a One Piece booster box? Bandai's MSRP is US$4.99 a pack (US$119.76 for a 24-pack box); here is every box's TCGplayer market price, the cheapest in-stock box in your market and the cost per pack.",
  tags: ["sealed", "booster box", "prices"],
  date: "2026-10-03",
  minutes: 6,
  // Search Console, 28 days to 24 Nov: the post is shown for "one piece booster
  // box msrp", "what is msrp for one piece booster box" and "how much is a one
  // piece booster box" (positions 13-43) without answering them. The MSRP is
  // Bandai's own per-pack figure from its English product pages (OP-18, EB-05,
  // the same as the other OP posts quote); Bandai states no box price, so the
  // box figure is only 24 x the pack MSRP and says so.
  faq: [
    {
      q: "What is the MSRP of a One Piece booster box?",
      a: "Bandai sets the MSRP per pack, not per box: US$4.99 a pack on its English product pages for recent sets such as OP-18 and EB-05. A main-set booster box holds 24 packs, so at MSRP it comes to US$119.76 before tax. Bandai does not publish a box price, and stores set their own; the table on this page shows what each box sells for today.",
    },
    {
      q: "How much is a One Piece booster box?",
      a: "It depends on the set. A box still in print usually sells close to 24 packs at MSRP, while boxes from early sets cost several times more once they are out of print. The table lists every English booster box with TCGplayer's market price and the cheapest in-stock box in your market, and each row links to that box's page with every store's live price.",
    },
  ],
  related: [
    { href: "/sealed", label: "Sealed products" },
    { href: "/tools/box-ev", label: "Box EV calculator" },
    { href: "/blog/one-piece-pre-order-or-wait-2027", label: "Pre-order or wait in 2027?" },
    { href: "/release-dates", label: "Release dates" },
  ],
  build: ({ cat, sealed, country }) => {
    const c = COUNTRIES[country];
    const boxes = sealed
      .filter((s) => s.kind === "Booster Box" && s.setId != null && cat.setById.get(s.setId!)?.releasedOn)
      .map((s) => ({ s, set: cat.setById.get(s.setId!)! }))
      .filter((x) => x.set.releasedOn! <= new Date().toISOString().slice(0, 10))
      .sort((a, b) => b.set.releasedOn!.localeCompare(a.set.releasedOn!));
    const priced = boxes.filter((b) => b.s.marketUsd != null);
    const cheapest = [...priced].sort((a, b) => a.s.marketUsd! - b.s.marketUsd!)[0];
    const dearest = [...priced].sort((a, b) => b.s.marketUsd! - a.s.marketUsd!)[0];
    const newest = boxes[0];
    const main = priced.filter((b) => b.set.kind === "booster");
    const recent = main.slice(0, 4);
    const recentAvg = recent.length ? recent.reduce((a, b) => a + b.s.marketUsd!, 0) / recent.length : null;
    const older = main.slice(4);
    const olderAvg = older.length ? older.reduce((a, b) => a + b.s.marketUsd!, 0) / older.length : null;
    const heroSet = newest?.set;
    const heroCards = heroSet ? cat.cards.filter((x) => x.setId === heroSet.id).sort(byMarketDesc).slice(0, 3) : [];
    const rows = boxes.map(({ s, set }) => {
      const h = headline(s, country);
      const per = s.packCount && s.marketUsd ? Math.round(s.marketUsd / s.packCount) : null;
      return [
        <Link key="n" href={`/sealed/${s.slug}`}>
          {set.name} <span className="text-xs text-slate-500">{set.code}</span>
        </Link>,
        <span key="d" className="whitespace-nowrap text-slate-400">{shortDate(set.releasedOn)}</span>,
        money(s.marketUsd, "US"),
        per ? money(per, "US") : "—",
        h.kind === "listing" ? `${money(h.cents, country)}${h.stores ? ` (${h.stores})` : ""}` : "—",
      ];
    });
    return {
      heroCards,
      summary: [
        cheapest && dearest ? (
          <>
            On {fixedShortDate(cat.pricesAt)} the cheapest One Piece booster box is{" "}
            <Link href={`/sealed/${cheapest.s.slug}`}>{cheapest.set.name}</Link> at {money(cheapest.s.marketUsd, "US")} and the dearest is{" "}
            <Link href={`/sealed/${dearest.s.slug}`}>{dearest.set.name}</Link> at {money(dearest.s.marketUsd, "US")}, by TCGplayer&apos;s market price.
          </>
        ) : null,
        recentAvg && olderAvg ? (
          <>
            The four newest main-set boxes average <strong>{money(Math.round(recentAvg), "US")}</strong>; older main sets average{" "}
            <strong>{money(Math.round(olderAvg), "US")}</strong>.
          </>
        ) : null,
        <>
          <strong>MSRP:</strong> Bandai sets US$4.99 a pack in English, so a 24-pack box at MSRP is US$119.76 before tax (Bandai states no box price).
        </>,
        <>Each row links to that box&apos;s page with every store&apos;s live price in {c.place}.</>,
      ].filter(Boolean),
      lede: (
        <p>
          <strong>A One Piece booster box costs very different amounts depending on the set</strong> — a box still in print sells close to its retail price,
          while a box from an early set can cost several times more once distribution dries up. This page lists every English booster box with TCGplayer&apos;s
          market price and the cheapest in-stock box we track in your market, rebuilt from our price data each time it is generated.
        </p>
      ),
      sections: [
        {
          id: "table",
          title: "Every booster box, newest first",
          body: (
            <>
              <p>
                “Market” is TCGplayer&apos;s market price in US dollars. “Per pack” divides it by the pack count where the count is certain (24 packs for a
                main booster set). The last column is the cheapest in-stock box in {c.place} today, with how many stores have it.
              </p>
              <SimpleTable head={["Set", "Released", "Market (US$)", "Per pack", `Cheapest in ${c.code}`]} rows={rows} align={["l", "l", "r", "r", "r"]} />
            </>
          ),
        },
        {
          id: "why-prices-differ",
          title: "Why box prices drift apart",
          body: (
            <>
              <p>
                A set&apos;s box price follows its chase cards. When a set has a run of valuable Manga, SP or Parallel cards, opening its boxes is worth more on
                average and the box price rises with it; when its chase cards fall, so does the box. Print runs matter too: early One Piece sets are widely reported to have had
                smaller print runs than recent ones, and a box that is no longer printed only gets scarcer.
              </p>
              <Callout title="Is a box worth opening?">
                Usually not as an investment — most boxes contain none of a set&apos;s most valuable cards. The <Link href="/tools/box-ev">box EV
                calculator</Link> puts a box&apos;s price next to its expected value: what the pulls are worth on average, at pull rates set low on purpose, and <Link href="/tools/pack-sim">the pack simulator</Link> opens a virtual box of any set so you can see how often one
                beats its price.
              </Callout>
            </>
          ),
        },
        {
          id: "buying",
          title: "Buying a box: what to check",
          body: (
            <ul>
              <li>Make sure it is the English box. Japanese boxes are a different product at a different price, and stores list both.</li>
              <li>Romance Dawn (OP01) came in two waves, which TCGplayer lists as Wave 1 – Blue and Wave 2 – White; they are priced separately, so check which one a listing is.</li>
              <li>Pre-orders lock a price but tie up money for weeks; compare them with the box&apos;s market price after release on its page here.</li>
              <li>Postage on a box is often large — compare delivered totals at checkout, not just the item price.</li>
            </ul>
          ),
        },
      ],
    };
  },
};
