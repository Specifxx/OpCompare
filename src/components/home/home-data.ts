// Everything the homepage and the five region homes render, loaded once per
// ISR render through the cached loaders in lib/data.ts (no cookie, no session:
// the page is one HTML for every market and localises on the client).
import { heroBoxes, type HeroBox } from "@/lib/hero-cards";
import { MARKETS, type Country } from "@/lib/country";
import { getCatalog, getHomeStats, getPopular, getRecentlyUpdated, getSealedCatalog, type CardLite, type Catalog, type SealedLite } from "@/lib/data";
import { SEALED_KINDS } from "@/lib/constants";
import type { HomeStats, PopularKind } from "@/lib/home";
import { dearFirst, FEATURE_CARD_MIN_CENTS } from "@/lib/featured-floor";
import { movers, newestBoosterSet, upcomingSets } from "@/lib/selectors";
import { getTopDeals, type TopDeals } from "@/lib/top-deals";
import { rankCards, rankSealed } from "@/lib/home-demand";
import type { TileItem } from "./PopularCardsCarousel";
import type { TrendingCard } from "./TrendingChips";

/** A sealed product and its set's code: what the hero's hand is picked from. */
export interface SealedShelfItem {
  s: SealedLite;
  setCode: string | null;
}

export interface HomeData {
  cat: Catalog;
  stats: HomeStats;
  renderedAt: string;
  popular: TileItem[];
  popularKind: PopularKind;
  chaseSetName?: string;
  trending: TrendingCard[];
  biggestMovers: (TileItem & { pct: number })[];
  recentlyUpdated: (TileItem & { pct: number })[];
  dealsByCountry: Record<Country, TopDeals>;
  nextSet: { name: string; code: string; slug: string; releasedOn: string | null } | null;
  newestSetName?: string;
  newestSetCode?: string;
  sealedShelf: SealedShelfItem[];
  /** The newest boxes: boxes and cases, pre-orders first, then sets newest first. */
  boxShelf: SealedShelfItem[];
  sealedKinds: string[];
}

// The front pages' sealed row (merch, 2026-11-29; it left on 2026-11-17): released, priced boxes, cases, displays and the
// premium kinds, never pre-orders (their own pages) or tournament promo packs, ranked by demand (lib/home-rank.ts), four of them.
// Why it came back: OP's own clicks, 7 days to 28 Nov: Heroines Vol. 2 box 27, Dominance of God box 14 and case 7, Time of
// Battle box 12, against 9 for the most-clicked card. The cards stay first.
const SHELF_KINDS = ["Booster Box", "Booster Case", "Display", "Display Case", "Premium Collection", "Double Pack Set", "Illustration Box", "Gift Collection", "Starter Deck"];
export function sealedShelf(cat: Catalog, sealed: readonly SealedLite[], today: string, limit = 4): SealedShelfItem[] {
  const priced = (s: SealedLite) => s.marketUsd != null || Object.values(s.low).some((v) => v != null);
  const released = (s: SealedLite) => !s.presale && (s.releasedOn == null || s.releasedOn <= today);
  const pool = sealed.filter((s) => SHELF_KINDS.includes(s.kind) && released(s) && priced(s));
  return rankSealed(pool).slice(0, limit).map((s) => ({ s, setCode: s.setId != null ? cat.setById.get(s.setId)?.code ?? null : null }));
}

// The newest boxes (owner, 2026-12-17: booster boxes and cases, the most recent first): English booster boxes and cases only, never packs or
// promo product. Pre-orders lead (soonest release first), then released sets newest first; inside a set the case before its box
// (owner, 2026-12-18: "cases are important").
// A tile needs a price somewhere (TCGplayer's market or a store's low), so nothing on the shelf is a dead end.
const BOX_KINDS = ["Booster Box", "Booster Case", "Display", "Display Case"];
export function boxShelf(cat: Catalog, sealed: readonly SealedLite[], limit = 8): SealedShelfItem[] {
  const priced = (s: SealedLite) => s.marketUsd != null || Object.values(s.low).some((v) => v != null);
  const kindRank = (k: string) => (k === "Booster Case" || k === "Display Case" ? 0 : 1);
  const pool = sealed.filter((s) => BOX_KINDS.includes(s.kind) && priced(s));
  const pre = pool.filter((s) => s.presale).sort((a, b) => (a.releasedOn ?? "9999").localeCompare(b.releasedOn ?? "9999") || kindRank(a.kind) - kindRank(b.kind));
  const out = pool.filter((s) => !s.presale).sort((a, b) => (b.releasedOn ?? "").localeCompare(a.releasedOn ?? "") || kindRank(a.kind) - kindRank(b.kind));
  return [...pre, ...out].slice(0, limit).map((s) => ({ s, setCode: s.setId != null ? cat.setById.get(s.setId)?.code ?? null : null }));
}

