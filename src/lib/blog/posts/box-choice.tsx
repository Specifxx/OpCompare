import Link from "next/link";
import type { ReactNode } from "react";
import { Callout, SimpleTable } from "@/components/blog/BlogBits";
import { COUNTRIES, type Country } from "../../country";
import type { SealedLite, SetLite } from "../../data";
import { fixedShortDate, money } from "../../format";
import type { Post } from "../types";
import { byMarketDesc, monthYear } from "../util";
import { setByCode } from "./set-reveal-shared";

// Two buyer-question guides (owner, 2026-12-17: "add a couple more guides and blog posts on all of our websites"), in
// the shape that has earned search traffic across the network ("A vs B", "which is better value") rather than another
// "<set> booster box price" page. Every figure is read from the snapshot at render: TCGplayer's market price (US$) and
// the cheapest in-stock store in the reader's market (`low`, stores only; never eBay, never converted). A sentence that
// needs a number prints only when the number exists. Pack counts are the snapshot's `packCount` (24 for a main-set box);
// the Double Pack Set's contents (two booster packs and a DON!! card pack) are from the store listings of DP-13.

const RECENT = ["OP18", "OP17", "OP16"] as const;

function product(sealed: SealedLite[], set: SetLite | undefined, kind: string): SealedLite | undefined {
  return set ? sealed.find((s) => s.setId === set.id && s.kind === kind) : undefined;
}

const perPack = (cents: number | null | undefined, packs: number | null | undefined) => (cents != null && packs ? Math.round(cents / packs) : null);

function storePrice(s: SealedLite | undefined, country: Country): number | null {
  return s?.low[country] ?? null;
}

function storeCell(s: SealedLite | undefined, country: Country): ReactNode {
  const v = storePrice(s, country);
  return v != null ? money(v, country) : "—";
}

