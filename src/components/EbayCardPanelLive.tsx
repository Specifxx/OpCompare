"use client";

import { ebaySearchUrl, ebaySoldUrl, outboundRel } from "@/lib/affiliate";
import type { Country } from "@/lib/country";
import type { EbayPanelData } from "@/lib/listing-panel";
import { AffiliateDisclosure } from "./AffiliateDisclosure";
import { QUICK_SEARCH_LINK, QuickEbayListings, ebayListingsFor } from "./QuickAds";
import { EbayAdCarouselLive } from "./EbayAdCarouselLive";
import { EbayGradedLive } from "./EbayGradedLive";
import { EbayTabs, type EbayTab } from "./EbayTabs";

// The tabbed eBay panel (RiftCompare's EbayCardPanelLive): Listings / Graded.
// Tabs appear only for the ones with something in THIS market (a tab that opens
// onto "nothing here" advertises a section the card does not have). WHICH tab
// opens matters too: a card can have slabs in a market while every raw listing
// is graded, so Graded goes first when Listings would only show the generic
// search CTA. The Listings tab alone is used on sealed pages (no slabs).
export function EbayCardPanelLive({
  data,
  country,
  query,
  name,
  card,
  page = "card",
  rawCents = null,
  showGraded = true,
  preRelease = false,
  className,
}: {
  data: EbayPanelData;
  country: Country;
  query: string;
  name?: string;
  card?: string;
  page?: string;
  /** The card's cheapest raw price in this market (for the "N× raw" multiple). */
  rawCents?: number | null;
  showGraded?: boolean;
  preRelease?: boolean;
  className?: string;
}) {
  const gradedHere = showGraded ? data.graded.filter((g) => g.market === country) : [];
  const tiles = ebayListingsFor(data.listings, country);
  const listingsHere = tiles.length > 0;
  const listingsTab: EbayTab = {
    key: "listings",
    label: "Listings",
    // The quick view's own row of listings (owner, 2026-12-30: the item page has the quick view's format); with none here, the search.
    content: listingsHere ? (
      <QuickEbayListings
        listings={tiles}
        country={country}
        page={page}
        card={card ?? ""}
        search={
          <a href={ebaySearchUrl(country, query, `${page}-panel`)} target="_blank" rel={outboundRel()} data-retailer="ebay_search" data-page={page} data-card={card} data-surface="ebay_more" className={QUICK_SEARCH_LINK}>
            Search eBay →
          </a>
        }
      />
    ) : (
      <EbayAdCarouselLive listings={data.listings} country={country} query={query} name={name} page={page} card={card} preRelease={preRelease} bare />
    ),
  };
  const gradedTab: EbayTab | null = gradedHere.length
    ? { key: "graded", label: "Graded", count: gradedHere.length, content: <EbayGradedLive listings={gradedHere} country={country} rawCents={rawCents} card={card} page={page} /> }
    : null;
  const tabs = gradedTab ? (!listingsHere ? [gradedTab, listingsTab] : [listingsTab, gradedTab]) : [listingsTab];
  return (
    <div className={className} data-card={card}>
      <EbayTabs tabs={tabs} label="eBay listings and graded copies" />
      {/* What it actually sold for (owner, 2026-12-07): a single card's page only (showGraded). eBay's sold listings, raw and
          graded, as two tagged text links under the listings; never a price of ours. */}
      {showGraded && (
        <p className="mt-3 text-sm text-slate-400" data-sold-links>
          What did it actually sell for?{" "}
          <a
            href={ebaySoldUrl(country, query, `${page}-sold`)}
            target="_blank"
            rel={outboundRel()}
            data-retailer="ebay_sold"
            data-page={page}
            data-card={card}
            data-surface="sold"
            className="font-semibold text-brand-400 hover:underline"
          >
            See recent eBay sales →
          </a>{" "}
          <span aria-hidden="true">·</span>{" "}
          <a
            href={ebaySoldUrl(country, `${query} PSA`, `${page}-sold-graded`)}
            target="_blank"
            rel={outboundRel()}
            data-retailer="ebay_sold"
            data-page={page}
            data-card={card}
            data-surface="sold_graded"
            className="font-semibold text-brand-400 hover:underline"
          >
            Graded (PSA) sales →
          </a>{" "}
          <span className="rounded bg-ink-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">Ad</span>
        </p>
      )}
      {/* One disclosure for the whole panel: every tab is affiliate-tagged. */}
      <AffiliateDisclosure partner="ebay" tight />
    </div>
  );
}
