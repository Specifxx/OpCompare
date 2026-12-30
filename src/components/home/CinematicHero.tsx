import { heroTries } from "./HomeStory";
import { SearchTries } from "./SearchTries";
import { Suspense } from "react";
import Link from "next/link";
import { ParallaxRoot } from "./ParallaxRoot";
import { CountryHeroToggle } from "@/components/CountryHeroToggle";
import { CardSearch } from "@/components/CardSearch";
import { HeroStats, MarketCompareTag } from "./HeroStats";
import { NavIcon, type NavIconName } from "@/components/NavIcon";
import { HeroCards } from "./HeroCards";
import { GiveawaySign } from "@/components/giveaway/GiveawaySign";
import { HeroAd } from "@/components/HomeAds";
import { heroDrift, type HeroBox } from "@/lib/hero-cards";
import { cardImage } from "@/lib/images";
import type { TileItem } from "./PopularCardsCarousel";
import { HalloweenDecor } from "./HalloweenDecor";
import { ChristmasGifts } from "./ChristmasGifts";
import { COUNTRY_LIST, type Country } from "@/lib/country";
import type { MarketStat } from "@/lib/home";

// RiftCompare's CinematicHero, markup and classes verbatim: a full-bleed band
// (the breakout below starts it at x=0 under the fixed rail, and the rail is
// reserved again inside), the logo row (sm+), the H1, the "best price" line,
// the hero search (sm+; the header carries one below that), six Trending
// chips, the stats line, "All N cards in the database →" and the market
// toggle — each fading in on a short stagger (80–360ms).
//
// A region home passes `region`: the H1 adds "in <place>" and the stats lock
// to that market.
export interface HeroRegion {
  code: Country;
  adjective: string;
}

const SHORT_PLACE: Record<Country, string> = {
  AU: "Australia",
  US: "the US",
  UK: "the UK",
  SG: "Singapore",
  CA: "Canada",
  EU: "Europe",
};