/** The hero's hand: the sealed products buyers here open most, then the newest boxes; five at most, only the fields the hand draws. */
export function heroHand(data: Pick<HomeData, "sealedShelf" | "boxShelf">): HeroBox[] {
  return heroBoxes([...data.sealedShelf, ...data.boxShelf].map((x) => x.s)).map((s) => ({
    id: s.id, slug: s.slug, name: s.name, imageUrl: s.imageUrl, marketUsd: s.marketUsd, low: s.low, stores: s.stores,
  }));
}

/** A tile's payload: only the fields CardTile reads, so the client props stay small. */
export function tileOf(cat: Catalog, c: CardLite): TileItem {
  return {
    card: {
      id: c.id, slug: c.slug, name: c.name, number: c.number, rarity: c.rarity, variant: c.variant, printing: c.printing,
      hasImage: c.hasImage, marketUsd: c.marketUsd, low: c.low, stores: c.stores,
    },
    setCode: cat.setById.get(c.setId)?.code ?? "",
  };
}

export async function loadHomeData(): Promise<HomeData> {
  const [cat, stats, popular, recent, deals, sealed] = await Promise.all([
    getCatalog(),
    getHomeStats(),
    getPopular(24),
    getRecentlyUpdated(72),
    Promise.all(MARKETS.map((m) => getTopDeals(m))),
    getSealedCatalog().catch(() => [] as SealedLite[]),
  ]);
  const ranked = rankCards(popular.cards).slice(0, 12);
  const newest = newestBoosterSet(cat.sets);
  // Biggest movers: TCGplayer's 7-day market change is one worldwide figure,
  // so the list is the same for every market (prices still localise).
  const moved = [...movers(cat.cards, "up", 12, FEATURE_CARD_MIN_CENTS), ...movers(cat.cards, "down", 12, FEATURE_CARD_MIN_CENTS)]
    .sort((a, b) => Math.abs(b.change7d ?? 0) - Math.abs(a.change7d ?? 0))
    .slice(0, 12);
  const next = upcomingSets(cat.sets).find((s) => s.kind === "booster" || s.kind === "extra") ?? null;
  return {
    cat,
    stats,
    renderedAt: new Date().toISOString(),
    // Most likely to earn first (owner, 2026-11-18; lib/home-rank.ts): 24 searched cards ranked, 12 shown, the trending six their head.
    popular: ranked.map((c) => tileOf(cat, c)),
    popularKind: popular.kind,
    chaseSetName: popular.kind === "chase" ? newest?.name : undefined,
    trending: ranked.slice(0, 6).map((c) => ({ id: c.id, slug: c.slug, name: c.name, number: c.number, variant: c.variant })),
    biggestMovers: moved.map((c) => ({ ...tileOf(cat, c), pct: Math.round((c.change7d ?? 0) * 10) / 10 })),
    recentlyUpdated: dearFirst(recent, (r) => r.card.marketUsd, FEATURE_CARD_MIN_CENTS, 6).slice(0, 24).map((r) => ({ ...tileOf(cat, r.card), pct: r.pct })),
    dealsByCountry: Object.fromEntries(MARKETS.map((m, i) => [m, deals[i]])) as Record<Country, TopDeals>,
    nextSet: next ? { name: next.name, code: next.code, slug: next.slug, releasedOn: next.releasedOn } : null,
    newestSetName: newest?.name,
    newestSetCode: newest?.code,
    sealedShelf: sealedShelf(cat, sealed, new Date().toISOString().slice(0, 10)),
    boxShelf: boxShelf(cat, sealed),
    sealedKinds: SEALED_KINDS.filter((k) => k !== "Promo Pack" && sealed.some((s) => s.kind === k)).slice(0, 8),
  };
}
