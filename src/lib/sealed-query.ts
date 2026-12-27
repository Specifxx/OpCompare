// /sealed's query: parse, filter and sort, as one pure module (RiftCompare's
// sealed filters and sort, on OP's param names: q, min, max, stock, promo, kind,
// set, sort). Pure so tests/sealed-query.test.ts pins every rule, and the client
// SealedFilters/SealedSort build URLs that this parses back.
import { COUNTRIES, type Country } from "./country";
import type { SealedLite } from "./data";
import { sortPrice } from "./price";
import { usdCentsToCountry } from "./fx";
import { editDistance, norm } from "./search";

export const SEALED_SORTS = {
  featured: "Featured",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  // Owner, 2026-11-23 UX review, P0 3: price per pack and % under the market, beside price and newest.
  "per-pack": "Price per pack",
  "under-market": "Most under TCGplayer market",
  newest: "Newest set",
  name: "Name A–Z",
} as const;
export type SealedSort = keyof typeof SEALED_SORTS;

export interface SealedQuery {
  q: string;
  /** Major currency units in the visitor's market currency. */
  min: number | null;
  max: number | null;
  stock: boolean;
  promo: boolean;
  kinds: string[];
  /** Set slugs. */
  sets: string[];
  sort: SealedSort;
}

type SP = Record<string, string | string[] | undefined>;
const list = (v: string | string[] | undefined): string[] =>
  (Array.isArray(v) ? v : v ? [v] : []).flatMap((x) => x.split(",")).map((x) => x.trim()).filter(Boolean);
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const num = (v: string | string[] | undefined): number | null => {
  const n = Number.parseFloat(first(v));
  return Number.isFinite(n) && n >= 0 ? n : null;
};

export function parseSealedQuery(sp: SP): SealedQuery {
  const sort = first(sp.sort) as SealedSort;
  const min = num(sp.min);
  const max = num(sp.max);
  return {
    q: first(sp.q).trim().slice(0, 80),
    min,
    max: max != null && min != null && max < min ? null : max,
    stock: first(sp.stock) === "1",
    promo: first(sp.promo) === "1",
    kinds: [...new Set(list(sp.kind))],
    sets: [...new Set(list(sp.set))],
    sort: sort in SEALED_SORTS ? sort : "featured",
  };
}

/** A filter that narrows the grid (the page is noindex,follow then; sort alone is not a filter). */
export function isSealedFiltered(q: SealedQuery): boolean {
  return Boolean(q.q || q.min != null || q.max != null || q.stock || q.promo || q.kinds.length || q.sets.length);
}

/** How many filters are active, for "Clear (N)". */
export function sealedFilterCount(q: SealedQuery): number {
  return (q.q ? 1 : 0) + (q.min != null || q.max != null ? 1 : 0) + (q.stock ? 1 : 0) + (q.promo ? 1 : 0) + q.kinds.length + q.sets.length;
}

/** The query back into URL params (repeated `kind`, csv `set`), omitting defaults. */
export function sealedParams(q: SealedQuery): URLSearchParams {
  const p = new URLSearchParams();
  if (q.q) p.set("q", q.q);
  if (q.min != null) p.set("min", String(q.min));
  if (q.max != null) p.set("max", String(q.max));
  if (q.stock) p.set("stock", "1");
  if (q.promo) p.set("promo", "1");
  for (const k of q.kinds) p.append("kind", k);
  if (q.sets.length) p.set("set", q.sets.join(","));
  if (q.sort !== "featured") p.set("sort", q.sort);
  return p;
}

const RETAIL_ORDER = [
  "Booster Box", "Booster Case", "Booster Pack", "Sleeved Booster Pack", "Double Pack Set", "Starter Deck", "Display", "Display Case",
  "Premium Collection", "Gift Collection", "Illustration Box", "Tin Pack Set", "Devil Fruits Collection", "DON!! Pack", "Collection",
];
const rank = (k: string) => (RETAIL_ORDER.indexOf(k) === -1 ? 99 : RETAIL_ORDER.indexOf(k));

