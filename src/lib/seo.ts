// Region-home SEO helpers — RiftCompare's lib/seo.ts, the parts OP Compare
// uses: the six region-home paths, their reciprocal hreflang map and the home
// titles/descriptions. Pure (no next/headers), so client code may import
// REGION_HOME_PATH.
import { SITE_URL } from "./site";
import { COUNTRIES, type Country } from "./country";

// The blog posts that answer "where do I buy One Piece cards in <market>"
// best, linked from each region home's "Buying One Piece cards in <place>"
// block. OP Compare has one where-to-buy guide and one cheaper-abroad guide
// covering every market, so each market points at the same pair.
export const COUNTRY_GUIDE_SLUGS: Record<Country, string> = {
  US: "where-to-buy-one-piece-cards",
  UK: "where-to-buy-one-piece-cards",
  AU: "where-to-buy-one-piece-cards",
  CA: "where-to-buy-one-piece-cards",
  SG: "where-to-buy-one-piece-cards",
  EU: "where-to-buy-one-piece-cards",
};
export const CHEAPER_ABROAD_SLUG = "are-one-piece-cards-cheaper-abroad";

// BCP 47 tags per market. EU is not a country, so it fans out to the eurozone's
// largest English-reading audiences (RiftCompare's EU_HREFLANG_COUNTRIES).
const HREFLANG: Record<Country, string> = {
  US: "en-US",
  UK: "en-GB",
  AU: "en-AU",
  CA: "en-CA",
  SG: "en-SG",
  EU: "en",
};
export const EU_HREFLANG_COUNTRIES = ["IE", "DE", "FR", "NL", "BE", "ES", "IT", "AT", "PL", "SE", "DK", "FI", "PT"] as const;

function hreflangTags(country: Country): string[] {
  if (country === "EU") return EU_HREFLANG_COUNTRIES.map((c) => `en-${c}`);
  if (country === "US") return ["en-US", "en"];
  return [HREFLANG[country]];
}

// The six region homes: "/" is the US (and x-default); the others lock their
// hero to one market. CountryHeroToggle routes here; CountryProvider sends a
// visitor with a stored market to their own region home.
export const REGION_HOME_PATH: Record<Country, string> = {
  US: "/",
  UK: "/uk",
  AU: "/au",
  CA: "/ca",
  SG: "/sg",
  EU: "/eu",
};

/** Reciprocal hreflang for every region home, "/" as x-default. */
export function regionHomeHreflang(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const [country, path] of Object.entries(REGION_HOME_PATH) as [Country, string][]) {
    for (const tag of hreflangTags(country)) map[tag] = `${SITE_URL}${path === "/" ? "" : path}`;
  }
  map["x-default"] = SITE_URL;
  return map;
}

const TITLE_PLACE: Record<Exclude<Country, "US">, string> = {
  AU: "Australia",
  UK: "UK",
  SG: "Singapore",
  CA: "Canada",
  EU: "Europe",
};

// Google truncates near 60 characters: the first candidate that fits wins.
const TITLE_MAX = 60;
const firstFit = (candidates: string[]) => candidates.find((t) => t.length <= TITLE_MAX) ?? candidates[candidates.length - 1];

// eBay is named in the home copy only while its Browse API is switched on
// (`ebayLive`, from getSiteStats): until then eBay is a search link, not a
// price we compare, and the title must not claim otherwise.
export function homeTitle(liveStores: number | null | undefined, ebayLive = false): string {
  const n = liveStores && liveStores > 0 ? liveStores : null;
  const e = ebayLive ? " + eBay" : "";
  return firstFit([
    ...(n ? [`One Piece Card Prices: Live Price Guide, ${n} Stores${e}`, `One Piece Card Prices: ${n} Stores${e}, Updated Daily`] : []),
    `One Piece Card Prices: Live Price Guide, Stores${e}`,
  ]);
}

export function regionHomeTitle(region: Exclude<Country, "US">, liveStores: number | null | undefined): string {
  const n = liveStores && liveStores > 0 ? liveStores : null;
  const place = TITLE_PLACE[region];
  return firstFit([
    ...(n ? [`One Piece Card Prices ${place}: Compare ${n} ${region} Stores`] : []),
    `One Piece Card Prices ${place}: Compare ${region} Stores`,
    `One Piece Card Prices ${place}`,
  ]);
}

