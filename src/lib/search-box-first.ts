// SEARCH GOES TO THE BOX (owner, 2026-12-18: "we need boxes and cases everywhere"; boxes and cases plan W3; RiftCompare's
// lib/search-box-first.ts on OP's data). OP's header search already lists sealed first when the words ask for it ("OP13 booster
// box", since 26 Nov). New here: a query that names a SET ("OP13", "op-13", "carrying on his will") or a sealed type leads with that
// set's CASE, then its BOOSTER BOX (lib/sealed-rank.ts order: popular set first, then case, box, bundle), only rows with a live price
// (TCGplayer's market price or a store in stock here), and the dropdown puts sealed first. Any other query keeps today's order.
// Pure; /api/search calls it on the matches it already made (no new read). From BX_START (Tue 22 Dec) on; before that, today's order.
import type { Country } from "./country";
import type { SealedLite, SetLite } from "./data";
import { orderSealed } from "./sealed-rank";
import { joinSetCodes, wantsSealed } from "./sealed-query";
import { norm } from "./search";
import { BX_START } from "./bx-boot";

/** The set id the query names (by code, name or slug), or null. A name needs 5+ letters, so "op" alone names nothing. Pure. */
export function setOfQuery(q: string, sets: readonly Pick<SetLite, "id" | "code" | "name" | "slug">[]): number | null {
  const f = ` ${joinSetCodes(norm(q))} `;
  for (const s of sets) {
    const code = joinSetCodes(norm(s.code));
    if (code.replace(/\s/g, "").length >= 3 && f.includes(` ${code} `)) return s.id;
  }
  for (const s of sets) {
    const names = [norm(s.name), norm(s.slug.replace(/-/g, " "))].filter((n) => n.length >= 5);
    if (names.some((n) => f.includes(` ${n} `))) return s.id;
  }
  return null;
}

const live = (s: SealedLite, country: Country) => !s.presale ? (s.marketUsd ?? 0) > 0 || s.low[country] != null : s.low[country] != null;

/** Reorder the sealed matches: the named set's case and box (or, for a type word alone, the most popular set's) lead. Pure. */
export function boxFirst(
  matches: readonly SealedLite[],
  q: string,
  ctx: { sets: readonly Pick<SetLite, "id" | "code" | "name" | "slug">[]; country: Country; now?: number },
): { sealed: SealedLite[]; lead: number } {
  if ((ctx.now ?? Date.now()) < Date.parse(BX_START) || matches.length === 0) return { sealed: [...matches], lead: 0 };
  const set = setOfQuery(q, ctx.sets);
  if (set == null && !wantsSealed(q)) return { sealed: [...matches], lead: 0 };
  // Popularity inside the search: stores in stock here, then TCGplayer's market price (a dearer box is the bigger click).
  const pop = (s: SealedLite) => (s.stores[ctx.country] ?? 0) * 1000 + Math.round((s.marketUsd ?? 0) / 100);
  const ranked = orderSealed(matches, (s) => ({ set: s.setId != null ? String(s.setId) : null, type: `${s.kind} ${s.name}`, pop: pop(s), live: live(s, ctx.country) }), {
    limit: 2,
    tiers: [0, 1],
    firstSet: set != null ? String(set) : null,
  });
  const lead = set != null ? ranked.filter((s) => s.setId === set) : ranked;
  return { sealed: [...lead, ...matches.filter((s) => !lead.includes(s))], lead: lead.length };
}
