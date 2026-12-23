// The graded price guide, /graded (DECISIONS.md, "Graded price guide",
// 2026-10-27): every One Piece card with a live graded slab on eBay in the
// visitor's market, its cheapest PSA 10, PSA 9, BGS and CGC listing and
// TCGplayer's raw market price beside it. The card page shows the same slabs
// one card at a time under its Graded tab; this answers "what is a PSA 10 X
// worth" across the catalogue. Asking prices of live listings, never sales.
// Pure; getGradedGuide (data.ts) feeds it the snapshot.
import { COUNTRIES, type Country } from "./country";
import { fixedShortDate, money, usd } from "./format";
import { usdCentsToCountry } from "./fx";
import { PANEL_MAX_AGE_HOURS, type PanelGraded } from "./listing-panel";
import { SITE_NAME } from "./site";
import { cardName, halfAtMost } from "./wanted-card";

export const GUIDE_GRADES = ["PSA 10", "PSA 9", "BGS 10", "BGS 9.5", "CGC 10"] as const;
/**
 * Rows kept (priciest first). 250 until 2026-12-23, when the US had 434 cards with a slab: the 184 left out were the cheap ones, and the
 * page said "every card". A row is about 200 bytes, so the cache entry stays near 100 KB.
 */
export const GRADED_GUIDE_MAX = 600;
/** A PSA 10 asked at more than this many times the ungraded price is one seller's hope, not what a PSA 10 costs. */
const MAX_TIMES_RAW = 10;

export interface GradedGuideCard {
  id: number;
  slug: string;
  name: string;
  number: string | null;
  variant: string | null;
  marketUsd: number | null;
}

export interface GradedGuideRow {
  slug: string;
  name: string;
  number: string | null;
  variant: string | null;
  /** TCGplayer's raw market price, US cents. */
  marketUsd: number | null;
  currency: string;
  /** Grade label → cheapest live item price in the market's currency, cents. */
  prices: Record<string, number>;
  top: { grade: string; cents: number };
  /** When the cheapest PSA 10 was read (ms); null without one, or when the capture kept no time. */
  tenAt: number | null;
}

/** "PSA 10", "BGS 9.5"; null when the slab names no grader or grade. */
export function gradeKey(grader: string | null | undefined, grade: string | null | undefined): string | null {
  const g = (grader ?? "").trim().toUpperCase();
  const n = Number((grade ?? "").trim());
  if (!g || !Number.isFinite(n) || n <= 0) return null;
  return `${g} ${Number.isInteger(n) ? n : n.toFixed(1)}`;
}

const gradeNum = (k: string) => Number(k.split(" ").pop());

export function gradedGuideRows(
  graded: Record<string, PanelGraded[]>,
  cards: ReadonlyMap<number, GradedGuideCard>,
  market: Country,
  now: number = Date.now(),
): GradedGuideRow[] {
  const maxAge = PANEL_MAX_AGE_HOURS * 3_600_000;
  const out: GradedGuideRow[] = [];
  for (const [id, slabs] of Object.entries(graded)) {
    const card = cards.get(Number(id));
    if (!card) continue;
    const prices: Record<string, number> = {};
    let tenAt: number | null = null;
    let currency = "";
    for (const s of slabs) {
      if (s.market !== market || !(s.priceCents > 0)) continue;
      if (s.u != null && now - s.u > maxAge) continue;
      const k = gradeKey(s.grader, s.grade);
      if (!k) continue;
      currency ||= s.currency;
      if (s.currency !== currency) continue;
      if (prices[k] != null && s.priceCents >= prices[k]) continue;
      prices[k] = s.priceCents;
      if (k === "PSA 10") tenAt = s.u ?? null;
    }
    const grades = Object.keys(prices).sort((a, b) => gradeNum(b) - gradeNum(a) || a.localeCompare(b));
    if (!grades.length) continue;
    const best = prices["PSA 10"] != null ? "PSA 10" : grades[0];
    out.push({ slug: card.slug, name: card.name, number: card.number, variant: card.variant, marketUsd: card.marketUsd, currency, prices, top: { grade: best, cents: prices[best] }, tenAt });
  }
  return out.sort((a, b) => b.top.cents - a.top.cents || a.name.localeCompare(b.name)).slice(0, GRADED_GUIDE_MAX);
}

/**
 * The page's first sentences (AI answers, 2026-12-23; DECISIONS.md "The lists open with a price"): the most searched card with a PSA 10
 * for sale, that price, the day and the ungraded price beside it, then what half of the PSA 10s start at. `searched` is card slugs, most
 * searched first. A PSA 10 asked under the ungraded price or at many times it is passed over. Null when neither sentence can be said.
 */
export function gradedAnswer(rows: readonly GradedGuideRow[], searched: readonly string[], market: Country): string | null {
  const { currency, place } = COUNTRIES[market];
  const tens = rows.filter((r) => r.prices["PSA 10"] != null && r.currency === currency);
  const bySlug = new Map(tens.map((r) => [r.slug, r]));
  const pick = searched
    .flatMap((slug) => bySlug.get(slug) ?? [])
    .find((r) => {
      const raw = r.marketUsd != null ? usdCentsToCountry(r.marketUsd, market) : null;
      return r.tenAt != null && raw != null && r.prices["PSA 10"] > raw && r.prices["PSA 10"] <= raw * MAX_TIMES_RAW;
    });
  const day = (ms: number) => fixedShortDate(new Date(ms).toISOString());
  const said: string[] = [];
  if (pick?.tenAt != null) {
    said.push(
      `The cheapest PSA 10 of ${cardName(pick)}, one of ${SITE_NAME}'s most searched cards, is ${money(pick.prices["PSA 10"], market)} on eBay, ` +
        `checked ${day(pick.tenAt)}; its ungraded market price is ${usd(pick.marketUsd)}.`,
    );
  }
  // A list cut at the cap has lost its cheapest cards: half of it says nothing about all of them.
  const half = rows.length < GRADED_GUIDE_MAX ? halfAtMost(tens.map((r) => r.prices["PSA 10"])) : null;
  const last = Math.max(0, ...tens.map((r) => r.tenAt ?? 0));
  if (half != null && last > 0) {
    said.push(`${said.length ? "Half" : `As of ${day(last)}, half`} of the ${tens.length} cards we found a PSA 10 of in ${place} start at ${money(half, market)} or less.`);
  }
  return said.length ? said.join(" ") : null;
}