export const opBoxCompare: Post = {
  slug: "op18-vs-op17-vs-op16-booster-box",
  title: ({ cat }) => `OP-18 vs OP-17 vs OP-16 Booster Box: Which One Piece Box to Buy (${monthYear(cat.pricesAt)})`,
  description:
    "The three newest One Piece main-set boxes side by side: TCGplayer market price, the cheapest box in stock where you live, cost per pack and who each one suits.",
  tags: ["sealed", "booster box", "prices", "OP18", "OP17", "OP16"],
  date: "2026-12-17",
  category: "guide",
  minutes: 5,
  related: [
    { href: "/blog/one-piece-booster-box-prices", label: "Every booster box compared" },
    { href: "/tools/box-ev", label: "Box EV calculator" },
    { href: "/sealed", label: "Sealed products" },
  ],
  faq: [
    {
      q: "Which One Piece booster box should I buy right now?",
      a: "For most people the newest main set, OP-18 The Dominance of God: it is in print, widely stocked and usually the cheapest of the three per pack. Buy OP-17 or OP-16 when you are completing that set or want its cards for a deck, and check the price first, because a box can cost much more once stores sell through.",
    },
    {
      q: "How many packs are in a One Piece booster box?",
      a: "24 packs in a main-set booster box such as OP-16, OP-17 and OP-18. Bandai sets the MSRP per pack, US$4.99 on its English product pages, so 24 packs come to US$119.76 at MSRP.",
    },
    {
      q: "Why is one box so much dearer than the others?",
      a: "Supply. A box's price follows how many are left at stores and what its best cards sell for. A set whose boxes sold through quickly, or whose chase cards are in demand, can cost well over MSRP months after release, while the newest set is still being restocked.",
    },
  ],
  build: ({ cat, sealed, country }) => {
    const c = COUNTRIES[country];
    const rows = RECENT.map((code) => {
      const set = setByCode(cat, code);
      const box = product(sealed, set, "Booster Box");
      const pack = product(sealed, set, "Booster Pack");
      return { code, set, box, pack };
    }).filter((r) => r.set && r.box);
    const priced = rows.filter((r) => r.box!.marketUsd != null);
    const cheapest = [...priced].sort((a, b) => a.box!.marketUsd! - b.box!.marketUsd!)[0];
    const dearest = [...priced].sort((a, b) => b.box!.marketUsd! - a.box!.marketUsd!)[0];
    const localPriced = rows.filter((r) => storePrice(r.box, country) != null);
    const localCheapest = [...localPriced].sort((a, b) => storePrice(a.box, country)! - storePrice(b.box, country)!)[0];
    const boxWinsLocal = rows
      .filter((r) => {
        const b = perPack(storePrice(r.box, country), r.box!.packCount ?? 24);
        const p = storePrice(r.pack, country);
        return b != null && p != null && b < p;
      })
      .map((r) => r.code);
    const heroCards = rows[0]?.set ? cat.cards.filter((x) => x.setId === rows[0].set!.id).sort(byMarketDesc).slice(0, 3) : [];
    const name = (r: (typeof rows)[number]) => (
      <Link href={`/sealed/${r.box!.slug}`}>
        {r.code} {r.set!.name.replace(/^OP\d+:\s*/, "")}
      </Link>
    );
    const tableRows = rows.map((r) => {
      const packs = r.box!.packCount ?? 24;
      const local = storePrice(r.box, country);
      return [
        name(r),
        r.set!.releasedOn ?? "—",
        money(r.box!.marketUsd, "US"),
        storeCell(r.box, country),
        local != null ? money(perPack(local, packs), country) : "—",
        r.box!.stores[country] ? String(r.box!.stores[country]) : "0",
      ];
    });
    const packRows = rows.map((r) => {
      const packs = r.box!.packCount ?? 24;
      return [
        name(r),
        r.box!.marketUsd != null ? money(perPack(r.box!.marketUsd, packs), "US") : "—",
        r.pack?.marketUsd != null ? <Link key="p" href={`/sealed/${r.pack.slug}`}>{money(r.pack.marketUsd, "US")}</Link> : "—",
        storeCell(r.pack, country),
      ];
    });
    return {
      heroCards,
      summary: [
        cheapest ? (
          <>
            On {fixedShortDate(cat.pricesAt)} the cheapest of the three on TCGplayer is {name(cheapest)} at {money(cheapest.box!.marketUsd, "US")}, or{" "}
            {money(perPack(cheapest.box!.marketUsd, cheapest.box!.packCount ?? 24), "US")} a pack.
          </>
        ) : null,
        dearest && cheapest && dearest !== cheapest ? (
          <>
            <strong>Dearest:</strong> {name(dearest)} at {money(dearest.box!.marketUsd, "US")}, {money(dearest.box!.marketUsd! - cheapest.box!.marketUsd!, "US")} more
            for the same 24 packs.
          </>
        ) : null,
        localCheapest ? (
          <>
            <strong>In {c.place} today:</strong> the cheapest box in stock is {name(localCheapest)} at {money(storePrice(localCheapest.box, country), country)}.
          </>
        ) : (
          <>None of the three is in stock at a store we track in {c.place} today: the table shows TCGplayer&apos;s US market price instead.</>
        ),
        <>Bandai&apos;s MSRP is US$4.99 a pack, so a 24-pack box comes to US$119.76 at MSRP.</>,
      ].filter(Boolean),
      lede: (
        <p>
          <strong>OP-18 The Dominance of God</strong> (20 November 2026), <strong>OP-17 The World&apos;s Strongest Warriors</strong> (28 August) and{" "}
          <strong>OP-16 The Time of Battle</strong> (12 June) are the three newest One Piece main sets, and all three boxes are still on store shelves. They hold
          the same 24 packs and cost the same at MSRP, but not today. This guide puts them side by side with live prices for {c.place}, and says who each box is
          for.
        </p>
      ),
      sections: [
        {
          id: "prices",
          title: "The three boxes, priced today",
          body: (
            <>
              <p>
                &ldquo;Market&rdquo; is TCGplayer&apos;s market price in US dollars, from recent sales. &ldquo;Cheapest in {c.code}&rdquo; is the cheapest box in
                stock at a store we track in {c.place}, in its own currency, before postage. Each row links to that box&apos;s page with every store&apos;s price.
              </p>
              <SimpleTable
                head={["Box", "Released", "Market (US$)", `Cheapest in ${c.code}`, "Per pack", "Stores in stock"]}
                rows={tableRows}
                align={["l", "l", "r", "r", "r", "r"]}
              />
            </>
          ),
        },
        {
          id: "per-pack",
          title: "Box or loose packs?",
          body: (
            <>
              <p>
                Each box holds 24 packs, so its price divided by 24 is what a pack costs when you buy the box. Set it beside the loose pack price to see whether
                the box saves you money.
              </p>
              <SimpleTable head={["Set", "Box per pack (US$)", "Loose pack market (US$)", `Loose pack in ${c.code}`]} rows={packRows} align={["l", "r", "r", "r"]} />
              <p>
                {boxWinsLocal.length
                  ? `In ${c.place} today, buying the box is cheaper per pack than loose packs for ${boxWinsLocal.join(", ")}. `
                  : `In ${c.place} today, no box here beats a loose pack on price per pack, so the box is for opening a lot at once, not for saving money. `}
                TCGplayer&apos;s market prices can say the opposite, because a box&apos;s market price follows recent sales while stores often sell new boxes
                for less. For a handful of packs, loose packs let you try a set without paying for a whole box. Our{" "}
                <Link href="/guides/one-piece-booster-pack-price">booster pack price guide</Link> has every set.
              </p>
            </>
          ),
        },
        {
          id: "which",
          title: "Which one should you buy?",
          body: (
            <>
              <p>
                <strong>You want a box to open and play with:</strong> OP-18. It is the set your local events are playing now, it is in print, and stores are
                still restocking it, which keeps its price down. Its leaders are covered in our{" "}
                <Link href="/guides/op18-green-luffy-leader-deck-guide">green Luffy</Link> and <Link href="/guides/karoo-leader-guide-op18">Karoo</Link> guides.
              </p>
              <p>
                <strong>You are completing a set:</strong> buy the set you are completing, and buy it soon. A set&apos;s boxes get dearer as stores sell
                through: older main-set boxes in our <Link href="/blog/one-piece-booster-box-prices">full booster box list</Link> cost several times their MSRP.
              </p>
              <p>
                <strong>You want particular cards:</strong> none of the three. Buying the singles you need is almost always cheaper than opening for them, and
                every card&apos;s page compares the stores that stock it. Our <Link href="/blog/op18-chase-cards">OP-18 chase cards</Link> and{" "}
                <Link href="/blog/op17-most-valuable-cards">OP-17 most valuable cards</Link> posts list the cards people open for.
              </p>
              <p>
                <strong>You want to know whether a box is worth opening:</strong> the <Link href="/tools/box-ev">box EV calculator</Link> adds up what the cards in
                a box sell for today, set by set. We give no odds or forecasts in this guide.
              </p>
            </>
          ),
        },
        {
          id: "next",
          title: "What comes next",
          body: (
            <>
              <p>
                <Link href="/guides/op19-booster-box-price">OP-19 Come In, World</Link> is due on 5 March 2027 and the{" "}
                <Link href="/blog/eb06-card-list">EB-06 East Blue</Link> extra booster on 29 January. If you would rather wait for a newer set, both pages show the
                pre-order prices stores are taking now.
              </p>
              <Callout title="Check the language and the seal">
                Every price here is for English product. A Japanese box is a different product at a different price. Buy boxes from a store, and see{" "}
                <Link href="/guides/how-to-spot-fake-one-piece-cards">how to spot fakes</Link> before you buy a box from a marketplace seller.
              </Callout>
            </>
          ),
        },
      ],
    };
  },
};

