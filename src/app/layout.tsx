import { KEEP_PAGE_SCRIPT } from "@/lib/keep-page";
import { SMART_ADS_BOOT } from "@/lib/smart-ads";
import { F1_BOOT } from "@/lib/fold-test";
import { META_TEST_BOOT } from "@/lib/meta-decks";
import { DFN1_BOOT_SCRIPT } from "@/lib/deal-finder-name-boot";
import { BX_BOOT_SCRIPT } from "@/lib/bx-boot";
import { BxTracker } from "@/components/BxTracker";
import { DealFinderNameTracker } from "@/components/DealFinderNameTracker";
import { SmartAdsBeacon } from "@/components/SmartAds";
import { SponsorAds } from "@/components/advertise/SponsorAds";
import { ADSENSE_CLIENT_ID } from "@/lib/adsense";
import { HolidayStrip } from "@/components/HolidayStrip";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import NextTopLoader from "nextjs-toploader";
import "@/components/home-ads.css";
import "./globals.css";
// The cart list's styles (components/cart): imported here, never from a component, so node tests can load them.
import "@/components/plans/plans.css";
import "@/components/plans/member.css";
import "@/components/plans/day-bar.css";
import "@/components/cart/cart.css";
import "@/components/cart/cart-drawer.css";
import "@/components/site-reviews/site-reviews.css";
import { RateCard } from "@/components/site-reviews/RateCard";
import dynamic from "next/dynamic";
import { FooterAds } from "@/components/AffiliateAds";
import { CountryProvider } from "@/components/CountryProvider";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { GAPageViewTracker } from "@/components/GAPageViewTracker";
import { ConsentGatedAnalytics } from "@/components/ConsentGatedAnalytics";
import { AiReferralTracker } from "@/components/AiReferralTracker";
import { ShareArrival } from "@/components/ShareArrival";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import QuickViewProvider from "@/components/QuickViewProvider";
import { SealedQuickViewProvider } from "@/components/SealedQuickView";
import { PhoneDockAds } from "@/components/PhoneDockAds";
import { GutterAds } from "@/components/GutterAds";
import { PhoneTopAd } from "@/components/PhoneTopAd";
import { PlanProvider } from "@/components/PlanProvider";
import { CommandLauncherProvider } from "@/components/CommandLauncher";
import { MegaMenuProvider } from "@/components/MegaMenuProvider";
import { BottomNav } from "@/components/BottomNav";
import { WatchlistDrawerProvider } from "@/components/WatchlistDrawerProvider";
import { SignupWelcome } from "@/components/SignupWelcome";
import { ReferralCapture } from "@/components/ReferralCapture";
import { PriceAlertModalGate } from "@/components/PriceAlertModalGate";
import { SiteTakeover } from "@/components/SiteTakeover";
import { SuggestedForYou } from "@/components/SuggestedForYou";
import { EmailOnly } from "@/components/EmailOnly";
import { NewsletterSignup } from "@/components/NewsletterSignup";
import { stripeEnabled } from "@/lib/stripe";
import { DEFAULT_COUNTRY } from "@/lib/country";
import { enabledProviders } from "@/lib/oauth";
import { CONTACT_EMAIL, DISCORD_URL, SITE_DESCRIPTION, SITE_NAME, SITE_URL, BOTTOM_NAV } from "@/lib/site";
import { THEME_BOOT_SCRIPT } from "@/lib/theme-shared";
import { CHRISTMAS_FESTIVE_LAYER, SEASON_BOOT_SCRIPT } from "@/lib/season";
import { OG_BASE } from "@/lib/og/meta";
import { ReturnBeacon } from "@/components/ReturnBeacon";
import { VisitSignals } from "@/components/VisitSignals";
import { BuyBtnArm } from "@/components/BuyBtnArm";
import { ImageRescue } from "@/components/ImageRescue";
import { PartnerRef } from "@/components/PartnerRef";

