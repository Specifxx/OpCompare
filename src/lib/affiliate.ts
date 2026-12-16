// Affiliate / partner identifiers and outbound-link tagging, ported from
// RiftCompare's lib/affiliate.ts. The ids are PUBLIC by design (they appear in
// every outbound URL) and are the owner's existing accounts, env-overridable.
//
// ── eBay: search links everywhere, API prices from the script side only ─────
// Every eBay link built HERE is a SEARCH link, which costs no quota. eBay
// listing prices come from OP Compare's own eBay application (not RiftCompare's)
// through the daily eBay pass (scripts/ebay.ts, lib/ebay*.ts), which runs
// only in GitHub Actions. This file never calls eBay. tests/no-ebay-api.test.ts
// fails if an eBay API host or credential appears outside src/lib/ebay*.ts.
//
// ── ATTRIBUTION ──────────────────────────────────────────────────────────────
// EPN's `customid` and Impact's `sharedid` carry `oc-<market>-<source>`, so OP
// Compare's revenue is separable from RiftCompare's (`rc-…`) in both networks'
// own reports, on the same accounts.
import { dealForHost, partnerRefUrl } from "./store-partner-deals";
import { awinProgrammeFor, awinUrl, clickref } from "./awin";
import { SITE_URL } from "./site";
import type { Country } from "./country";

// One EPN campaign for every Compare site, hard-coded (owner, 2026-10-30): no
// variable overrides it; the `oc-` customid prefix tells OP Compare apart.
export const EBAY_CAMPAIGN_ID = "5339155912";
export const TCGPLAYER_IMPACT_LINK =
  process.env.TCGPLAYER_IMPACT_LINK || "https://partner.tcgplayer.com/c/7385758/1780961/21018";

interface EbayMarketIds { mkrid: string; siteid: string; customid: string; code: string }
const EBAY_MARKETS: Record<string, EbayMarketIds> = {
  "ebay.com.au": { mkrid: "705-53470-19255-0", siteid: "15", customid: "oc-au", code: "AU" },
  "ebay.com": { mkrid: "711-53200-19255-0", siteid: "0", customid: "oc-us", code: "US" },
  "ebay.co.uk": { mkrid: "710-53481-19255-0", siteid: "3", customid: "oc-uk", code: "UK" },
  "ebay.ca": { mkrid: "706-53473-19255-0", siteid: "2", customid: "oc-ca", code: "CA" },
  "ebay.es": { mkrid: "1185-53479-19255-0", siteid: "186", customid: "oc-eu", code: "ES" },
};

// Singapore has no EPN program: ebay.com.sg links reroute to ebay.com (the same
// inventory) and still report as oc-sg.
const SG_HOST = "ebay.com.sg";

function ebayMarket(hostname: string): (EbayMarketIds & { realHost: string }) | null {
  const h = hostname.replace(/^www\./i, "").toLowerCase();
  if (h === SG_HOST) return { ...EBAY_MARKETS["ebay.com"], customid: "oc-sg", realHost: "ebay.com" };
  if (EBAY_MARKETS[h]) return { ...EBAY_MARKETS[h], realHost: h };
  if (/(?:^|\.)ebay\./i.test(h)) return { ...EBAY_MARKETS["ebay.com"], realHost: "ebay.com" };
  return null;
}

const SUBID_MAX = 60;
export function affiliateSubId(...parts: (string | null | undefined)[]): string {
  const s = parts
    .filter(Boolean)
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");
  return s.slice(0, SUBID_MAX) || "oc";
}

/** Tag an eBay item/search URL with our EPN campaign (an ePN smart link). */
export function ebayAffiliateUrl(url: string, source?: string): string {
  try {
    const u = new URL(url);
    const m = ebayMarket(u.hostname);
    if (!m) return url;
    const rerouted = u.hostname.replace(/^www\./i, "").toLowerCase() !== m.realHost;
    if (rerouted) u.hostname = `www.${m.realHost}`;
    // A URL eBay built itself (the Browse API's itemAffiliateWebUrl) already
    // carries the right rotation for its marketplace: keep its mkrid/siteid and
    // add only what eBay can't know (campaign, sub-id). Not when rerouted — an
    // ebay.com.sg rotation means nothing on ebay.com (RiftCompare's rule).
    const preTagged = !rerouted && u.searchParams.get("mkevt") === "1" && !!u.searchParams.get("mkrid");
    u.searchParams.set("mkevt", "1");
    u.searchParams.set("mkcid", "1");
    if (!preTagged) {
      u.searchParams.set("mkrid", process.env[`EBAY_MKRID_${m.code}`] || m.mkrid);
      u.searchParams.set("siteid", process.env[`EBAY_SITEID_${m.code}`] || m.siteid);
    }
    u.searchParams.set("campid", EBAY_CAMPAIGN_ID);
    u.searchParams.set("toolid", "10001");
    const shape = /\/itm\//.test(u.pathname) ? "product" : /\/sch\//.test(u.pathname) ? "search" : null;
    u.searchParams.set("customid", affiliateSubId(m.customid, source, shape));
    return u.toString();
  } catch {
    return url;
  }
}