export const opDoublePack: Post = {
  slug: "one-piece-double-pack-set-vs-booster-box",
  title: ({ cat }) => `One Piece Double Pack Set vs Booster Box: Which Is Better Value? (${monthYear(cat.pricesAt)})`,
  description:
    "What a One Piece Double Pack Set holds, what it costs per pack against the booster box and loose packs, and when it is worth buying. Live prices.",
  tags: ["sealed", "double pack", "booster box", "booster pack", "prices", "OP18"],
  date: "2026-12-17",
  category: "guide",
  minutes: 4,
  related: [
    { href: "/guides/one-piece-booster-pack-price", label: "Booster pack prices" },
    { href: "/blog/one-piece-booster-box-prices", label: "Booster box prices" },
    { href: "/sealed", label: "Sealed products" },
  ],
  faq: [
    {
      q: "What is in a One Piece Double Pack Set?",
      a: "Two booster packs of the current main set and a DON!! card pack, in packaging that doubles as a card case. The DP-13 set holds two OP-18 The Dominance of God packs and a DON!! card pack with two DON!! cards in designs found only there, by the store listings.",
    },
    {
      q: "Is a Double Pack Set good value?",
      a: "Not for the packs alone: it costs more per booster pack than a box or loose packs. You buy it for the DON!! cards, which are exclusive to the set, or as a small gift. If you only want packs, a box or loose packs are cheaper.",
    },
    {
      q: "Which Double Pack Set goes with OP-18?",
      a: "Double Pack Set Vol. 13 (DP-13). Vol. 12 goes with OP-17 and Vol. 11 with OP-16; Vol. 14 is listed for OP-19 in March 2027.",
    },
  ],
  build: ({ cat, sealed, country }) => {
    const c = COUNTRIES[country];
    const set = setByCode(cat, "OP18");
    const box = product(sealed, set, "Booster Box");
    const pack = product(sealed, set, "Booster Pack");
    const dp = product(sealed, set, "Double Pack Set");
    const heroCards = set ? cat.cards.filter((x) => x.setId === set.id).sort(byMarketDesc).slice(0, 3) : [];
    const lines = [
      { label: "Booster box (24 packs)", s: box, packs: box?.packCount ?? 24 },
      { label: "Loose booster pack", s: pack, packs: 1 },
      { label: "Double Pack Set Vol. 13 (2 packs + DON!! pack)", s: dp, packs: 2 },
    ].filter((l) => l.s);
    const rows = lines.map((l) => {
      const local = storePrice(l.s, country);
      return [
        <Link key="n" href={`/sealed/${l.s!.slug}`}>
          {l.label}
        </Link>,
        money(l.s!.marketUsd, "US"),
        l.s!.marketUsd != null ? money(perPack(l.s!.marketUsd, l.packs), "US") : "—",
        storeCell(l.s, country),
        local != null ? money(perPack(local, l.packs), country) : "—",
      ];
    });
    const boxPer = perPack(box?.marketUsd, box?.packCount ?? 24);
    const packPer = pack?.marketUsd ?? null;
    const localLines = lines
      .map((l) => ({ label: l.label.replace(/ \(.*$/, ""), per: perPack(storePrice(l.s, country), l.packs), isDp: l.s === dp }))
      .filter((l): l is { label: string; per: number; isDp: boolean } => l.per != null);
    const bestLine = [...localLines].sort((a, b) => a.per - b.per)[0];
    const dpLine = localLines.find((l) => l.isDp);
    return {
      heroCards,
      summary: [
        bestLine ? (
          <>
            On {fixedShortDate(cat.pricesAt)} the cheapest way to buy OP18 packs in {c.place} is the {bestLine.label.toLowerCase()}, at{" "}
            {money(bestLine.per, country)} a pack.
          </>
        ) : null,
        dpLine && bestLine && dpLine !== bestLine ? (
          <>
            <strong>The Double Pack Set works out at {money(dpLine.per, country)} a booster pack</strong>, {money(dpLine.per - bestLine.per, country)} more,
            before you count its DON!! cards.
          </>
        ) : null,
        <>You buy a Double Pack Set for its exclusive DON!! cards or as a small gift, not for cheap packs.</>,
        <>
          On TCGplayer&apos;s US market prices the box is {boxPer != null && packPer != null && boxPer > packPer ? "dearer" : "cheaper"} per pack than a loose pack:
          market prices follow recent sales, while stores often sell new boxes for less.
        </>,
      ].filter(Boolean),
      lede: (
        <p>
          Every main One Piece set comes in three shapes most people choose between: the <strong>booster box</strong>, the loose <strong>booster pack</strong>{" "}
          and a <strong>Double Pack Set</strong>, two packs and a DON!! card pack in a small case. They are priced very differently per pack. This guide uses
          OP-18 The Dominance of God, the newest set, with live prices for {c.place}, and the same reasoning holds for every set.
        </p>
      ),
      sections: [
        {
          id: "prices",
          title: "OP-18: box, pack and Double Pack Set, priced today",
          body: (
            <>
              <p>
                &ldquo;Market&rdquo; is TCGplayer&apos;s US market price. &ldquo;Cheapest in {c.code}&rdquo; is the cheapest in stock at a store we track in{" "}
                {c.place}, in its own currency, before postage. &ldquo;Per pack&rdquo; divides by the booster packs only; the Double Pack Set&apos;s DON!! cards
                are not counted.
              </p>
              <SimpleTable head={["Product", "Market (US$)", "Per pack (US$)", `Cheapest in ${c.code}`, `Per pack in ${c.code}`]} rows={rows} align={["l", "r", "r", "r", "r"]} />
            </>
          ),
        },
        {
          id: "whats-inside",
          title: "What is in a Double Pack Set",
          body: (
            <>
              <p>
                Double Pack Set Vol. 13 (DP-13) holds <strong>two OP-18 booster packs</strong> and <strong>a DON!! card pack with two DON!! cards</strong> in
                designs you cannot get anywhere else, and the packaging doubles as a card case, by the store listings for DP-13. Every main set has had one: Vol.
                11 with OP-16, Vol. 12 with OP-17, and Vol. 14 is listed for OP-19 in March 2027.
              </p>
              <p>
                DON!! cards are the resource cards every deck uses. Exclusive DON!! designs are a collecting line of their own, and players who want their deck to
                match often buy Double Pack Sets for them.
              </p>
            </>
          ),
        },
        {
          id: "which",
          title: "Which should you buy?",
          body: (
            <>
              <p>
                <strong>You want the most packs for your money:</strong> usually the booster box (check the table for your market). Four players can share a box for six packs each.
              </p>
              <p>
                <strong>You want a few packs to try the set:</strong> loose packs. They cost a little more each than packs in a box, and you can stop whenever you
                like.
              </p>
              <p>
                <strong>You want the DON!! cards, or a small present:</strong> the Double Pack Set. Its case makes it a neater gift than two loose packs, and the
                DON!! cards are the reason collectors buy it.
              </p>
              <p>
                <strong>You want particular cards:</strong> buy the singles. Our <Link href="/blog/op18-chase-cards">OP-18 chase cards</Link> post lists the ones
                people open for, and every card page compares the stores that stock it.
              </p>
              <p>
                Choosing between sets rather than products? <Link href="/guides/op18-vs-op17-vs-op16-booster-box">OP-18 vs OP-17 vs OP-16 booster box</Link> compares
                the three newest boxes.
              </p>
              <Callout title="Few stores stock Double Pack Sets">
                Double Pack Sets are sold by fewer stores than boxes and packs, so the cheapest price can move a lot from day to day. Check the{" "}
                {dp ? <Link href={`/sealed/${dp.slug}`}>Double Pack Set page</Link> : "product page"} for today&apos;s stores before you buy.
              </Callout>
            </>
          ),
        },
      ],
    };
  },
};