function otherMarketsList(exclude: Country): string {
  const names = COUNTRY_LIST.filter((c) => c.code !== exclude).map((c) => SHORT_PLACE[c.code]);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

// THE WAYS IN, sealed first (owner, 2026-12-18: "move ... to the dex/mtg engine and focus on sealed products"): the box,
// case and deck shelves of /sealed first, as on DexCompare's hero, then pre-orders, deals and, last, the card database.
const WAYS: { href: string; label: string; icon: NavIconName }[] = [
  { href: "/sealed?kind=Booster+Box", label: "Booster boxes", icon: "collection" },
  { href: "/sealed?kind=Booster+Case", label: "Cases", icon: "collection" },
  { href: "/sealed?kind=Starter+Deck", label: "Starter decks", icon: "decks" },
  { href: "/preorders", label: "Pre-orders", icon: "news" },
  { href: "/tools/deal-finder", label: "Deals", icon: "deals" },
  { href: "/browse", label: "Card prices", icon: "browse" },
];

/** The entrance order of one part of the hero (globals.css `.rb-rise`): each part rises 80ms after the one before. */
const riseAt = (i: number) => ({ "--rise": i }) as React.CSSProperties;

// THE HOME PAGE'S HERO: ONE FULL SCREEN (owner, 2026-12-25: "it's just one massive screen, and it filled up the entire screen. And I want
// more scroll animations"; DECISIONS.md, same day; ported from RiftCompare). Top to bottom, centred on a lit stage: the season's one
// small line, the h1 (word for word as before), the buy phrase, the search (sm+; a phone has the header's), the market switch, one line of
// numbers, then the boxes (HeroCards: five of the most opened, fallen into place, with the visitor's price; the ad cases beside the words, HomeAds.tsx) and the ways in on a glass bar over its foot.
// Motion is CSS only (globals.css, `show:start`).
// A server component: the interactive leaves are their own client islands, so the h1 is in the HTML without waiting for hydration.
export async function CinematicHero({
  totalCards,
  statsByCountry,
  hand,
  drift,
  updatedAt,
  renderedAt,
  region,
  answer,
}: {
  totalCards: number;
  statsByCountry: Record<Country, MarketStat>;
  /** The boxes buyers here open most (home-data.ts `heroHand`). */
  hand: HeroBox[];
  /** Cards whose art falls out of focus behind the boxes. */
  drift: TileItem[];
  updatedAt: string | null;
  renderedAt: string;
  region?: HeroRegion;
  /** The page's first sentence: today's price of the most wanted booster box in this market, or null. */
  answer?: string | null;
}) {
  const heroAdjective = region?.adjective ?? "US";
  const otherMarkets = otherMarketsList(region?.code ?? "US");
  return (
    <ParallaxShell>
      {/* The stage: gold and sea-blue light, and a floor that catches it. All decorative. */}
      <div className="show-stage pointer-events-none absolute inset-0 z-0" aria-hidden>
        <div className="show-light" />
        <div className="show-light show-light-b" />
        <div className="show-beam" />
        <div className="show-floor" />
        {/* Out of focus on purpose: big ones close to the lens, small ones far behind. Pictures only; the five boxes below are the links. */}
        {heroDrift(drift).map((id) => (
          <span key={id} className="show-drift">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cardImage.thumb(id)} alt="" aria-hidden="true" width={160} height={224} loading="lazy" decoding="async" />
          </span>
        ))}
        <HalloweenDecor />
      </div>

      <GiveawaySign />

      <div className="op-hero-content container-app relative z-20 w-full text-center">
        <div className="rb-rise hero-gift max-md:hidden" style={riseAt(0)}>
          <ChristmasGifts />
        </div>
        <MarketCompareTag statsByCountry={statsByCountry} lockCountry={region?.code} />
        <h1 className="mx-auto max-w-5xl text-[2.25rem] font-extrabold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-6xl">
          Compare <span className="text-brand-400">One Piece</span> booster box &amp; card prices{region ? ` in ${SHORT_PLACE[region.code]}` : ""}
        </h1>
        <p className="rb-rise hero-sub mx-auto mt-4 max-w-4xl text-slate-300 sm:mt-5" style={riseAt(1)}>
          <strong className="block text-lg font-semibold text-white sm:text-xl">Every store&rsquo;s price on boxes, cases and decks</strong>
          <span className="mt-1.5 block text-sm leading-relaxed sm:text-base">
            {/* The most wanted box's price today comes first (AI answers, 2026-12-22; lib/answer-lines.ts). */}
            {answer ? `${answer} ` : null}
            Every {heroAdjective} store we track, side by side with TCGplayer and eBay, updated twice a day, plus {otherMarkets} in their own
            currency. Single cards are priced too.
          </span>
        </p>
        <div className="rb-rise relative z-20 mx-auto mt-5 max-w-2xl sm:mt-6" style={riseAt(2)}>
          <Suspense fallback={<div className="input mx-auto h-14 max-w-2xl" />}>
            <CardSearch size="lg" placeholder="Search a set, box or card…" />
          </Suspense>
          <SearchTries words={await heroTries()} />
        </div>
        <div className="rb-rise hero-markets" style={riseAt(3)}>
          <CountryHeroToggle />
        </div>
        <div className="rb-rise" style={riseAt(5)}>
          <HeroStats totalCards={totalCards} statsByCountry={statsByCountry} updatedAt={updatedAt} renderedAt={renderedAt} lockCountry={region?.code} />
        </div>
      </div>

      <HeroAd />
      <HeroCards boxes={hand} />

      <nav aria-label="Start here" className="show-dock hero-ways">
        {WAYS.map((w) => (
          <Link key={w.href} href={w.href} prefetch={false} className="rb-way">
            <NavIcon name={w.icon} className="h-5 w-5" />
            <span>{w.label}</span>
          </Link>
        ))}
      </nav>
    </ParallaxShell>
  );
}

// The breakout to the window's edges: the layout no longer reserves a side rail, so the hero is centred by half its
// own width (Rift's shell).
function ParallaxShell({ children }: { children: React.ReactNode }) {
  return (
    <ParallaxRoot id="op-hero" className="relative left-1/2 z-10 -mt-6 flex w-screen -translate-x-1/2 flex-col items-center">
      {children}
    </ParallaxRoot>
  );
}
