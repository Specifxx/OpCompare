import type { MetadataRoute } from "next";
import { PRUNE_KEPT, UNLISTED_UTILITY } from "@/lib/pruned";
import { getCatalog, getLibraryDecks, getSealedCatalog, getTopDemand } from "@/lib/data";
import { SITEMAP_STORE_PAGES, sitemapCards, sitemapSealed } from "@/lib/sitemap-core";
import { COLORS, COLOR_KEYS } from "@/lib/constants";
import { AUTHORS, POSTS, postHref } from "@/lib/blog";
import { SITE_URL } from "@/lib/site";
import { announcedUpcoming } from "@/lib/announced-sets";
import { PREORDER_PAGES, upcomingPreorderPages } from "@/lib/preorders";
import { getStoreStats } from "@/lib/data";
import { leaderSlug, RARITY_FACETS, TYPE_FACETS } from "@/lib/facets";
import { STORES } from "@/lib/stores";
import { thinCardIds, upcomingSetIds } from "@/lib/card-index";
import { withoutOffSeasonSales } from "@/lib/sale-seasons";
import { cardInGoogleCore, EARNED, leaderInGoogleCore, pathInGoogleCore, sealedInGoogleCore, setInGoogleCore } from "@/lib/google-core";
import { guidesForLeader } from "@/lib/content/catalogue-guides";
import { offeredToGoogle } from "@/lib/sitemap-rules";
import { META_PAGE_DAYS, META_PAGE_MIN, META_SOURCE } from "@/lib/meta-decks";

function metaPageEntry(decks: { source: string; createdAt: string }[]): MetadataRoute.Sitemap {
  const meta = decks.filter((d) => d.source === META_SOURCE);
  if (!meta.length) return [];
  const newest = Math.max(...meta.map((d) => Date.parse(d.createdAt)));
  const n = meta.filter((d) => Date.parse(d.createdAt) >= newest - META_PAGE_DAYS * 86_400_000).length;
  return n >= META_PAGE_MIN ? [{ url: `${SITE_URL}/decks/meta`, changeFrequency: "weekly", priority: 0.7, lastModified: new Date(newest) }] : [];
}

// Read by app/sitemap.ts (the short list for Google) and app/all-pages.xml (everything, for IndexNow). Revalidated daily; reads the same cached loaders as the pages (egress rule 1).
// Private paths (the admin area, account pages) are never listed here.
// Lists rebuilt from each day's prices. Only these carry the day's date: a card, set, shop or guide page has no recorded change
// date here, so it carries none rather than an invented "today" (lib/sitemap-rules.ts, 2026-12-25).
const DAILY_LISTS = new Set(["", "/browse", "/price-guide", "/sealed", "/movers", "/market", "/daily", "/boxing-day", "/january-sales", "/black-friday", "/cyber-monday", "/preorders", "/au", "/uk", "/ca", "/sg", "/eu"]);

/** Every address we ask some engine to read. `google`: the short list for Google (lib/google-core.ts); IndexNow sends the others all of it. */
export async function allPages(google = false): Promise<MetadataRoute.Sitemap> {
  const today = new Date().toISOString().slice(0, 10);
  return (await everyPage(google)).filter((e) => {
    const path = new URL(e.url).pathname;
    return offeredToGoogle(path, today) && (!google || pathInGoogleCore(path));
  });
}

