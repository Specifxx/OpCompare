import { SmartAds } from "@/components/SmartAds";
import type { Metadata } from "next";
import Link from "next/link";
import { CompareOtherTcgs } from "@/components/CompareOtherTcgs";
import { InlineAds } from "@/components/InlineAds";
import { BoxingDayBand } from "@/components/home/BoxingDayBand";
import { boxingPush } from "@/lib/boxing-push";
import { CinematicHero } from "@/components/home/CinematicHero";
import { FlagshipSisters } from "@/components/home/FlagshipSisters";
import { BrowseAds } from "@/components/HomeAds";
import { HomeStory } from "@/components/home/HomeStory";
import { HomeMoving } from "@/components/home/HomeMoving";
import { HomePopularCards, HomeSections } from "@/components/home/HomeSections";
import { HomeGuides } from "@/components/home/HomeGuides";
import { HomeSealedLinks } from "@/components/home/HomeSealedLinks";
import { PriceGuideCallout } from "@/components/home/PriceGuideCallout";
import { heroHand, loadHomeData } from "@/components/home/home-data";
import { homeLine } from "@/lib/answer-lines";
import { DEFAULT_COUNTRY } from "@/lib/country";
import { getSiteStats } from "@/lib/data";
import { homeFaqs } from "@/lib/home-faq";
import { homeMetadata } from "@/lib/home-metadata";
import { faqPage, ldJson, webApplication, webPage } from "@/lib/jsonld";
import { DealFinderName } from "@/components/DealFinderName";
import { DayBar } from "@/components/plans/DayBar";

// The homepage, sealed first since 2026-12-18 (owner: the Dex/MTG engine, "focus on sealed products"): the hero and its
// search, the ads right under it, one section of moving prices, the guides, the sealed links, then the most popular cards,
// the eBay chase banner, the price-guide callout, HomeSections and the About +
// FAQ card. One guides section, HomeGuides, after the first products.
// WebPage / WebApplication / FAQPage JSON-LD.
//
// STATIC: no cookie or header read. One cached HTML (ISR, hourly) carries every
// market's figures and the client localises to the visitor's market
// (CountryProvider). The heading face (Archivo) is the root layout's since
// 2026-11-14; `.rb-display-sans` keeps the homepage's tighter tracking.

export const revalidate = 21600; // six hours: Vercel cost ceiling (owner, 2026-11-02)

export function generateMetadata(): Promise<Metadata> {
  return homeMetadata();
}