// RiftCompare's font block, verbatim (wave 2, 2026-10-03; owner: "the font and
// everything needs to be the same"). Headings — Archivo (since 2026-11-14,
// was Fraunces), see below. Body/UI — Inter.
// Prices — JetBrains Mono. Exposed as CSS vars on <html>, wired into Tailwind.
// display: "swap" — the brand fonts ALWAYS render rather than "optional", which
// silently keeps the system fallback whenever the font misses the ~100ms
// first-paint window; adjustFontFallback size-matches the fallback so the
// swap-in causes negligible layout shift.
// Empire design v2 "Ledger" (2026-11-27): Geist for words and headings, Geist Mono for figures, bundled (OFL,
// fonts/Geist-OFL.txt) so the weekly build never fetches a font.
const inter = localFont({ src: "./fonts/Geist-Variable.woff2", weight: "100 900", variable: "--font-sans", display: "swap" });
// preload: false — the mono face only dresses numbers, never the H1 that is the
// LCP, so it arrives with the stylesheet and swaps in. Inter (body) and
// Archivo (the H1) stay preloaded.
const jetbrainsMono = localFont({ src: "./fonts/GeistMono-Variable.woff2", weight: "100 900", variable: "--font-mono", display: "swap", preload: false });
// Client-only corner widgets, as on RiftCompare: each renders nothing on the
// server (it needs /api/me or browser storage first), so ssr:false keeps their
// JS off the first paint without changing the HTML.
// The feedback launcher: never auto-opens, works signed out, hides over the
// hero and the footer ad zone (#op-hero, #op-ad-zone).
const FeedbackWidget = dynamic(() => import("@/components/FeedbackWidget").then((m) => m.FeedbackWidget), { ssr: false });

// Headings: Geist since 2026-11-27 (design v2); before that Archivo, the heavy neutral grotesque the homepage introduced
// (2026-11-14: one heading voice site-wide, replacing Fraunces, as RiftCompare
// did on 2026-10-16). One family under both variables: --font-display for every
// h1-h3 and `font-display`, --font-riftbound for the homepage's own wrapper.
const archivo = localFont({ src: "./fonts/Geist-Variable.woff2", weight: "100 900", variable: "--font-display", display: "swap" });

