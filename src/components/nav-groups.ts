import { DISCORD_URL } from "@/lib/site";
import type { NavIconName } from "./NavIcon";

// The grouped site navigation — RiftCompare's nav-groups.ts in shape, group
// titles and order, with OP Compare's routes. ONE list feeds the desktop rail
// (SideNav), the phone menu (CinematicNavMenu), the ⌘K launcher
// (CommandLauncher), the rail's feature search (nav-search.ts) and the footer
// site map (FOOTER_GROUPS below), so a link is edited here once.
//
// Dropped from RiftCompare's list (wave-2 plan §3 track 1): Games (the owner:
// "drop the games"), For stores, and every Riftbound-only page (champions, the
// ban list, domains, Riftle, the Pokémon section, the Radiance hub).
//
// Some routes are built by other wave-2 tracks (tools, member,
// collection-alerts, catalogue). tests/nav-routes.test.ts checks every internal
// href against src/app and lists the ones still in flight.
export interface NavGroupLink {
  href: string;
  label: string;
  /**
   * An off-site link (Discord). Every renderer branches on it (FooterNav,
   * CinematicNavMenu, CommandLauncher, SideNav): next/link is for routes, and
   * the launcher's router.push would break on an https:// URL.
   */
  external?: boolean;
  keywords?: string[];
  hideInFooter?: boolean;
}

