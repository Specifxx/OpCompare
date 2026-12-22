"use client";

import { useEffect } from "react";
import { trackEvent } from "@/lib/analytics";
import { norm } from "@/lib/search";
import { missWords } from "@/lib/visit-signals";
import { trackWhenReady } from "@/lib/track-ready";

// Funnel tracking (owner, 2026-11-23 UX review, item 24: "search queries with no results, so the next round of changes is
// driven by data"). One GA4 event per results page: search_zero (nothing found, even after the typo fix), search_fixed (a typo
// answered with the nearest name), else search_results. The normalised words only, cut to 60 characters; never anything else.
export function SearchOutcome({ query, fixedTo, results, template }: { query: string; fixedTo: string | null; results: number; template: string }) {
  useEffect(() => {
    const q = norm(query).slice(0, 60);
    if (!q) return;
    if (results === 0) {
      trackEvent("search_zero", { q, template });
      // GA4 is read by nobody: the misses also go to Vercel, for the weekly signals (2026-12-22).
      const words = missWords(query);
      if (words) trackWhenReady("search_zero", { q: words, template });
    } else if (fixedTo) trackEvent("search_fixed", { q, to: norm(fixedTo).slice(0, 60), template, results });
    else trackEvent("search_results", { q, template, results });
  }, [query, fixedTo, results, template]);
  return null;
}
