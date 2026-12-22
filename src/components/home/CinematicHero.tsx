import { Suspense } from "react";
import Link from "next/link";
import { ParallaxRoot } from "./ParallaxRoot";
import { CountryHeroToggle } from "@/components/CountryHeroToggle";
import { CardSearch } from "@/components/CardSearch";
import { HeroStats } from "./HeroStats";
import { NavIcon, type NavIconName } from "@/components/NavIcon";
import type { TrendingCard } from "./TrendingChips";
import { BrandLogo } from "@/components/BrandLogo";
import { HalloweenDecor } from "./HalloweenDecor";
import { ChristmasGifts } from "./ChristmasGifts";
import { MascotGuide } from "@/components/MascotGuide";
import { CreatorsCornerBadge } from "./CreatorsCornerBadge";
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

// RiftCompare's hero, ported (2026-12-06, owner: "adopt the RiftCompare engine, especially the home page"). Top to bottom,
// centred: the christmas eyebrow, the logo row (sm+), the h1 (word for word as before), the buy phrase, the card search
// (sm+; the header carries one below that), Penny, the market switch, the six ways in, the creators pill and the stats.
// The h1, the copy and every link keep their URLs and text; only the arrangement changed. The hero is a server component:
// the interactive leaves are their own client islands, so the h1 is in the HTML without waiting for hydration.
export function CinematicHero({
  totalCards,
  statsByCountry,
  trendingCards,
  updatedAt,
  renderedAt,
  region,
  answer,
}: {
  totalCards: number;
  statsByCountry: Record<Country, MarketStat>;
  trendingCards: TrendingCard[];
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
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden>
        <div className="op-hero-band absolute inset-0 border-b border-ink-800 bg-ink-950" />
        <HalloweenDecor />
      </div>
      <div className="op-hero-content container-app relative z-10 w-full py-8 text-center sm:py-14 lg:py-16">
        <CreatorsCornerBadge />
        <div className="rb-rise hero-gift" style={riseAt(0)}>
          <ChristmasGifts />
        </div>
        <div className="hidden items-center justify-center gap-2 sm:flex">
          <BrandLogo className="h-8 w-8" />
          <span className="text-lg font-extrabold tracking-tight text-white">
            OP<span className="text-brand-400">Compare</span>
          </span>
        </div>
        <h1 className="mx-auto max-w-4xl text-[2rem] font-extrabold leading-[1.1] tracking-tight text-white sm:mt-4 sm:text-5xl lg:text-6xl">
          Compare <span className="text-brand-400">One Piece</span> booster box &amp; card prices{region ? ` in ${SHORT_PLACE[region.code]}` : ""}
        </h1>
        <p className="rb-rise hero-sub mx-auto mt-4 max-w-4xl text-slate-300 sm:mt-5" style={riseAt(1)}>
          <strong className="block text-lg font-semibold text-white sm:text-xl">Booster boxes, cases and decks at the best price</strong>
          <span className="mt-1.5 block text-sm leading-relaxed sm:text-base">
            {/* The most wanted box's price today comes first (AI answers, 2026-12-22; lib/answer-lines.ts). */}
            {answer ? `${answer} ` : null}
            Every {heroAdjective} store we track, side by side with TCGplayer and eBay, updated twice a day, plus {otherMarkets} in their own
            currency. Single cards are priced too.
          </span>
        </p>
        <div className="rb-rise relative z-20 mx-auto mt-7 hidden max-w-2xl sm:block" style={riseAt(2)}>
          <Suspense fallback={<div className="input mx-auto h-14 max-w-2xl" />}>
            <CardSearch size="lg" placeholder="Search a set, box or card…" />
          </Suspense>
        </div>
        {/* Penny suggests a first search (owner, 2026-11-27: "a little mascot saying, hey, search this term here"). */}
        <MascotGuide examples={["OP-13 booster box", "Booster case", "Starter deck"]} fallbackHref="/search?q=" />
        <div className="rb-rise hero-markets" style={riseAt(3)}>
          <CountryHeroToggle />
        </div>
        <nav aria-label="Start here" className="rb-rise hero-ways mx-auto mt-6 grid max-w-3xl grid-cols-3 gap-2 sm:mt-8 sm:grid-cols-6 sm:gap-3" style={riseAt(4)}>
          {WAYS.map((w) => (
            <Link key={w.href} href={w.href} prefetch={false} className="rb-way">
              <NavIcon name={w.icon} className="h-5 w-5" />
              <span>{w.label}</span>
            </Link>
          ))}
        </nav>
        <div className="rb-rise" style={riseAt(5)}>
          <HeroStats totalCards={totalCards} statsByCountry={statsByCountry} updatedAt={updatedAt} renderedAt={renderedAt} lockCountry={region?.code} />
        </div>
        <div className="hero-meta mt-6 flex flex-col items-center gap-2">
          <Link
            href="/browse"
            className="tap-link rounded text-sm font-semibold text-slate-300 underline-offset-4 outline-none transition-colors hover:text-brand-400 hover:underline focus-visible:ring-2 focus-visible:ring-brand-400"
          >
            All {totalCards.toLocaleString("en-US")} cards in the database →
          </Link>
        </div>
      </div>
    </ParallaxShell>
  );
}

// The breakout to the window's edges: the layout no longer reserves a side rail, so the hero is centred by half its
// own width (Rift's shell).
function ParallaxShell({ children }: { children: React.ReactNode }) {
  return (
    <ParallaxRoot id="op-hero" className="relative z-10 left-1/2 -mt-6 flex min-h-[30vh] w-screen -translate-x-1/2 items-center">
      {children}
    </ParallaxRoot>
  );
}