export interface NavGroup {
  title: string;
  icon?: NavIconName;
  links: NavGroupLink[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Prices",
    icon: "prices",
    links: [
      { href: "/browse", label: "Card Database", keywords: ["cards", "search", "find", "lookup", "compare prices", "database", "singles"] },
      { href: "/price-guide", label: "Price Guide", keywords: ["price list", "price guide", "card values", "all prices", "value"] },
      { href: "/graded", label: "Graded card prices", keywords: ["graded", "psa", "psa 10", "bgs", "cgc", "slab", "graded price"] },
      // Every upcoming set's pre-order page (app/preorders, lib/preorders.ts), the family's most visited kind of page. The hub
      // lists whatever is unreleased, so this link never needs swapping when a set comes out (2026-11-02).
      { href: "/preorders", label: "Pre-orders", keywords: ["preorder", "pre-order", "op18", "op19", "dominance of god", "next set", "booster box preorder", "upcoming"] },
      { href: "/sealed", label: "Sealed Products", keywords: ["booster box", "packs", "boxes", "starter deck", "cases", "sealed", "double pack"] },
      { href: "/market", label: "Market Index", keywords: ["index", "market", "chart", "trend", "how is the market"] },
      { href: "/market/records", label: "Price records", keywords: ["records", "all time high", "most expensive ever", "highs", "lows"] },
      { href: "/movers", label: "Weekly Movers", keywords: ["movers", "risers", "fallers", "gainers", "drops", "trending", "biggest movers"] },
      { href: "/black-friday", label: "Black Friday", keywords: ["black friday", "black friday deals", "holiday sale"] },
      { href: "/cyber-monday", label: "Cyber Monday", keywords: ["cyber monday", "cyber monday deals", "cyber week", "online sale"] },
      { href: "/embed", label: "Free price widgets", keywords: ["embed", "widget", "iframe", "badge", "for creators"] },
      { href: "/stores", label: "Stores we track", keywords: ["stores", "shops", "retailers", "which stores"] },
    ],
  },
  {
    title: "Guides & News",
    icon: "news",
    links: [
      { href: "/guides", label: "Guides", keywords: ["guides", "how to", "tutorials", "explainers", "rarities", "where to buy"] },
      { href: "/blog", label: "Blog", keywords: ["blog", "news", "articles", "posts", "updates", "announcements", "analysis"] },
      { href: "/events", label: "Events near you", keywords: ["events", "tournament", "tournaments", "locals", "store championship", "treasure cup", "regionals", "near me"] },
      { href: "/giveaway", label: "Giveaway", keywords: ["giveaway", "free", "win", "raffle", "prize", "contest", "op-18", "booster pack"] },
      { href: "/forum", label: "Community forum", keywords: ["forum", "community", "discussion", "talk", "questions"] },
      { href: "/keywords", label: "Keywords glossary", keywords: ["keywords", "glossary", "mechanics", "rules", "rush", "blocker", "banish", "trigger", "double attack", "on play", "what does"] },
      { href: "/authors", label: "Who writes this", keywords: ["authors", "team", "byline", "who writes"] },
      { href: "/editorial-policy", label: "Editorial policy", keywords: ["editorial", "policy", "standards", "corrections"] },
    ],
  },
  {
    title: "The card database",
    icon: "browse",
    links: [
      { href: "/sets", label: "Sets & card lists", keywords: ["sets", "set list", "card list", "romance dawn", "op01", "eb01", "booster", "extra booster"] },
      { href: "/leaders", label: "Leaders", keywords: ["leaders", "leader cards", "by leader"] },
      { href: "/colors", label: "Colours", keywords: ["colors", "colours", "red", "green", "blue", "purple", "black", "yellow"] },
      { href: "/cards", label: "By type & rarity", keywords: ["type", "rarity", "printing", "parallel", "manga", "sp", "treasure rare", "secret rare", "alt art", "don"] },
      { href: "/cards/all", label: "Every card (A-Z)", keywords: ["all cards", "every card", "full list", "complete list", "card index", "a-z", "list of all one piece cards"] },
      { href: "/gallery", label: "Card gallery", keywords: ["gallery", "card gallery", "full art", "browse art", "card images"] },
      { href: "/release-dates", label: "Release dates", keywords: ["release date", "release dates", "countdown", "when", "next set", "upcoming", "when does the next set come out"] },
      { href: "/singles", label: "Buy singles", keywords: ["singles", "buy singles", "cheapest single"] },
    ],
  },
  {
    title: "Decks",
    icon: "decks",
    links: [
      { href: "/deck", label: "Deck Builder & Pricer", keywords: ["build a deck", "deck price", "deck cost", "decklist", "decks", "bulk", "bulk pricer", "price a list", "paste a list", "bulk price checker"] },
      { href: "/decks", label: "Deck Library", keywords: ["decks", "decklists", "one piece decks", "published decks", "budget decks", "leader decks"] },
    ],
  },
  {
    title: "Deals & value",
    icon: "deals",
    links: [
      { href: "/tools/deal-finder", label: "Deal Finder", keywords: ["deals", "bargains", "cheapest", "savings", "arbitrage", "flip", "flipping", "resale", "underpriced", "undervalued", "best value"] },
      { href: "/tools/rising", label: "Rising Cards", keywords: ["rising", "hot", "momentum", "spiking", "going up"] },
      { href: "/tools/best-basket", label: "Best Basket", keywords: ["basket", "cart", "multi card", "cheapest combination", "one order", "shipping", "buy list"] },
      { href: "/tools/demand", label: "Demand Finder", keywords: ["demand", "most viewed", "most searched", "popular cards", "what players are searching for", "search trends"] },
      { href: "/tools/pack-sim", label: "Pack Simulator", keywords: ["pack simulator", "pack opening", "open packs", "booster box simulator", "rip packs", "pack opener"] },
      { href: "/daily", label: "Daily Price Duel", keywords: ["daily game", "price game", "guess the price", "higher or lower", "which is worth more", "puzzle", "wordle"] },
      { href: "/tools/pull-tracker", label: "Pull Tracker", keywords: ["pull tracker", "what is my box worth", "box opening value", "my pulls", "log pulls"] },
      { href: "/tools/box-ev", label: "Box EV Calc", keywords: ["ev", "expected value", "is a box worth it", "booster box value", "box ev", "box value"] },
      { href: "/trade", label: "Trade Calculator", keywords: ["trade", "swap", "fair trade", "is this trade fair"] },
      { href: "/tools/is-this-a-good-price", label: "Is This a Good Price?", keywords: ["good price", "price check", "paste link", "is it a good deal", "store link"] },
      { href: "/tools/should-i-grade", label: "Should I Grade?", keywords: ["grade", "grading", "psa", "psa 10", "is it worth grading", "slab", "bgs", "cgc"] },
      { href: "/tools/selling-fees", label: "Selling Fee Calc", keywords: ["tcgplayer fees", "ebay fees", "selling fees", "net proceeds", "marketplace commission", "payout"] },
      { href: "/tools", label: "All Tools", keywords: ["tools", "calculators", "utilities"] },
    ],
  },
  {
    title: "Your collection",
    icon: "collection",
    links: [
      { href: "/watching", label: "My Watchlist", keywords: ["watchlist", "watching", "saved", "favourites", "favorites", "tracked cards"] },
      { href: "/portfolio", label: "My Binder", keywords: ["collection", "my cards", "holdings", "portfolio", "binder", "what is mine worth"] },
      { href: "/portfolio/sets", label: "Set checklist", keywords: ["set checklist", "master set", "completion", "missing cards", "set progress"] },
      { href: "/dashboard", label: "Dashboard", keywords: ["dashboard", "my account", "overview", "plus", "premium dashboard"] },
      { href: "/alerts", label: "Price Alerts", keywords: ["alerts", "price alerts", "notify me", "notifications", "price drop"] },
      { href: "/premium", label: "Premium", keywords: ["premium", "plus", "upgrade", "subscription", "pro", "plans", "pricing"] },
    ],
  },
  {
    title: "Help",
    icon: "help",
    links: [
      { href: "/support", label: "Support", keywords: ["support", "help", "faq", "problem", "issue", "something is broken", "billing"] },
      { href: "/contact", label: "Contact & feedback", keywords: ["contact", "email", "get in touch", "reach us"] },
      { href: "/feedback", label: "Suggest a feature", keywords: ["feedback", "suggest", "idea", "feature request"] },
      { href: "/stores/suggest", label: "List your store", keywords: ["suggest a store", "add a store", "missing store", "list my store", "list your store", "get listed"] },
      { href: "/how-we-pick-stores", label: "How we pick stores", keywords: ["scam", "fake store", "trusted stores", "report a store", "how we pick stores", "vetting"] },
      { href: "/methodology", label: "Methodology", keywords: ["methodology", "how we compare", "condition", "fx", "currency", "ranking"] },
      { href: "/about", label: "About OP Compare", keywords: ["about", "who we are", "op compare", "compare"] },
      { href: "/privacy", label: "Privacy policy", keywords: ["privacy", "privacy policy", "cookies", "personal data", "gdpr", "data protection"], hideInFooter: true },
      { href: "/terms", label: "Terms of service", keywords: ["terms", "terms of service", "terms of use", "tos", "conditions"], hideInFooter: true },
      ...(DISCORD_URL ? [{ href: DISCORD_URL, label: "Join our Discord", keywords: ["discord", "community", "chat", "server"], external: true }] : []),
    ],
  },
];