export function homeDescription(cards: number | null | undefined, liveStores: number | null | undefined, ebayLive = false): string {
  const c = cards && cards > 0 ? `${cards.toLocaleString("en-US")} cards` : "every card";
  const s = liveStores && liveStores > 0 ? `${liveStores} stores in six markets` : "tracked stores in six markets";
  return `Compare One Piece Card Game prices for ${c} across ${s}${ebayLive ? " + eBay" : ""}, cheapest first, in your currency. Updated twice a day.`;
}

export function regionHomeDescription(region: Exclude<Country, "US">, cards: number | null | undefined, liveStores: number | null | undefined): string {
  const info = COUNTRIES[region];
  const c = cards && cards > 0 ? `${cards.toLocaleString("en-US")} cards` : "every card";
  const s = liveStores && liveStores > 0 ? `${liveStores} ${info.adjective} stores` : `tracked ${info.adjective} stores`;
  return `Compare One Piece Card Game prices in ${info.place}: ${c} across ${s} in ${info.currency}, cheapest first. Updated twice a day.`;
}

export function homeSocialTitle(liveStores: number | null | undefined, ebayLive = false): string {
  const n = liveStores && liveStores > 0 ? liveStores : null;
  return n ? `OP Compare: One Piece Card Game prices across ${n} stores${ebayLive ? " + eBay" : ""}` : "OP Compare: One Piece Card Game prices, compared";
}

export function homeSocialDescription(liveStores: number | null | undefined, ebayLive = false): string {
  const s = liveStores && liveStores > 0 ? `${liveStores} stores in six markets` : "the stores we track in six markets";
  return `Compare One Piece Card Game card and sealed prices across ${s}${ebayLive ? " and eBay" : ""}, cheapest first.`;
}

// ── Compare landing pages ──────────────────────────────────────────────
// One URL per market. US is region-less (this site has no /us route and no
// [region] dynamic route); the head page is the canonical / x-default.
export const COMPARE_PATH: Record<Country, string> = {
  US: "/compare-one-piece-card-prices",
  AU: "/au/compare-one-piece-card-prices",
  UK: "/uk/compare-one-piece-card-prices",
  CA: "/ca/compare-one-piece-card-prices",
  SG: "/sg/compare-one-piece-card-prices",
  EU: "/eu/compare-one-piece-card-prices",
};

/** Reciprocal hreflang for every compare page, head page as x-default. */
export function compareHreflang(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const [country, path] of Object.entries(COMPARE_PATH) as [Country, string][]) {
    for (const tag of hreflangTags(country)) map[tag] = `${SITE_URL}${path}`;
  }
  map["x-default"] = `${SITE_URL}${COMPARE_PATH.US}`;
  return map;
}

export function compareTitle(country: Country, liveStores: number | null | undefined): string {
  const n = liveStores && liveStores > 0 ? liveStores : null;
  const place = country === "US" ? null : TITLE_PLACE[country as Exclude<Country, "US">];
  return firstFit([
    ...(n && place ? [`Compare One Piece Card Prices in ${place}: ${n} Stores`] : []),
    ...(n ? [`Compare One Piece Card Prices: ${n} Stores`] : []),
    ...(place ? [`Compare One Piece Card Prices in ${place}`] : []),
    "Compare One Piece Card Prices",
  ]);
}

export function compareDescription(country: Country, cards: number | null | undefined, liveStores: number | null | undefined): string {
  const info = COUNTRIES[country];
  const c = cards && cards > 0 ? `${cards.toLocaleString("en-US")} cards` : "every card";
  if (country === "US") {
    return `Compare One Piece Card Game prices for ${c} across stores in six markets, cheapest first by delivered total. Singles and sealed, updated twice a day.`;
  }
  const s = liveStores && liveStores > 0 ? `${liveStores} ${info.adjective} stores` : "tracked stores";
  return `Compare One Piece Card Game prices in ${info.place}: ${c} across ${s}, cheapest first. Updated twice a day.`;
}
