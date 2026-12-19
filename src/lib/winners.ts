// Winners & losers (owner, 2026-12-19: "Hubs + weekly movers + Reddit", the MTGStocks habit loop): one named, dated post a week of
// the One Piece singles whose TCGplayer market price rose and fell most, at /winners-losers/<yyyy-mm-dd>. The home page already has
// its daily movers (lib/home.ts recentMoves); this is the weekly post they point to. Pure (tests/winners.test.ts); the loaders are
// getWinnersWeeks / getWinnersWeek in lib/data.ts.
//
// A week ends on a THURSDAY: complete by Thursday's import, so Friday's weekly email and Discord roundup (the weekend earns most)
// carry the finished week. It compares each card's TCGplayer market price (US cents, the first field of history/days/<day>.json)
// on its Thursday with the Thursday before. A day file is append-only, so a past week never changes. A move: 10%+ either way, not
// a +300% / −80% jump (a mismatched listing), and US$3+ on one of the two days, so a 20-cent common is never a "winner".
export const MIN_PCT = 10;
export const OUTLIER_SPIKE = 300;
export const OUTLIER_DROP = 80;
export const FLOOR_CENTS = 300;
export const TAKE = 10;
/** A week with fewer moves than this (both sides together) is noindex and out of the sitemap. */
export const EDITION_MIN_MOVES = 6;

const DAY_MS = 86_400_000;
const dayMs = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);
const isoOf = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

export function isEditionIso(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const t = dayMs(iso);
  return Number.isFinite(t) && isoOf(t) === iso && new Date(t).getUTCDay() === 4;
}

export const weekBefore = (iso: string): string => isoOf(dayMs(iso) - 7 * DAY_MS);

/** The weeks the history holds in full, newest first: Thursdays whose own day and the one a week before are both recorded. */
export function editionIsos(days: readonly string[]): string[] {
  const have = new Set(days.map((d) => d.slice(0, 10)));
  return [...have].filter((d) => isEditionIso(d) && have.has(weekBefore(d))).sort().reverse();
}

export interface WeekMove {
  id: number;
  before: number;
  after: number;
  pct: number;
}

/** The moves between two days' prices (US cents by product id) for the ids in `only` (the cards), by the rules at the top. */
export function weekMoves(before: ReadonlyMap<number, number>, after: ReadonlyMap<number, number>, only: ReadonlySet<number>, { floor = FLOOR_CENTS, take = TAKE } = {}) {
  const all: WeekMove[] = [];
  let compared = 0;
  for (const [id, a] of before) {
    if (!only.has(id)) continue;
    const b = after.get(id);
    if (b == null || a <= 0 || b <= 0) continue;
    compared++;
    const pct = ((b - a) / a) * 100;
    if (Math.abs(pct) < MIN_PCT || pct >= OUTLIER_SPIKE || pct <= -OUTLIER_DROP || Math.max(a, b) < floor) continue;
    all.push({ id, before: a, after: b, pct: Math.round(pct) });
  }
  return {
    compared,
    winners: all.filter((m) => m.pct > 0).sort((x, y) => y.pct - x.pct || x.id - y.id).slice(0, take),
    losers: all.filter((m) => m.pct < 0).sort((x, y) => x.pct - y.pct || x.id - y.id).slice(0, take),
  };
}

/** A day file's TCGplayer market prices (the first field of each tuple), by product id. */
export function marketPrices(p: Record<string, (number | null)[]> | undefined): Map<number, number> {
  const out = new Map<number, number>();
  for (const [id, t] of Object.entries(p ?? {})) if (typeof t[0] === "number") out.set(Number(id), t[0]);
  return out;
}

export const editionIndexable = (e: { winners: unknown[]; losers: unknown[] }): boolean => e.winners.length + e.losers.length >= EDITION_MIN_MOVES;

export function editionName(iso: string): string {
  const d = new Date(dayMs(iso));
  return `Week to ${d.getUTCDate()} ${d.toLocaleString("en-GB", { month: "short", timeZone: "UTC" })} ${d.getUTCFullYear()}`;
}

export const editionPath = (iso: string): string => `/winners-losers/${iso}`;