export default async function HomePage() {
  const [data, site, answer] = await Promise.all([loadHomeData(), getSiteStats().catch(() => null), homeLine(DEFAULT_COUNTRY).catch(() => null)]);
  const faqs = homeFaqs({ ebayLive: site?.ebayLive ?? false });
  const storeCount = data.stats.statsByCountry[DEFAULT_COUNTRY].stores;
  const push = boxingPush();
  return (
    <div className="rb-display-sans flex flex-col gap-10 home-flow">
      {/* Boxing Day at the very top (owner, 2026-12-25: "the Boxing Day stuff, it should go at the top"); its ad tiles stay lower. */}
      {push && <BoxingDayBand part="band" push={push} dealsByCountry={data.dealsByCountry} boxes={[...data.boxShelf, ...data.sealedShelf].filter((x) => x.s.imageUrl).slice(0, 3).map((x) => ({ src: x.s.imageUrl!.replace("_in_1000x1000", "_400w"), alt: `${x.s.name} One Piece sealed product` }))} />}
      <CinematicHero
        totalCards={data.stats.totalCards}
        statsByCountry={data.stats.statsByCountry}
        hand={heroHand(data)}
        drift={data.popular}
        updatedAt={data.stats.updatedAt}
        renderedAt={data.renderedAt}
        answer={answer}
      />
      {/* The ads right under the hero (owner, 2026-12-28; components/HomeAds.tsx). */}
      <BrowseAds />
      {/* Our other flagship card sites, one thin row (owner, 2026-12-17; components/home/FlagshipSisters.tsx). */}
      <FlagshipSisters />
      {/* The daily check-in and the free day of Premium it earns (owner, 2026-12-30; plans/DayBar.tsx). */}
      <DayBar place="home" className="pl-daily-home" />
      {/* One section of moving prices, in place of the box shelf, Today's Top Deals and the look inside Premium (owner, 2026-12-28). */}
      <HomeMoving dealsByCountry={data.dealsByCountry} />
      {/* Boxing Day, 24-26 Dec (owner, 2026-12-25: "more fancy and more ads"; components/home/BoxingDayBand.tsx). */}
      {push && <BoxingDayBand part="rest" push={push} dealsByCountry={data.dealsByCountry} />}
      {/* The smart ad test (lib/smart-ads.ts): "picks" and "bar" draw here; "fit" has no product to fit. */}
      <SmartAds ctx={{ kind: "home" }} />
      {/* Guides high on the home page (owner, 2026-12-20: "blogs and guides are our biggest lever"): right after the first
          product rows, never above them (products first, 2026-11-13). Was near the bottom, under the sections. */}
      <HomeGuides cat={data.cat} />
      <HomeSealedLinks kinds={data.sealedKinds} />
      {/* Single cards after the sealed shelves and deals (owner, 2026-12-18: the Dex/MTG engine, "focus on sealed products"). */}
      <HomePopularCards data={data} storeCount={storeCount} />
      {/* The ad banners mid-page (owner, 2026-11-25: the ads sat at the very bottom of the page): after the cards, sealed
          and deals the visitor came for, before the guides and the questions; the hero has its own pair (BrowseAds). */}
      <InlineAds page="home" />
      <PriceGuideCallout totalCards={data.stats.totalCards} />
      <HomeSections data={data} />
      {/* What the site does, shown while the page scrolls: after the ads, the prices and the guides, which stay the page's
          main focus (owner, 2026-12-29). */}
      <HomeStory />

      <section className="home-about card-surface p-6">
        <h2 className="text-xl font-extrabold text-white">
          One Piece card prices in the US, Australia, the UK, Singapore, Canada and the EU — all in one place
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          OP Compare is a free, independent price comparison site for the One Piece Card Game. We track live prices for One Piece cards across
          local stores in the US, Australia, the UK, Singapore, Canada and the EU, plus TCGplayer, so you can buy One Piece cards for less —
          whether you&apos;re chasing singles for a deck or sealed booster boxes.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          Store prices come from each store&apos;s own listings, imported twice a day and matched to the exact printing, and each card&apos;s
          comparison lists them cheapest first by delivered total —{" "}
          <Link href="/methodology" className="text-brand-300 underline-offset-2 hover:underline">
            how prices are collected
          </Link>{" "}
          and{" "}
          <Link href="/stores" className="text-brand-300 underline-offset-2 hover:underline">
            which stores we track
          </Link>{" "}
          each have a page of their own. OP Compare is paid for by affiliate commission (the eBay Partner Network, TCGplayer and Amazon Associates) and Premium
          subscriptions, and none of them can buy a store a better place in a comparison. More on{" "}
          <Link href="/about" className="text-brand-300 underline-offset-2 hover:underline">
            who runs OP Compare
          </Link>{" "}
          and in our{" "}
          <Link href="/editorial-policy" className="text-brand-300 underline-offset-2 hover:underline">
            editorial policy
          </Link>
          .
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          Two tools go further than a single card: the{" "}
          <Link href="/deck" className="text-brand-300 underline-offset-2 hover:underline">
            Deck Builder &amp; Pricer
          </Link>{" "}
          prices a whole decklist at the cheapest in-stock store for every card, and the{" "}
          <Link href="/tools/deal-finder" className="text-brand-300 underline-offset-2 hover:underline">
            <DealFinderName />
          </Link>{" "}
          lists the cards selling below TCGplayer&apos;s market price in your market right now.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          Compare prices across every market on the{" "}
          <Link href="/compare-one-piece-card-prices" className="text-brand-300 underline-offset-2 hover:underline">
            Compare One Piece Card Prices
          </Link>{" "}
          page.
        </p>
        <div className="mt-5 divide-y divide-ink-800 border-t border-ink-800">
          {faqs.map((f) => (
            <details key={f.q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3 font-semibold text-white [&::-webkit-details-marker]:hidden">
                <h3 className="text-base font-semibold text-white">{f.q}</h3>
                <svg className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <p className="pb-3 text-sm leading-relaxed text-slate-400">{f.a}</p>
            </details>
          ))}
        </div>
      </section>
      <CompareOtherTcgs />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: ldJson(
            webPage({
              name: "OP Compare — One Piece Card Game Price Comparison",
              href: "/",
              description:
                "One Piece Card Game prices compared across stores in the US, UK, Australia, Canada, Singapore and the EU — cheapest first by delivered total, in your own currency.",
            }),
            webApplication({
              id: "#app",
              name: "OP Compare — One Piece Card Game price comparison",
              href: "/",
              applicationCategory: "ShoppingApplication",
              description:
                "Compare One Piece Card Game prices across stores in six markets: live prices for every One Piece single card and sealed product, cheapest first by delivered total.",
              featureList: [
                "Compare live One Piece single-card prices across stores in the US, Australia, the UK, Singapore, Canada and the EU, plus TCGplayer",
                "Every printing priced separately: standard, Parallel, Manga, SP, Treasure Rare and promo",
                "Sealed product price comparison: booster boxes, packs, starter decks and collections",
                "Deck Builder & Pricer: price a whole decklist at the cheapest in-stock store price",
                "Prices in local currency: USD, AUD, GBP, SGD, CAD and EUR",
                "Price history charts for every card",
              ],
            }),
            faqPage(faqs),
          ),
        }}
      />
    </div>
  );
}