const EBAY_DOMAIN: Record<Country, string> = {
  US: "ebay.com",
  AU: "ebay.com.au",
  UK: "ebay.co.uk",
  SG: "ebay.com.sg",
  CA: "ebay.ca",
  EU: "ebay.es",
};

const EBAY_LABEL: Record<Country, string> = {
  US: "eBay",
  AU: "eBay Australia",
  UK: "eBay UK",
  SG: "eBay",
  CA: "eBay Canada",
  EU: "eBay Spain",
};

export function ebayDomain(country: Country): string {
  return EBAY_DOMAIN[country] ?? EBAY_DOMAIN.US;
}
export function ebayLabel(country: Country): string {
  return EBAY_LABEL[country] ?? EBAY_LABEL.US;
}

/**
 * The keywords for an eBay search, with "One Piece" in it exactly once. Without
 * it, "Luffy" or "Romance Dawn" alone floods results with manga and figures.
 * Commas are dropped (eBay reads them as OR inside parentheses).
 */
export function onePieceEbayQuery(query: string): string {
  const clean = query.replace(/,/g, " ").replace(/\s+/g, " ").trim();
  if (!clean) return "One Piece Card Game";
  return /\bone\s*piece\b/i.test(clean) ? clean : `One Piece ${clean}`;
}

/** A card's eBay query: name, number and the printing words sellers use. */
export function cardEbayQuery(c: { name: string; number: string | null; variant: string | null }): string {
  const v = c.variant ? ` ${c.variant.replace(/·/g, " ").replace(/\s+/g, " ")}` : "";
  return onePieceEbayQuery(`${c.name}${c.number ? ` ${c.number}` : ""}${v}`);
}

/** An affiliate-tagged eBay SEARCH on the visitor's own marketplace. Zero API cost. */
export function ebaySearchUrl(country: Country, query: string, source?: string): string {
  const url = `https://www.${ebayDomain(country)}/sch/i.html?_nkw=${encodeURIComponent(query)}`;
  return ebayAffiliateUrl(url, source);
}

/**
 * An affiliate-tagged search of eBay's own SOLD listings on the visitor's marketplace (owner, 2026-12-07). The card pages that
 * get the most views and no buy click are the dear chase cards (the Ace OP13-119 super alternate art: 181 views, 0 buy clicks in
 * the week to 6 Dec): their visitors are checking what the card is worth, and eBay's completed listings are the public record of
 * what it sold for. No API call, no price of ours: the link names what it opens and eBay shows its own figures.
 */
export function ebaySoldUrl(country: Country, query: string, source?: string): string {
  const url = `https://www.${ebayDomain(country)}/sch/i.html?_nkw=${encodeURIComponent(query)}&LH_Sold=1&LH_Complete=1`;
  return ebayAffiliateUrl(url, source);
}

/** Our own redirect to TCGplayer through Impact (src/app/out/tcgplayer/route.ts). */
export const OUT_TCGPLAYER_PATH = "/out/tcgplayer";

/** The Impact deep link to a tcgplayer.com URL: what /out/tcgplayer sends a person to. */
export function impactUrl(plainTcgplayerUrl: string, sharedId: string): string {
  return `${TCGPLAYER_IMPACT_LINK}?u=${encodeURIComponent(plainTcgplayerUrl)}&sharedid=${encodeURIComponent(sharedId)}`;
}

/**
 * Tag an outbound product link. eBay EPN → TCGplayer (Impact) → a store partner's
 * commission parameter → the store link with our utm_source.
 * `subId` is the retailer key, `loc` the page it was rendered on (path only).
 */
// Fetch TCG's referral programme (owner, 2026-12-14; Dhanish Semar's written terms the same day): one code for every site
// of ours, BCOMPARE, on the end of any Fetch page (`?invitedBy=BCOMPARE`). 50% of Fetch's fees on each new customer who
// signs up through it, for 6 months, capped at $250 a person; the portal (fetchtcg.com/affiliates/portal) counts sign-ups
// by code only, so the site and placement ride along in utm_source / utm_campaign, and our own click events
// (data-retailer "fetchtcg") split the clicks by site.
export const FETCH_INVITE_CODE = "BCOMPARE";