// THE RAIL AND THE PHONE MENU SHOW ONLY THIS (owner, 2026-10-28: "too much
// going on the sidebar … make it more minimalistic, so it's literally just
// price comparison", guides and blog "to the very bottom"). Sixteen links (fourteen until the 2026-11-09 nav audit added leaders and colours; the test caps it at 16),
// every one already in NAV_GROUPS above, which stays the full index: the ⌘K
// launcher, the phone menu's search, the footer site map and /llms.txt still
// reach every tool, so nothing was deleted, only taken off the permanent rail.
export const RAIL_GROUPS: NavGroup[] = [
  {
    title: "Compare prices",
    icon: "prices",
    links: [
      { href: "/browse", label: "Card prices" },
      { href: "/sealed", label: "Sealed products" },
      { href: "/price-guide", label: "Price guide" },
      // The three ways a One Piece player looks cards up: set, leader, colour. Each is a
      // price browse, so they belong on a price-only rail (2026-11-09 nav audit).
      { href: "/sets", label: "Prices by set" },
      { href: "/leaders", label: "Prices by leader" },
      { href: "/colors", label: "Prices by colour" },
      { href: "/graded", label: "Graded card prices" },
      { href: "/deck", label: "Price a decklist" },
    ],
  },
  {
    title: "Market",
    icon: "deals",
    links: [
      { href: "/movers", label: "Weekly movers" },
      { href: "/tools/deal-finder", label: "Deal Finder" },
      { href: "/stores", label: "Stores we track" },
    ],
  },
  {
    title: "Your account",
    icon: "collection",
    links: [
      { href: "/watching", label: "My Watchlist" },
      { href: "/alerts", label: "Price Alerts" },
      { href: "/portfolio", label: "My Binder" },
    ],
  },
  {
    title: "Guides & News",
    icon: "news",
    links: [
      { href: "/guides", label: "Guides" },
      { href: "/blog", label: "Blog" },
      { href: "/learn", label: "How to play" },
      { href: "/gallery", label: "Card gallery" },
    ],
  },
];