export interface SealedCtx {
  country: Country;
  /** Set slug of a set id; undefined when the product has no set. */
  setSlugOf: (setId: number | null) => string | undefined;
  /** Set release date (YYYY-MM-DD) of a set id. */
  setReleased: (setId: number | null) => string | undefined;
  /** The set's code and name ("OP13 Carrying On His Will"), so a search for "OP13" or the set's name finds its product. */
  setTextOf?: (setId: number | null) => string | undefined;
}

/** In stock here: a listing in the visitor's market. */
export const inStockHere = (s: SealedLite, country: Country): boolean => s.low[country] != null;

export function filterSealed(rows: SealedLite[], q: SealedQuery, ctx: SealedCtx): SealedLite[] {
  const needle = q.q;
  const kinds = new Set(q.kinds);
  const sets = new Set(q.sets);
  return rows.filter((s) => {
    // Tournament promo packs are hidden unless asked for, or their kind is picked.
    if (s.kind === "Promo Pack" && !q.promo && !kinds.has("Promo Pack")) return false;
    if (kinds.size && !kinds.has(s.kind)) return false;
    if (sets.size) {
      const slug = ctx.setSlugOf(s.setId);
      if (!slug || !sets.has(slug)) return false;
    }
    if (q.stock && !inStockHere(s, ctx.country)) return false;
    if (needle && !sealedNameMatches(s.name, needle, sealedExtraText(s, ctx.setTextOf?.(s.setId)))) return false;
    if (q.min != null || q.max != null) {
      const cents = sortPrice(s, ctx.country);
      if (cents == null) return false;
      if (q.min != null && cents < q.min * 100) return false;
      if (q.max != null && cents > q.max * 100) return false;
    }
    return true;
  });
}

export function sortSealed(rows: SealedLite[], sort: SealedSort, ctx: SealedCtx): SealedLite[] {
  const rel = (s: SealedLite) => s.releasedOn ?? ctx.setReleased(s.setId) ?? "";
  const out = [...rows];
  out.sort((a, b) => {
    switch (sort) {
      case "price-asc":
        return (sortPrice(a, ctx.country) ?? Infinity) - (sortPrice(b, ctx.country) ?? Infinity) || a.id - b.id;
      case "price-desc":
        return (sortPrice(b, ctx.country) ?? -1) - (sortPrice(a, ctx.country) ?? -1) || a.id - b.id;
      case "per-pack":
        return (perPack(a, ctx.country) ?? Infinity) - (perPack(b, ctx.country) ?? Infinity) || a.id - b.id;
      case "under-market":
        return (underMarket(b, ctx.country) ?? -Infinity) - (underMarket(a, ctx.country) ?? -Infinity) || a.id - b.id;
      case "newest":
        return rel(b).localeCompare(rel(a)) || a.id - b.id;
      case "name":
        return a.name.localeCompare(b.name) || a.id - b.id;
      default:
        return rank(a.kind) - rank(b.kind) || rel(b).localeCompare(rel(a)) || a.id - b.id;
    }
  });
  return out;
}

/** The market's currency code, for the price filter's label. */
export const sealedCurrency = (country: Country): string => COUNTRIES[country].currency;

/** The cheapest in-stock price here divided by the packs inside; null without a price or a pack count. */
export function perPack(s: SealedLite, country: Country): number | null {
  const low = s.low[country];
  return low != null && s.packCount && s.packCount > 0 ? low / s.packCount : null;
}

/**
 * How far the cheapest in-stock price here sits under TCGplayer's market price (0.2 = 20% under), for ORDERING only: outside the
 * US the market price is converted at the indicative rate (lib/fx.ts) and never shown converted. Null without both prices.
 */
export function underMarket(s: SealedLite, country: Country): number | null {
  const low = s.low[country];
  if (low == null || s.marketUsd == null || s.marketUsd <= 0) return null;
  const ref = usdCentsToCountry(s.marketUsd, country);
  return ref > 0 ? 1 - low / ref : null;
}

// What people type for sealed product (owner, 2026-11-23 UX review, P0 5: synonyms such as BB, and typos).
const SEALED_SYNONYMS: Record<string, string> = {
  bb: "booster box",
  bbox: "booster box",
  boosterbox: "booster box",
  sd: "starter deck",
  st: "starter deck",
  starter: "starter deck",
  dp: "double pack",
  pb: "premium booster",
  prb: "premium booster",
};