async function everyPage(google: boolean): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const fixed = [
    "", "/browse", "/price-guide", "/graded", "/sealed", "/black-friday", "/cyber-monday", ...withoutOffSeasonSales(["/boxing-day", "/january-sales"], new Date().toISOString().slice(0, 10)), "/embed", "/market", "/market/records", "/movers", "/stores", "/sets", "/leaders", "/colors", "/cards", "/cards/all",
    "/tools/deal-finder", "/tools/box-ev", "/tools/pack-sim", "/daily", "/tools/pull-tracker", "/tools/best-basket", "/tools/rising", "/tools/demand", "/trade", "/premium", "/release-dates", "/events", "/preorders", "/eb05-preorders", "/op18-preorders", "/stores/suggest", "/advertise", "/how-we-pick-stores", "/stores/partners", "/feedback", "/blog", "/authors", "/creators", "/editorial-policy", "/about", "/methodology", "/contact", "/privacy", "/terms",
    "/tools", "/deck", "/tools/selling-fees", "/tools/should-i-grade", "/tools/is-this-a-good-price", "/singles", "/keywords", "/cards/rarity", "/alerts",
  ].filter((p) => !UNLISTED_UTILITY.has(p)).map((p) => ({ url: `${SITE_URL}${p}`, ...(DAILY_LISTS.has(p) ? { lastModified: now } : {}), changeFrequency: "daily" as const, priority: p === "" ? 1 : 0.7 }));
  // The five region homes (design track), each a market-locked copy of "/".
  const regions = ["/au", "/uk", "/ca", "/sg", "/eu"].map((p) => ({ url: `${SITE_URL}${p}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.9 }));
  fixed.push(...regions);
  // The compare landing pages: the head page and its five per-region variants.
  const compare = [
    "/compare-one-piece-card-prices",
    "/au/compare-one-piece-card-prices",
    "/uk/compare-one-piece-card-prices",
    "/ca/compare-one-piece-card-prices",
    "/sg/compare-one-piece-card-prices",
    "/eu/compare-one-piece-card-prices",
  ].map((p) => ({ url: `${SITE_URL}${p}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.8 }));
  fixed.push(...compare);
  // The pruned hubs Google already showed people (lib/pruned.ts, 2026-12-23).
  fixed.push(...PRUNE_KEPT.map((p) => ({ url: `${SITE_URL}${p}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.6 })));
  // A post carries the day it was published, never "today" on every build: Google names re-dating pages to look fresh as
  // search-engine-first (search-engine-first audit, 2026-11-19).
  const posts = POSTS.map((p) => ({ url: `${SITE_URL}${postHref(p)}`, lastModified: new Date(`${p.date}T00:00:00Z`), changeFrequency: "weekly" as const, priority: 0.8 }));
  // A build with no database yet (the very first deploy) still gets a sitemap;
  // the daily revalidation fills in the cards once the import has run.
  let data: [Awaited<ReturnType<typeof getCatalog>>, Awaited<ReturnType<typeof getSealedCatalog>>];
  try {
    data = await Promise.all([getCatalog(), getSealedCatalog()]);
  } catch {
    return [...fixed, ...posts, ...catalogueEntries(null)];
  }
  const [cat, sealed] = data;
  // The lean core (lib/sitemap-core.ts): the most searched, viewed and valuable cards
  // and upcoming sets' reveals, not every printing. getTopDemand never throws.
  const demand = await getTopDemand(30, 25);
  const demandIds = [...demand.bySearch, ...demand.byView].map((d) => d.card.id);
  const today = now.toISOString().slice(0, 10);
  const upcoming = upcomingSetIds(cat.sets, today);
  const setOf = (id: number | null) => (id == null ? null : cat.setById.get(id) ?? null);
  // Cards that have earned a visit from Google are listed whatever they cost (lib/google-core.ts).
  const earned = cat.cards.filter((c) => EARNED.has(`/card/${c.slug}`)).map((c) => c.id);
  return [
    ...fixed,
    ...posts,
    ...COLOR_KEYS.map((k) => ({ url: `${SITE_URL}/colors/${COLORS[k].slug}` })),
    ...cat.sets.filter((s) => !google || setInGoogleCore(s, today)).map((s) => ({ url: `${SITE_URL}/sets/${s.slug}` })),
    // Every automatic pre-order page (/preorders/<code>) while its set is unreleased; the dedicated ones are in `fixed`.
    ...upcomingPreorderPages(cat.sets, now.toISOString().slice(0, 10)).filter((l) => !PREORDER_PAGES[l.code]).map((l) => ({ url: `${SITE_URL}${l.href}`, changeFrequency: "daily" as const, priority: 0.8 })),
    // Sets Bandai has announced that the catalogue does not have yet (lib/announced-sets.ts).
    ...announcedUpcoming(cat.sets, today).map((a) => ({ url: `${SITE_URL}${a.href}` })),
    // Per-set pack-sim and pull-tracker pages stay live and linked from their tools, but out of the core.
    ...sitemapSealed(sealed, today).filter((s) => !google || sealedInGoogleCore(s, setOf(s.setId), today)).map((s) => ({ url: `${SITE_URL}/sealed/${s.slug}` })),
    // Thin printings are noindex (lib/card-index.ts), so never listed.
    ...sitemapCards(cat.cards, { thin: thinCardIds(cat.cards, upcoming), upcoming, demandIds: [...demandIds, ...earned] }).filter((c) => !google || cardInGoogleCore(c.slug, setOf(c.setId), today)).map((c) => ({ url: `${SITE_URL}/card/${c.slug}` })),
    ...toolsTrackEntries(cat, google, await getStoreStats().catch(() => [])),
    // Trait hubs (lib/traits.ts) are pruned from Google (lib/pruned.ts, 2026-12-03): live and linked, never listed.
    ...catalogueEntries(cat),
    ...(await deckEntries()),
  ];
}

// The public deck library (RiftCompare's sitemap-sections): /decks itself only
// once a deck is live (an empty library is noindexed too), then every live deck
// and each Leader's page. A failed read lists none rather than failing the map.
async function deckEntries(): Promise<MetadataRoute.Sitemap> {
  const decks = await getLibraryDecks().catch(() => []);
  if (!decks.length) return [];
  const leaders = new Map<string, string>();
  const perLeader = new Map<string, number>();
  for (const d of decks) {
    perLeader.set(d.leaderSlug, (perLeader.get(d.leaderSlug) ?? 0) + 1);
    if (!leaders.has(d.leaderSlug)) leaders.set(d.leaderSlug, d.createdAt);
  }
  return [
    { url: `${SITE_URL}/decks`, changeFrequency: "daily", priority: 0.7, lastModified: new Date(decks[0].createdAt) },
    // /decks/meta only with a real week behind it (lib/meta-decks.ts META_PAGE_MIN; the page is noindex below it).
    ...metaPageEntry(decks),
    // A Leader with one deck is noindex on its own page (decks/leader/[leader]), so it is not listed here either.
    ...[...leaders].filter(([slug]) => perLeader.get(slug)! >= 2).map(([slug, at]) => ({ url: `${SITE_URL}/decks/leader/${slug}`, changeFrequency: "weekly" as const, priority: 0.5, lastModified: new Date(at) })),
    ...decks.map((d) => ({ url: `${SITE_URL}/decks/${d.slug}`, changeFrequency: "weekly" as const, priority: 0.5, lastModified: new Date(d.createdAt) })),
  ];
}

// The tools track's landing pages: card facets, keywords, one page per Leader
// number and per store with stock only while SITEMAP_STORE_PAGES is on (on again since 2026-11-20).
function toolsTrackEntries(cat: Awaited<ReturnType<typeof getCatalog>>, google: boolean, stats: Awaited<ReturnType<typeof getStoreStats>>): MetadataRoute.Sitemap {
  const leaders = new Set(cat.cards.filter((c) => c.cardType === "Leader" && c.number && (!google || leaderInGoogleCore(guidesForLeader(c.number).length > 0))).map((c) => leaderSlug(c.name, c.number)));
  const stocked = new Set(stats.filter((s) => s.inStock >= 10).map((s) => s.source));
  return [
    ...RARITY_FACETS.map((f) => `/cards/rarity/${f.slug}`),
    ...TYPE_FACETS.map((f) => `/cards/type/${f.slug}`),
    ...[...leaders].map((s) => `/leaders/${s}`),
    ...(SITEMAP_STORE_PAGES ? STORES.filter((s) => stocked.has(`store:${s.key}`)).map((s) => `/stores/${s.key}`) : []),
  ].map((p) => ({ url: `${SITE_URL}${p}` }));
}

// The catalogue track's pages: the guides hub, the gallery hub, support,
// authors. The guides themselves are in `posts` through postHref. A set's
// gallery canonicalises to its set page (RiftCompare #186: the two split the
// set's searches), so it is not listed.
function catalogueEntries(_cat: Awaited<ReturnType<typeof getCatalog>> | null): MetadataRoute.Sitemap {
  return [
    "/guides",
    "/gallery",
    "/support",
    "/learn",
    ...AUTHORS.map((a) => `/authors/${a.slug}`),
  ].map((p) => ({ url: `${SITE_URL}${p}` }));
}