// The header's text links (RiftCompare keeps this export; its Navbar hard-codes
// the same links in its own markup).
// The header's dropdown menus (HeaderMegaMenu.tsx, from 1440px; owner 2026-11-09). Picked BY HREF from NAV_GROUPS with the
// link's own label, so header, rail, phone menu and launcher agree; a href that leaves NAV_GROUPS throws at import
// (tests/header-menus.test.ts). Price browses only (the 2026-10-28 minimal rule). 7 top-level items in the header row.
export interface HeaderMenu {
  label: string;
  /** Where a click on the label goes: the section's own page (owner, 2026-11-23). A NAV_GROUPS page. */
  href: string;
  columns: { title: string; links: { href: string; label: string }[] }[];
}
const ALL_NAV_LINKS = NAV_GROUPS.flatMap((g) => g.links);
function pick(...hrefs: string[]): { href: string; label: string }[] {
  return hrefs.map((href) => {
    const l = ALL_NAV_LINKS.find((x) => x.href === href);
    if (!l) throw new Error(`HEADER_MENUS: ${href} is not in NAV_GROUPS`);
    return { href: l.href, label: l.label };
  });
}
export const HEADER_MENUS: HeaderMenu[] = [
  {
    label: "Singles",
    href: "/browse",
    columns: [
      { title: "Browse cards by", links: pick("/sets", "/leaders", "/colors", "/cards") },
      { title: "Find a card", links: pick("/browse", "/price-guide", "/graded") },
    ],
  },
  {
    label: "Sealed",
    href: "/sealed",
    columns: [{ title: "Boxes & packs", links: pick("/sealed", "/preorders", "/release-dates") }],
  },
  {
    label: "Market",
    href: "/market",
    columns: [
      { title: "Prices", links: pick("/market", "/market/records", "/movers") },
      { title: "Deals", links: pick("/tools/deal-finder", "/stores") },
    ],
  },
];

export const PRIMARY_NAV: { href: string; label: string }[] = [
  { href: "/browse", label: "Cards" },
  { href: "/sealed", label: "Sealed" },
  { href: "/market", label: "Index" },
  { href: "/blog", label: "Blog" },
];

const byTitle = Object.fromEntries(NAV_GROUPS.map((g) => [g.title, g.links.filter((l) => !l.hideInFooter)]));

// The footer site map: RiftCompare's four columns, re-bucketed from the groups
// above (its third column drops "& games" with the games). Since 2026-11-19 (core-update quality pass, "Fewer links on
// every page") each column keeps only the pages a visitor most often wants (FOOTER_KEEP, ~20 links, was ~54); the header
// menus and the hubs reach the rest.
const FOOTER_KEEP = new Set([
  "/browse", "/price-guide", "/sealed", "/market", "/movers", "/preorders",
  "/sets", "/leaders", "/cards", "/release-dates",
  "/tools/deal-finder", "/tools/best-basket", "/tools", "/decks",
  "/guides", "/blog", "/events", "/about", "/methodology", "/how-we-pick-stores", "/contact",
]);
const keep = (links: NavGroup["links"]) => links.filter((l) => FOOTER_KEEP.has(l.href));
export const FOOTER_GROUPS: NavGroup[] = [
  {
    title: "Shop",
    links: keep([...(byTitle["Prices"] ?? [])]),
  },
  {
    title: "Cards & collection",
    links: keep([...(byTitle["The card database"] ?? []), ...(byTitle["Your collection"] ?? [])]),
  },
  {
    title: "Tools & decks",
    links: keep([...(byTitle["Deals & value"] ?? []), ...(byTitle["Decks"] ?? [])]),
  },
  {
    title: "Learn & help",
    links: keep([...(byTitle["Guides & News"] ?? []), ...(byTitle["Help"] ?? [])]),
  },
];
