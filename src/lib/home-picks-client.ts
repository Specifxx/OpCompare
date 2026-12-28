import type { HomePicks } from "./home-ads";

// One request per market per page view, shared by the home page's ads (HomeAds.tsx) and "Suggested for you" (SuggestedForYou.tsx).
const held = new Map<string, Promise<HomePicks>>();

/** The sealed products of /api/home-picks (CDN-held). Browser only. */
export function loadHomePicks(country: string): Promise<HomePicks> {
  let p = held.get(country);
  if (!p) {
    p = fetch(`/api/home-picks?c=${encodeURIComponent(country)}`)
      .then((r) => (r.ok ? (r.json() as Promise<Partial<HomePicks>>) : null))
      .then((d) => ({ tcg: d?.tcg ?? [], ebay: d?.ebay ?? [] }))
      .catch(() => ({ tcg: [], ebay: [] }));
    held.set(country, p);
  }
  return p;
}
