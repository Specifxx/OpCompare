// The daily check-in streak (RiftCompare's src/lib/streak.ts, the same rules): day 1 is worth 1 point, each day in a row one more, up to
// STREAK_CAP a day; a missed day starts again at 1. Pure: days are YYYY-MM-DD strings, by the Sydney calendar as on every site.

export const STREAK_CAP = 10;

/** What day `n` of a streak (1-based) is worth. */
export function streakDayPoints(n: number): number {
  if (!Number.isFinite(n) || n < 1) return 0;
  return Math.min(Math.floor(n), STREAK_CAP);
}

function dayNumber(day: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const t = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(t) ? Math.round(t / 86_400_000) : null;
}

/** Each check-in day (YYYY-MM-DD, any order, duplicates ignored) with its place in its streak, oldest first. */
export function streakRuns(days: string[]): { day: string; n: number; points: number }[] {
  const uniq = [...new Set(days)].map((d) => ({ d, k: dayNumber(d) })).filter((x): x is { d: string; k: number } => x.k !== null);
  uniq.sort((a, b) => a.k - b.k);
  const out: { day: string; n: number; points: number }[] = [];
  let prev: number | null = null;
  let n = 0;
  for (const { d, k } of uniq) {
    n = prev !== null && k === prev + 1 ? n + 1 : 1;
    prev = k;
    out.push({ day: d, n, points: streakDayPoints(n) });
  }
  return out;
}

/** Total streak points for a set of check-in days. */
export function streakPoints(days: string[]): number {
  return streakRuns(days).reduce((s, r) => s + r.points, 0);
}

/** The current streak: consecutive days ending today, or yesterday when today is not checked in yet. */
export function currentStreak(days: string[], today: string): number {
  const t = dayNumber(today);
  if (t === null) return 0;
  const set = new Set(days.map(dayNumber).filter((k): k is number => k !== null));
  let k = set.has(t) ? t : t - 1;
  let n = 0;
  while (set.has(k)) {
    n++;
    k--;
  }
  return n;
}

/** What a check-in today is (or was) worth, and what tomorrow's will be if the streak holds. */
export function streakOutlook(days: string[], today: string): { streak: number; checkedInToday: boolean; today: number; tomorrow: number } {
  const checkedInToday = days.includes(today);
  const streak = currentStreak(days, today);
  const todayN = checkedInToday ? streak : streak + 1;
  return { streak, checkedInToday, today: streakDayPoints(todayN), tomorrow: streakDayPoints(todayN + 1) };
}
