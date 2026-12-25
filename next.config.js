/** @type {import('next').NextConfig} */
const CDN_CACHE = "public, s-maxage=21600, stale-while-revalidate=86400";
const CDN_PAGES = ["/card/:slug", "/tools/pack-sim/:set", "/tools/pull-tracker/:set", "/premium/:tool(movers|momentum|steady-climbers|budget-risers|vanishing-stock|price-gaps|floor-finder|set-heat|store-match-up|store-report|stock-gaps)"];

const nextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "tcgplayer-cdn.tcgplayer.com" }],
  },
  experimental: {
    // Share images read their brand fonts from src/lib/og/fonts at runtime
    // (lib/og/fonts.ts); trace them into every opengraph-image function. The
    // key is matched against the route (e.g. /card/[slug]/opengraph-image).
    outputFileTracingIncludes: { "opengraph-image": ["./src/lib/og/fonts/*.ttf", "./public/preorders/*.jpg"], "/card/[slug]": ["./data/fetch-live/**/*.json"], "/api/card/[slug]": ["./data/fetch-live/**/*.json"] },
  },
  // www.opcompare.app → opcompare.app, whatever the Vercel domain settings say,
  // so search engines only ever see the apex host the canonical URLs name.
  async redirects() {
    return [
      // The Vercel project alias (below) 308s to https://opcompare.app (2026-12-14, AEO research: Google listed mtgcompare.vercel.app beside
      // mtgcompare.app). Only the project's own alias: deployment URLs keep serving for the deploy probes, and /api/* is left
      // alone so a webhook or eBay POST is never sent through a redirect.
      { source: "/", has: [{ type: "host", value: "opcompare.vercel.app" }], destination: "https://opcompare.app/", permanent: true },
      { source: "/:path((?!api/).+)", has: [{ type: "host", value: "opcompare.vercel.app" }], destination: "https://opcompare.app/:path", permanent: true },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.opcompare.app" }],
        destination: "https://opcompare.app/:path*",
        permanent: true,
      },
      // Wave-2 tools (RiftCompare's lineup): the Buy List Planner became Best
      // Basket, the box value page became the Box EV calculator, and the bulk
      // pricer is /deck (RiftCompare folded its Bulk Pricer into /deck).
      // Every sister site's store-owner page is /list-your-store (2026-11-04);
      // OP Compare's lives at /stores/suggest.
      { source: "/list-your-store", destination: "/stores/suggest", permanent: true },
      { source: "/tools/buy-list", destination: "/tools/best-basket?source=watchlist", permanent: true },
      { source: "/tools/box-value", destination: "/tools/box-ev", permanent: true },
      { source: "/bulk-pricer", destination: "/deck", permanent: true },
      // A signed-out visit to a member page is a real 307 to the login page,
      // decided before anything streams. These routes have a loading.tsx; the
      // page's own redirect() only runs after that shell has been flushed, and
      // swapping the shell for the redirect threw React error #310 in production
      // (11 of 32 crawl combinations). No session cookie means the page would
      // redirect anyway, so the page's check stays for a stale or invalid cookie.
      { source: "/watching", missing: [{ type: "cookie", key: "oc_session" }], destination: "/login?next=/watching", permanent: false },
      { source: "/portfolio", missing: [{ type: "cookie", key: "oc_session" }], destination: "/login?next=/portfolio", permanent: false },
      { source: "/portfolio/sets", missing: [{ type: "cookie", key: "oc_session" }], destination: "/login?next=/portfolio/sets", permanent: false },
      { source: "/portfolio/sets/:set", missing: [{ type: "cookie", key: "oc_session" }], destination: "/login?next=/portfolio/sets/:set", permanent: false },
    ];
  },
  async headers() {
    return [
      // The admin area answers outsiders with a 404, and is noindex besides.
      { source: "/admin", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
      // The embeddable widgets (DECISIONS.md, "Free price widgets", 2026-11-02) are framed on other sites: frame-ancestors
      // overrides the SAMEORIGIN above in every current browser. Only /embed/:path+, never the /embed directory page.
      { source: "/embed/:path+", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors *" }] },
      // Share images are not pages: keep them out of search results.
      { source: "/opengraph-image:suffix(.*)", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      { source: "/:path*/opengraph-image:suffix(.*)", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      // THE CDN COPY OF THE CARD PAGES (2026-10-17, DECISIONS.md "Card pages leave ISR for the CDN"). The page is force-dynamic;
      // Vercel's CDN reads Vercel-CDN-Cache-Control before the page's own `private, no-store` and never forwards it to the
      // browser. Six hours fresh plus a day stale, as the ISR life was. Only pages that read nothing per visitor may be here
      // (tests/card-isr.test.ts).
      ...CDN_PAGES.map((source) => ({ source, headers: [{ key: "Vercel-CDN-Cache-Control", value: CDN_CACHE }] })),
      // /giveaway rolls to the next round and shows the winner by itself (owner, 2026-12-03): force-dynamic, held six hours by the CDN.
      { source: "/giveaway", headers: [{ key: "Vercel-CDN-Cache-Control", value: "public, s-maxage=21600, stale-while-revalidate=86400" }] },
    ];
  },
};

module.exports = nextConfig;

// Traffic gate (owner, 19 Dec 2026): ads and pop-ups by consistent daily visitors, read once at build (traffic-gate.cjs).
const { trafficGateEnv } = require("./traffic-gate.cjs");
const trafficGateBase = module.exports;
module.exports = async (...args) => {
  const base = typeof trafficGateBase === "function" ? await trafficGateBase(...args) : trafficGateBase;
  const env = await trafficGateEnv("op");
  return { ...base, env: { ...(base.env || {}), ...env } };
};
// Tests and scripts that read the config's fields directly (redirects, headers) still find them.
if (typeof trafficGateBase === "object") Object.assign(module.exports, trafficGateBase);