/**
 * Set codes as people type them: "OP-13", "op 13", "OP13", "op1", "ST-15", "prb 01", "EB-02" all become one word ("op13", "op01",
 * "st15", "prb01", "eb02"), on both the query and the product's text, so a code always meets itself.
 */
export function joinSetCodes(s: string): string {
  return s.replace(/\b(op|st|eb|peb|prb|sd|lt)\s?(\d{1,2})\b/g, (_m, p: string, d: string) => `${p}${d.padStart(2, "0")}`);
}

/** The words a product is found by besides its name: its kind and its set's code and name (owner, 2026-11-26: "OP13 booster box" found nothing). */
export function sealedExtraText(s: Pick<SealedLite, "kind">, setText: string | undefined): string {
  return `${s.kind} ${setText ?? ""}`;
}

/**
 * Every query word (after synonyms) matches a word of the name or of `extra` (the kind, set code and set name): exactly, as a
 * prefix, or within one edit (two for 7+ letters). Set codes are joined first ("op 13" = "op13").
 */
export function sealedNameMatches(name: string, query: string, extra = ""): boolean {
  const qn = joinSetCodes(norm(query));
  if (!qn) return true;
  const nn = joinSetCodes(norm(name));
  if (nn.includes(qn)) return true;
  const hay = extra ? `${nn} ${joinSetCodes(norm(extra))}` : nn;
  const words = qn.split(" ").flatMap((w) => (SEALED_SYNONYMS[w] ?? w).split(" "));
  const nameWords = hay.split(" ");
  return words.every((w) =>
    // Typos only in words of letters: "op13" is never "op12" one edit away.
    nameWords.some((t) => t === w || t.startsWith(w) || (w.length >= 4 && !/\d/.test(w) && editDistance(w, t, w.length >= 7 ? 2 : 1) <= (w.length >= 7 ? 2 : 1))),
  );
}

/** A query that asks for event or promo packs by name; otherwise tournament promo packs rank last in a search. */
const PROMO_WORDS = /\b(promo|event|tournament|pre ?release|celebration|anniversary|championship|treasure cup|regional)\b/;

/**
 * The header box's and /browse's sealed answer to a text search (owner, 2026-11-26: "you can't search any sealed products"): every
 * product whose name, kind, set code or set name matches, ordered by how well the name matches, then retail kind (box before case
 * before pack), then newest set, then market value. Tournament promo packs come last unless the words ask for them.
 */
export function searchSealed(rows: SealedLite[], query: string, ctx: Pick<SealedCtx, "setTextOf" | "setReleased" | "country">): SealedLite[] {
  const qn = joinSetCodes(norm(query));
  if (qn.replace(/\s/g, "").length < 2) return [];
  const promo = PROMO_WORDS.test(qn);
  const hits = rows.filter((s) => sealedNameMatches(s.name, query, sealedExtraText(s, ctx.setTextOf?.(s.setId))));
  const score = (s: SealedLite) => {
    const nn = joinSetCodes(norm(s.name));
    return (nn === qn ? 4 : nn.startsWith(qn) ? 3 : nn.includes(qn) ? 2 : 0) + (s.kind === "Promo Pack" && !promo ? -10 : 0);
  };
  const rel = (s: SealedLite) => s.releasedOn ?? ctx.setReleased(s.setId) ?? "";
  return hits
    .map((s) => ({ s, k: score(s) }))
    .sort((a, b) => b.k - a.k || rank(a.s.kind) - rank(b.s.kind) || rel(b.s).localeCompare(rel(a.s)) || (b.s.marketUsd ?? 0) - (a.s.marketUsd ?? 0) || a.s.id - b.s.id)
    .map((x) => x.s);
}

/** Words that say the visitor wants sealed product, so the header box lists sealed rows first. */
export function wantsSealed(query: string): boolean {
  const words = joinSetCodes(norm(query)).split(" ");
  return words.some((w) => /^(box|boxes|booster|boosters|case|cases|deck|decks|pack|packs|display|displays|bb|bbox|sd|dp|pb|prb|tin|collection|sealed|starter|etb|sleeved)$/.test(w));
}
