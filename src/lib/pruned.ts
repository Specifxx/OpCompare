// PRUNED FROM GOOGLE (3 Dec 2026, owner's standing rule: take the recommended option).
//
// OP Compare went from about 400 Google impressions a day to about 8 from 20 Nov 2026: shown for its own name only, with
// top pages dropped from the index without a recrawl and no manual action. That is a site-wide quality verdict, and
// 47% of the 1,337 sitemap URLs had earned no impression in 90 days (TCGEmpire maintenance task gsc-trend). These
// templates earned least: trait hubs (63 pages, 2-3 impressions a day between them), keyword pages (20, 30% earning) and
// printing facets (9, 33% earning). They stay live and linked, but noindex,follow and out of the sitemap, so Google
// judges the site on its card, leader, set, sealed, store and guide pages. Reverse by deleting this robots value and the
// sitemap filter in app/sitemap.ts (DECISIONS.md, 2026-12-03).
import type { Metadata } from "next";

export const PRUNED_ROBOTS: NonNullable<Metadata["robots"]> = { index: false, follow: true };

/** Utility and tool pages kept out of the sitemap: nothing searches for them and they read as thin. */
export const UNLISTED_UTILITY = new Set([
  "/stores/suggest", "/stores/partners", "/feedback", "/embed", "/trade", "/alerts", "/premium",
  "/tools/pull-tracker", "/tools/demand", "/daily", "/keywords", "/authors", "/support",
]);
