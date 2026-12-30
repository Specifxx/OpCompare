// What the plan page, the Premium menu and the Gold tools say on THIS site (lib/plan-tiers.ts holds what every site shares).
// Numbers come from the constants the code enforces (lib/tier-limits.ts), never typed here.
import type { CompareGroup, PlanFeature } from "./plan-tiers";
import { DECK_WATCH_LIMIT, FREE_DEAL_ROWS, FREE_DEMAND_ROWS, FREE_PORTFOLIO_LIMIT, FREE_RISING_ROWS, FREE_WATCHLIST_LIMIT } from "./tier-limits";

export const PLAN_SITE = {
  key: "opcompare",
  name: "OP Compare",
  headline: "Know when to buy, and when to wait",
  subline: "Price alerts, full price history and buying plans for the One Piece Card Game, built from the real prices of independent stores.",
  plansHref: "/premium",
  toolHref: (id: string, _region?: string) => `/premium/${id}`,
  dataUrl: (market: string) => `/api/gold/${market}`,
  /** Links here are the same in every market: the browser picks the prices. */
  itemHref: (href: string, _region?: string) => href,
  kinds: ["single", "sealed"] as const,
  silver: [
    { name: "Full Price History", line: "Every price we have on record, not just the last 7 days", icon: "chart", href: "" },
    { name: "Deal Finder", line: `Every deal below market, not just the top ${FREE_DEAL_ROWS}`, icon: "tag", href: "/tools/deal-finder" },
    { name: "Best Basket", line: "The cheapest delivered order for a whole list", icon: "basket", href: "/tools/best-basket" },
    { name: "Price Alerts", line: "Told when a card or box hits your price", icon: "bell", href: "/watching" },
    { name: "Rising Cards", line: "The full list of cards on the way up", icon: "chart", href: "/tools/rising" },
    { name: "Demand Finder", line: "What players are searching for this week", icon: "search", href: "/tools/demand" },
    { name: "Set Checklist", line: "What a set still needs, and where to buy it", icon: "list", href: "/portfolio/sets" },
  ] satisfies PlanFeature[] as PlanFeature[],
  bullets: {
    bronze: ["Compare prices at every store", `Watch ${FREE_WATCHLIST_LIMIT} cards for new lows`, `Track ${FREE_PORTFOLIO_LIMIT} cards in your binder`, "Top rows of every Premium tool"],
    silver: ["Full price history on every card", "Unlimited price and restock alerts", "Best Basket: the cheapest delivered order", "Every deal and rising card in full", "No binder or watchlist limit", "No pop-up ads"],
    gold: ["Everything in Silver", "Every price move, by day, week or month", "What is selling out, and what is at its lowest", "Stores priced well below the rest", "CSV download of every list"],
    diamond: ["Everything in Gold", "Your prices ranked against every rival", "Stock Gaps: what you should be selling", "Refreshed after every price import"],
  },
  compare: [
    {
      title: "Prices and alerts",
      rows: [
        { name: "Compare prices at every store", cells: [true, true, true, true] },
        { name: "Price history", cells: ["7 days", "Full", "Full", "Full"] },
        { name: "Watchlist with new-low alerts", cells: [`${FREE_WATCHLIST_LIMIT} cards`, "Unlimited", "Unlimited", "Unlimited"] },
        { name: "Alerts at your own price", cells: [false, "Unlimited", "Unlimited", "Unlimited"] },
        { name: "Sealed restock alerts", cells: [false, "Unlimited", "Unlimited", "Unlimited"] },
        { name: "Deck price watch", cells: [false, `${DECK_WATCH_LIMIT} decks`, `${DECK_WATCH_LIMIT} decks`, `${DECK_WATCH_LIMIT} decks`] },
        { name: "No pop-up ads", cells: [false, true, true, true] },
      ],
    },
    {
      title: "Buying and tracking",
      rows: [
        { name: "Best Basket store-by-store plan", cells: [false, true, true, true] },
        { name: "Finish a set, store by store", cells: [false, true, true, true] },
        { name: "Deal Finder", cells: [`Top ${FREE_DEAL_ROWS}`, true, true, true] },
        { name: "Rising Cards", cells: [`Top ${FREE_RISING_ROWS}`, true, true, true] },
        { name: "Demand Finder", cells: [`Top ${FREE_DEMAND_ROWS}`, true, true, true] },
        { name: "Portfolio and set checklist", cells: [`${FREE_PORTFOLIO_LIMIT} cards`, "Unlimited", "Unlimited", "Unlimited"] },
      ],
    },
  ] as CompareGroup[],
};