/** Whether the Fetch TCG row is pinned at the top with the paid rows. ON again since 2026-12-17 (owner: Fetch has earned real
 *  money, A$30.87 from 24 referrals by 16 Dec; "add the rows higher"). It was OFF from 2026-12-16 (owner: "can we not put fetch rows at the
 *  top until we actually earn some money from them?"): the row sorts by price among the stores, keeps its Ad tag, its BCOMPARE link
 *  and its buy_click (retailer "fetchtcg") so clicks stay measurable. Turn it back on only when the Fetch portal shows real earnings. */
export const FETCH_PINNED = true;

/** A Fetch TCG page with our referral code and this site's own tag. */
export function fetchAffiliateUrl(url: string, sub?: string): string {
  try {
    const u = new URL(url);
    u.searchParams.set("invitedBy", FETCH_INVITE_CODE);
    u.searchParams.set("utm_source", "opcompare.app");
    u.searchParams.set("utm_medium", "referral");
    if (sub) u.searchParams.set("utm_campaign", sub);
    return u.toString();
  } catch {
    return url;
  }
}

export function affiliateUrl(url: string | null | undefined, subId = "opcompare", loc: string = SITE_URL): string {
  if (!url) return "#";
  const page = (() => {
    try {
      return new URL(loc, SITE_URL).pathname.split("/").filter(Boolean)[0] ?? "home";
    } catch {
      return undefined;
    }
  })();
  try {
    const u = new URL(url);
    if (/(?:^|\.)ebay\./i.test(u.hostname)) return ebayAffiliateUrl(url, affiliateSubId(subId, page));
    if (TCGPLAYER_IMPACT_LINK && /(?:^|\.)tcgplayer\.com$/i.test(u.hostname)) {
      const sid = affiliateSubId("oc", subId, page);
      // Straight to the Impact deep link (owner, 2026-12-08: "focus on increasing conversion for real human traffic", "lets not
      // worry about bots for now"). The old hop through our /out/tcgplayer added a redirect for every buyer and stopped few bots.
      // /out/tcgplayer stays for links already on cached pages. DECISIONS.md, 2026-12-08.
      return impactUrl(url, sid);
    }
    if (/(?:^|\.)fetchtcg\.com$/i.test(u.hostname)) return fetchAffiliateUrl(url, affiliateSubId("oc", subId, page));
    // A store partner's commission parameter (lib/store-partner-deals.ts).
    const partner = partnerRefUrl(u);
    if (partner) return partner;
    // Every other store link says where the visitor came from (2026-10-26, as
    // RiftCompare's since 2026-10-22): our anchors are noreferrer, so without it a
    // store's analytics file our visitors under "direct", and a store deciding on
    // a partnership could not see what we send. An existing utm_source is kept.
    if (/^https?:$/.test(u.protocol) && !u.searchParams.has("utm_source")) {
      u.searchParams.set("utm_source", "opcompare");
      u.searchParams.set("utm_medium", "referral");
      u.searchParams.set("utm_campaign", page ?? "home");
    }
    // A store that accepted the family on Awin (src/lib/awin.ts): the same page through its tracked deep link.
    // Never in an email: most Awin advertisers allow email promotion only by separate approval.
    if (!page?.startsWith("email")) {
      const awin = awinUrl(u.toString(), clickref("op", page));
      if (awin) return awin;
      // The store's own product page, untouched (mobile test report, 2026-12-02, BUG-01): "View deal" opened the store's
      // checkout with the item already in the cart, which reads as unsafe on a store the visitor has never heard of. The
      // straight-to-checkout rewrite (lib/checkout-link.ts shopifyCartUrl, owner 2026-11-06) is no longer applied here; the
      // variant the import recorded stays on the URL, so the link still lands on the product page with the priced variant
      // picked. A URL that is genuinely a checkout/cart URL is labelled "Go to checkout" where it is drawn instead.
    }
    if (/^https?:$/.test(u.protocol)) return u.toString();
  } catch {
    /* not an absolute URL — leave it untouched */
  }
  return url;
}

export function outboundRel(): string {
  return "nofollow sponsored noopener noreferrer";
}

/** Is this outbound link actually monetised? Gates the per-row "Paid link" label. */
export function isPaidLink(href: string | null | undefined): boolean {
  if (!href) return false;
  try {
    const u = new URL(href, SITE_URL);
    if (u.pathname === OUT_TCGPLAYER_PATH) return Boolean(TCGPLAYER_IMPACT_LINK);
    if (/(?:^|\.)ebay\./i.test(u.hostname)) return true;
    if (/(?:^|\.)tcgplayer\.com$/i.test(u.hostname)) return Boolean(TCGPLAYER_IMPACT_LINK);
    if (/(?:^|\.)awin1\.com$/i.test(u.hostname) || awinProgrammeFor(href)) return true;
    return dealForHost(u.hostname)?.ref != null;
  } catch {
    return false;
  }
}
