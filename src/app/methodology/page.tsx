import type { Metadata } from "next";
import Link from "next/link";
import { StaticPage } from "@/components/StaticPage";
import { getSiteStats } from "@/lib/data";
import { USD_TO } from "@/lib/fx";
import { pageOg } from "@/lib/og/meta";

export const metadata: Metadata = {
  title: "How We Compare One Piece Card Prices",
  description:
    "Where OP Compare's prices come from, how listings are matched to printings, how markets and currencies work, and what the reference prices mean.",
  alternates: { canonical: "/methodology" },
  openGraph: pageOg("/methodology"),
};

export default async function Methodology() {
  // eBay copy follows the data: until the eBay pass has run, the page reads as before it existed.
  const ebayLive = (await getSiteStats().catch(() => null))?.ebayLive ?? false;
  return (
    <StaticPage title="How we compare prices" crumb="Methodology">
      <h2>Where prices come from</h2>
      <ul>
        <li>
          <strong>Stores.</strong> The public product listings of every store on{" "}
          <Link href="/stores">our stores page</Link>, read at 07:00 and 19:00
          UTC, in each store&apos;s own market and currency.
        </li>
        <li>
          <strong>TCGplayer.</strong> Its catalogue (every printing, set and
          card detail) and two prices per printing: the cheapest listing, shown
          as a US offer, and the market price, shown everywhere as a reference.
          Read daily from TCGCSV&apos;s public mirror of TCGplayer&apos;s data.
        </li>
        <li>
          <strong>Fetch TCG.</strong> The listing feed of{" "}
          <a href="https://www.fetchtcg.com/">Fetch TCG</a>, the Australian and
          New Zealand card marketplace, used with Fetch&apos;s permission. In
          Australia a card Fetch lists shows its price as a row marked Ad, in
          price order among the stores, linked to that listing on Fetch: Fetch pays us a
          referral fee when someone new signs up through our link. The fee
          never moves the row up or decides which price is cheapest.
        </li>
        {ebayLive ? (
          <li>
            <strong>eBay.</strong> Once a day we search eBay (US, UK, Australia,
            Spain for EU, and Canada for sealed) for cards worth US$20 or more on
            TCGplayer (US$40 in the EU) and sealed products worth US$20 or more,
            never anything cheaper. Sealed products come first, the ones visitors
            open most first; cards get the searches left over, since every card
            already has TCGplayer's and the stores' prices. The ones visitors search for and open most,
            and cards of US$100 and up, are refreshed every two days; the rest every
            three days, most overdue first, within a fixed daily budget of searches. Products visitors
            click to buy come first of all, and a search that found nothing waits a week before we try
            it again. We show the
            cheapest matching Buy It Now listing as an asking price, never
            re-ranked: it sits in the first rows of the table with the other marketplace, like a store row. Canadian card rows
            are the US listing, shipped from the US. A listing counts only when
            its seller says it is the English version, in eBay&apos;s language
            field or in the title: Japanese and Chinese copies cost less and
            often do not say so. Every market also gets a
            search link to its own eBay. We are an eBay Partner Network affiliate.
          </li>
        ) : (
          <li>
            <strong>eBay.</strong> A search of your own eBay for the card — we
            build the search link, and never show an eBay price we have not seen.
          </li>
        )}
      </ul>
      <h2>Matching a listing to a printing</h2>
      <p>
        One card number can be several printings worth very different amounts —
        OP01-120 Shanks is a standard print, a Parallel and a Manga art. A store
        listing is matched only when exactly one printing fits it: the card
        number (or TCGplayer&apos;s exact name and set), the card&apos;s name,
        and the printing words in the title (Parallel, alternate art, Manga, SP,
        Treasure Rare, special foils, event stamps such as Pre-Release or
        Release Event). Anything ambiguous is left out. Graded slabs, playsets,
        lots, live breaks and non-English cards are never matched.
      </p>
      <p>
        A matched listing far under or far over the printing&apos;s TCGplayer
        market price is dropped as a probable mismatch, not shown as a deal.
      </p>
      <h2>Ranking</h2>
      <p>
        eBay and TCGplayer, our affiliate partners, are shown first in every
        price comparison, marked as paid links, whatever their price:
        the cheapest listing of each in your market, or an eBay search and
        (outside the US) TCGplayer&apos;s market price as a labelled reference
        when we have none. Each row&apos;s number is its rank by price, a pinned
        row that costs more says by how much, and &ldquo;Cheapest&rdquo; stays on
        the cheapest. The stores under them are ranked cheapest first by item
        price. Postage is added at each
        store&apos;s checkout and is not included
        {ebayLive ? (
          <>
            ; an eBay row shows the postage eBay states, and says &ldquo;postage
            at checkout&rdquo; when it doesn&apos;t
          </>
        ) : null}
        . A listing&apos;s condition is
        the best condition the store has in stock (Near Mint first). Sold-out
        listings are folded below the comparison and never set a headline price.
        On the pre-order pages, each product shows eBay&apos;s and
        TCGplayer&apos;s cheapest listing first, in a labelled
        &ldquo;Marketplaces&rdquo; block that is not numbered and never counted
        as a store; the stores under it are ranked cheapest first by item price,
        and the product&apos;s headline price is the cheapest open offer from
        anyone.
      </p>
      <h2>What we do not track</h2>
      <ul>
        <li>Graded slabs, playsets, lots, live breaks, proxies and non-English cards.</li>
        <li>Prices in a currency other than the market&apos;s own: a market compares only stores that charge in its currency, and nothing is converted for ranking.</li>
        <li>Postage inside a price: each row's big price is the delivered total (item price plus postage where known), and the stores are ranked by that total.</li>
        <li>Individual eBay sellers. We show listings, not sellers, so check a seller&apos;s feedback before you buy.</li>
        <li>Stores that have not been read recently: a listing older than the import window is shown as sold out, never as a price.</li>
      </ul>
      <h2>How the site earns</h2>
      <p>
        Links to eBay and TCGplayer (and some partner stores and Amazon) are affiliate links, marked as paid links:
        if you buy through one we may earn a commission at no extra cost to you. Stores do not pay to be listed or to rank, and a
        commission never changes the order of the stores. A store we already list can buy the Store spotlight, a box labelled Ad under the price table; it never changes the order of the stores and is never called the cheapest. The people behind the site are on{" "}
        <Link href="/authors">Who writes OP Compare</Link>, and the rules for guides are in the{" "}
        <Link href="/editorial-policy">editorial policy</Link>.
      </p>
      <h2>Markets and currency</h2>
      <p>
        Each market shows its own stores in its own currency: US$, A$, £, S$, C$
        and € (eurozone stores are one market). The only conversions are
        reference prices — TCGplayer&apos;s market price shown in another
        currency is marked “≈” and uses indicative rates (US$1 = A${USD_TO.AUD},
        £{USD_TO.GBP}, S$
        {USD_TO.SGD}, C${USD_TO.CAD}, €{USD_TO.EUR}). A reference is never a
        price you can buy at.
      </p>
      <h2>History, movers and the index</h2>
      <p>
        Every printing&apos;s TCGplayer market price and cheapest US listing are
        recorded once a day. Weekly moves compare a card with itself about seven
        days earlier; the <Link href="/market">OP Compare Index</Link> chains
        day-to-day changes across every single worth US$1 or more.
      </p>
      <p>
        The whole history is open data: every day&apos;s prices, each
        product&apos;s series and the index are published as JSON files in{" "}
        <a
          href="https://github.com/Specifxx/OpCompare/tree/data/history"
          rel="noopener"
        >
          our GitHub repository
        </a>
        , updated with every import.
      </p>
    </StaticPage>
  );
}