// Impact's snippet is `<meta name='impact-site-verification' value='…'>`: a `value`
// attribute, which React's meta typings do not list, so it is spread in.
const IMPACT_VERIFICATION_ATTR = { value: "cd475173-83c8-45d7-a414-7aeea2d17f68" } as Record<string, string>;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `One Piece Card Prices — Compare Every Store | ${SITE_NAME}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // No og:url here: every page inherits this object, so a url would point each
  // share at the homepage. The image is src/app/opengraph-image.png (a static file: five real
  // cards, no price); twitter:image copies it, so there is no twitter-image file.
  openGraph: { ...OG_BASE },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  // Large image previews and full snippets in Google (Search, Discover, Images), as RiftCompare does.
  // A page that sets its own `robots` (noindex) replaces this whole object.
  robots: { googleBot: { "max-image-preview": "large", "max-snippet": -1 } },
  // Search Console's "HTML tag" verification and Bing Webmaster Tools'. Each
  // renders only when its variable is set in Vercel (a placeholder would just
  // fail verification).
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : {}),
    ...(process.env.BING_SITE_VERIFICATION ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } } : {}),
  },
  // AdSense's site-ownership tag (its review reads it); the ad script itself loads only
  // inside a guide's ad slot (components/AdSlot.tsx), never site-wide.
  ...(ADSENSE_CLIENT_ID ? { other: { "google-adsense-account": ADSENSE_CLIENT_ID } } : {}),
};

// Brand chrome colour for the browser UI / installed-PWA theme: the dark
// palette's page colour (THEME_COLOR.dark), since dark is OP Compare's
// default (DECISIONS "Dark theme is the default again"). ThemeToggle re-stamps
// the meta for a light-theme visitor.
export const viewport: Viewport = { themeColor: "#0b0e14" };

// RiftCompare's site-wide Organization node (its layout.tsx orgJsonLd), with
// OP Compare's facts: the entity and the six markets it serves, no per-locale URLs.
const orgJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#org`,
      name: SITE_NAME,
      alternateName: ["OPCompare", "OP Compare App"],
      url: SITE_URL,
      logo: `${SITE_URL}/icon-512.png`,
      ...(DISCORD_URL ? { sameAs: [DISCORD_URL] } : {}),
      knowsAbout: ["One Piece Card Game", "One Piece Card Game price comparison", "Trading card game prices", "Sealed trading card products"],
      areaServed: ["United States", "Australia", "United Kingdom", "Singapore", "Canada", "European Union"].map((name) => ({ "@type": "Country", name })),
      contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: CONTACT_EMAIL, availableLanguage: "English" },
    },
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: SITE_NAME, publisher: { "@id": `${SITE_URL}/#org` },
      potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/browse?q={search_term_string}` }, "query-input": "required name=search_term_string" } },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // No cookie, header or session read here (RiftCompare's static layout): the
  // chrome renders for DEFAULT_COUNTRY and CountryProvider resolves the real
  // market on the client (cookie, then /api/geo). Pages that price
  // server-side call getCountry() themselves.
  return (
    <html lang="en" data-theme="dark" className={`${inter.variable} ${jetbrainsMono.variable} ${archivo.variable}`} data-xmas-layer={CHRISTMAS_FESTIVE_LAYER ? "" : undefined} suppressHydrationWarning>
      <head>
        {/* A script file that fails to load never blanks the page (lib/keep-page.ts): first, so it hears every failure. */}
        <script dangerouslySetInnerHTML={{ __html: KEEP_PAGE_SCRIPT }} />
        {/* Address-bar search: lets a browser add this site as a search engine (lib/opensearch.ts). */}
        <link rel="search" type="application/opensearchdescription+xml" title="OP Compare" href="/opensearch.xml" />
        {/* Impact (TCGplayer affiliate programme) site verification. Impact's own snippet
            uses a `value` attribute rather than `content`, so it is rendered exactly as given. */}
        <meta name="impact-site-verification" {...IMPACT_VERIFICATION_ATTR} />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        {/* Seasonal theme (Halloween, 16-31 October): data-season on <html>
            from the visitor's own date, before first paint. lib/season.ts. No
            cookie or header read: the CDN-cached pages stay one copy. */}
        <script dangerouslySetInnerHTML={{ __html: SEASON_BOOT_SCRIPT }} />
        {/* The smart ad test (lib/smart-ads.ts, 14 Dec 2026 to 10 Jan 2027): the visitor's arm on <html data-oa>, before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: SMART_ADS_BOOT }} />
        <script dangerouslySetInnerHTML={{ __html: F1_BOOT }} />
        {/* op-meta, the tournament-deck strip guard test (lib/meta-decks.ts): data-om on <html>. */}
        <script dangerouslySetInnerHTML={{ __html: META_TEST_BOOT }} />
        {/* dfn1, the Deal Finder name A/B (lib/deal-finder-name-boot.ts): data-dfn on <html>. */}
        <script dangerouslySetInnerHTML={{ __html: DFN1_BOOT_SCRIPT }} />
        {/* The boxes and cases programme's one holdout (lib/bx-boot.ts, from 22 Dec 2026): data-bx on <html>. */}
        <script dangerouslySetInnerHTML={{ __html: BX_BOOT_SCRIPT }} />
        {/* GA4 + Consent Mode defaults, before anything else measures. */}
        <GoogleAnalytics />
      </head>
      <body className="min-h-screen bg-ink-950">
        <PartnerRef />
        {/* Skip link: lets keyboard/AT users bypass the navbar and jump straight
            to content. Visually hidden until focused (WCAG 2.4.1 Level A). */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:flex focus:min-h-11 focus:items-center focus:rounded-lg focus:bg-ink-900 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-brand-400 focus:ring-2 focus:ring-brand-400"
        >
          Skip to main content
        </a>
        {/* Route-change progress bar: the dark brand-400 red, 2px, no spinner.
            zIndex 200 matches the skip link — it wins over every overlay. */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
        <NextTopLoader color="#ff6b6b" height={2} showSpinner={false} shadow={false} zIndex={200} />
        {/* The Plus/Premium dialog and its account state (RiftCompare's
            PremiumProvider + PremiumDialogProvider). checkoutOpen is an
            environment read (is Stripe configured?), not a session read: who
            the visitor is comes from /api/me, client-side. */}
        <PlanProvider checkoutOpen={stripeEnabled()}>
        <CountryProvider initial={DEFAULT_COUNTRY}>
          {/* Card QuickView (CardQuickLink): a client island; reads no session. */}
          <QuickViewProvider providers={enabledProviders()}>
            {/* The watchlist drawer (the header heart's slide-over); client-only state. */}
            <WatchlistDrawerProvider>
            <SealedQuickViewProvider>
            <CommandLauncherProvider>
              <MegaMenuProvider>
                <Navbar />
                {/* The phone dock (PhoneDockAds.tsx; owner, 2026-11-06): browser-only, narrow screens, after a scroll, never on a product page. The side rails are gone (2026-11-13). */}
                <PhoneDockAds />
                {/* The phone bottom nav (DECISIONS.md 2026-11-18): browser only, below 768px, hidden while any dialog (the quick views, the
                    menu, the cart) is open; BOTTOM_NAV in lib/site.ts is its rollback. Inside MegaMenuProvider: its Menu tab opens the menu. */}
                {BOTTOM_NAV !== "off" && <BottomNav mode={BOTTOM_NAV} />}
                {/* RiftCompare's shell: the rail reservation on an OUTER wrapper,
                    the content container on <main> (a pl-* and container-app's
                    px-* on one element fight over padding-left). Pages never add
                    their own outer container-app or py-*. */}
                <div className="relative">
                  {/* Black Friday, then Cyber Monday (lib/holiday-strip.ts): one server-rendered line above the content. */}
                  <HolidayStrip />
                  <main id="main-content" className="container-app min-h-[100svh] min-w-0 py-6">
                    {/* Phones: the TCGplayer strip at the top, in the first screen (owner, 2026-12-10; components/PhoneTopAd.tsx). */}
                    <PhoneTopAd />
                    {children}
                    {/* The one ad block sits below the page's own content, never above it (2026-11-19, core-update quality pass). */}
                    <FooterAds />
                    {/* Advertisers' box (owner, 2026-12-07): approved company ads, drawn in the browser; nothing while there are none. */}
                    <SponsorAds site="op" sealedIsProduct />
                  </main>
                  {/* The gutter column (owner, 2026-11-25): a labelled TCGplayer column in the empty right side of a wide window (1880px+). */}
                  <GutterAds />
                </div>
                {/* No Premium slider (owner, 2026-11-03, on RiftCompare: "get rid of all
                    the sliders regarding the premium and the signups. People can do it
                    if they want to"; applied here the same day): PremiumSlideIn and
                    AnnualSwitchNudge are gone. The annual switch stays on /premium. */}
                <FeedbackWidget />
                {/* Rate us (owner, 2026-11-03): the corner card, asking only after real use; RiftCompare keeps the ratings. */}
                <RateCard />
                {/* sign_up + "Your free account is ready" on ?welcome=, and a watch
                    stashed before OAuth (client-only; renders a toast at most). */}
                <SignupWelcome />
                {/* ?ref= and the first-touch traffic bucket (client-only, renders nothing). */}
                <ReferralCapture />
                {/* The smart ad test's per-visit "seen" (lib/smart-ads-track.ts); renders nothing. */}
                <SmartAdsBeacon />
              </MegaMenuProvider>
            </CommandLauncherProvider>
            </SealedQuickViewProvider>
            </WatchlistDrawerProvider>
          </QuickViewProvider>
          {/* Email-only price alerts: renders nothing unless email is on AND
              NEXT_PUBLIC_ANON_ALERTS=1 (reads one cached Meta row, never the session). */}
          {/* The takeover pop-up (owner, 2026-12-16): browser only, never Premium (SiteTakeover.tsx, lib/takeover-kit.ts). */}
          <SiteTakeover />
          {/* "Suggested for you", a tab at the side (owner, 2026-12-28): never Premium, never on the first page (lib/suggest-panel.ts). */}
          <SuggestedForYou />
          <PriceAlertModalGate />
        </CountryProvider>
        {/* The newsletter signup sits atop the footer; it renders nothing while email is off. */}
        <Footer
          newsletter={
            <EmailOnly>
              <NewsletterSignup siteName={SITE_NAME} />
            </EmailOnly>
          }
        />
        </PlanProvider>
        {/* Vercel Analytics behind the consent signal (RiftCompare's
            ConsentGatedAnalytics); GA4 with explicit page views. */}
        <ConsentGatedAnalytics />
        <BuyBtnArm />
        <ImageRescue />
        <AiReferralTracker />
        {/* ReturnNudge (the floating "Still comparing?" eBay/TCGplayer card) is off: owner, 2026-11-23 UX review, P0 1, "ads must
            never ... cover content". Its A/B ends here; the component stays for the record. */}
        <ShareArrival />
        <GAPageViewTracker />
        <ReturnBeacon />
        <VisitSignals products={["card", "sealed"]} />
        <DealFinderNameTracker />
        <BxTracker />
      </body>
    </html>
  );
}
