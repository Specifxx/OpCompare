// THE SMART AD TEST (owner, 2026-12-11: "for other websites like OP Compare, we can test other ad types. It doesn't have to be as
// intrusive. It could be more subtle. It could be more smart. It could be more attention gathering, but doesn't affect the
// usability"). MTG Compare and DexCompare test an intrusive pop-up the same fortnight and RiftCompare is the untouched control; OP
// Compare tests three calm formats against a holdout. Four arms, 25% each, sticky per browser (localStorage `oc-ads`):
//
//   "hold"  nothing new: today's site. The control.
//   "fit"   CONTEXTUAL: under the price comparison of a card or sealed page, a small "Goes with this" row built from the product
//           itself. A card page offers its set's booster box (pull it yourself) and graded copies on eBay; a sealed page offers the
//           three dearest cards in its set (what is worth pulling) and that set's singles on eBay.
//   "picks" TAILORED: a "Picked for you" row (card, sealed and home pages) built from the sets this browser looked at (localStorage
//           `op:ad-sets`, written on every card and sealed page in every arm, never sent anywhere): each set's booster box and its
//           dearest card; popular sealed fills the rest.
//   "bar"   THE RIGHT MOMENT: a slim one-line bar at the foot of the screen, once a visit, only after the visitor has read the price
//           comparison and scrolled on past it without a buy click (or half a home page), 10 s into the page. This product (or the
//           top pick) on TCGplayer at its market price, and an eBay search. A ✕ closes it for the visit; it takes the visit's one
//           prompt slot (lib/prompt-slot.ts), never opens while the visitor types or a dialog is open (lib/visitor-busy.ts), never on
//           a phone's card page (its own buy bar holds the foot there), never covers the bottom nav.
//
// Every link is TCGplayer through Impact or eBay through EPN campaign 5339155912 (lib/affiliate.ts), tagged `smart_<arm>`,
// data-surface `smart_<arm>`, rel sponsored, a small "Ad" label, TCGplayer's US market price (≈ in other currencies, lib/fx.ts),
// never an eBay price of ours, never Amazon, never "the cheapest". Shown to everyone, Premium included. Nothing in the server
// HTML but an empty, height-reserved slot (CLS 0; html[data-oa] picks the reserve before first paint).
//
// COUNTED through ONE event, `op_ads` {k: "<arm>:<stage>"} (RiftCompare's A/B reader, lib/earnings/experiments.ts, lines op-fit,
// op-picks, op-bar): "seen" once a visit on any page, "shown" the first time the visit's format draws, "ad" the visit's first click
// on the format, "paid" / "buy" the visit's first paid / any buy click anywhere on the site. The decision is paid clickers per 100
// visits, each arm against "hold". Read: 11 Jan 2027 (four weeks: OP's ~2,300 visits a week give each arm ~2,300 visits, enough
// for a +33% lift on paid clickers at 6 per 100 visits and +40% at 4 per 100, as one comparison; smaller lifts read as "no
// difference". DECISIONS.md, 2026-12-11 review). Keep a winner: make ARMS hand everyone that arm. End: set
// SMART_ADS_END to the past (everyone back to "hold", the slot stays empty).
import type { CardLite, SetLite, SealedLite } from "./data";

export const SMART_ADS_KEY = "oc-ads";
export const SMART_ADS_EVENT = "op_ads";
/** Live from OP's weekly release of Mon 14 Dec 2026 (08:00 UTC); four whole weeks to Sun 10 Jan 2027. */
export const SMART_ADS_START = Date.parse("2026-12-14T00:00:00Z");
export const SMART_ADS_END = Date.parse("2027-01-11T00:00:00Z");
export const ARMS = ["hold", "fit", "picks", "bar"] as const;
export type SmartArm = (typeof ARMS)[number];

export const smartAdsLive = (now = Date.now()) => now >= SMART_ADS_START && now < SMART_ADS_END;

/**
 * Runs inline in <head> before first paint: toss the four-sided coin once per browser, then mark <html data-oa>. Outside the
 * window, with no storage, or when storage will not keep the value: no mark (the visitor is outside the test, nothing draws).
 */
export const SMART_ADS_BOOT = `(function(){try{var n=Date.now();if(n<${SMART_ADS_START}||n>=${SMART_ADS_END})return;var k=${JSON.stringify(SMART_ADS_KEY)},A=${JSON.stringify(ARMS)},a=localStorage.getItem(k);if(A.indexOf(a)<0){a=A[Math.floor(Math.random()*A.length)];localStorage.setItem(k,a);if(localStorage.getItem(k)!==a)return;}document.documentElement.setAttribute("data-oa",a);}catch(e){}})();`;

/** This visitor's arm as the boot script set it; null outside the test or off a browser. */
export function smartArm(): SmartArm | null {
  if (typeof document === "undefined") return null;
  const a = document.documentElement.getAttribute("data-oa");
  return (ARMS as readonly string[]).includes(a ?? "") ? (a as SmartArm) : null;
}

// ── The ad index (/api/smart-ads): per set, its booster box and its dearest cards; plus popular sealed. Pure. ───────────────────

export interface AdItem {
  /** A stable key: "s<id>" for sealed, "c<id>" for a card. */
  k: string;
  name: string;
  img: string;
  /** TCGplayer's US market price, cents. */
  usd: number;
  /** The plain tcgplayer.com URL (tagged in the browser by affiliateUrl). */
  tcg: string;
  /** The eBay search words. */
  q: string;
}

export interface SetAds {
  code: string;
  name: string;
  box: AdItem | null;
  chase: AdItem[];
}

export interface SmartAdIndex {
  sets: Record<string, SetAds>;
  popular: AdItem[];
}

export const CHASE_MIN_USD = 500;
export const CHASE_PER_SET = 3;
// A card's id is its TCGplayer product id (the same id its thumbnail uses): the tile opens THAT printing, the one whose market price it
// shows, never a search that lists every printing of the name.
const TCG_PRODUCT = "https://www.tcgplayer.com/product/";

// Never a case (US$1,000+ beside a single card); a set with no box offers its double pack, starter deck or pack.
const BOX_ORDER = ["Booster Box", "Double Pack Set", "Starter Deck", "Booster Pack", "Display"];

export function sealedItem(s: SealedLite): AdItem | null {
  if (s.presale || !s.imageUrl || !s.tcgplayerUrl || !(s.marketUsd && s.marketUsd > 0)) return null;
  return { k: `s${s.id}`, name: s.name, img: s.imageUrl, usd: s.marketUsd, tcg: s.tcgplayerUrl, q: `One Piece ${s.name.replace(/\s+-\s+/, " ")} English` };
}

export function cardItem(c: CardLite, thumb: (id: number) => string): AdItem | null {
  if (!c.hasImage || !(c.marketUsd && c.marketUsd >= CHASE_MIN_USD)) return null;
  const label = `${c.name}${c.number ? ` ${c.number}` : ""}`;
  const v = c.variant ? ` ${c.variant.replace(/·/g, " ").replace(/\s+/g, " ")}` : "";
  return { k: `c${c.id}`, name: `${label}${c.variant ? ` (${c.variant})` : ""}`, img: thumb(c.id), usd: c.marketUsd, tcg: `${TCG_PRODUCT}${c.id}`, q: `One Piece ${label}${v}` };
}

/** The set's main box: a Booster Box first, else the first kind in BOX_ORDER, the dearest of that kind. */
export function setBox(items: readonly SealedLite[], setId: number): AdItem | null {
  const mine = items.filter((s) => s.setId === setId);
  for (const kind of BOX_ORDER) {
    const best = mine
      .filter((s) => s.kind === kind)
      .map(sealedItem)
      .filter((x): x is AdItem => x != null)
      .sort((a, b) => b.usd - a.usd)[0];
    if (best) return best;
  }
  return null;
}

export function buildIndex(sets: readonly SetLite[], cards: readonly CardLite[], sealed: readonly SealedLite[], popular: readonly SealedLite[], thumb: (id: number) => string): SmartAdIndex {
  const chaseBySet = new Map<number, AdItem[]>();
  for (const c of [...cards].sort((a, b) => (b.marketUsd ?? 0) - (a.marketUsd ?? 0))) {
    const list = chaseBySet.get(c.setId) ?? [];
    if (list.length >= CHASE_PER_SET) continue;
    const it = cardItem(c, thumb);
    if (!it) continue;
    list.push(it);
    chaseBySet.set(c.setId, list);
  }
  const out: SmartAdIndex = { sets: {}, popular: popular.map(sealedItem).filter((x): x is AdItem => x != null).slice(0, 8) };
  for (const s of sets) {
    const box = setBox(sealed, s.id);
    const chase = chaseBySet.get(s.id) ?? [];
    if (box || chase.length) out.sets[String(s.id)] = { code: s.code, name: s.name, box, chase };
  }
  return out;
}

// ── What each arm shows. Pure. ─────────────────────────────────────────────────────────────────────────────────────────────────

/** The page a block sits on. `self` is this product as an ad item (the bar's subject), when it has a TCGplayer price. */
export interface AdContext {
  kind: "card" | "sealed" | "home";
  setId?: number | null;
  /** This product's key (k), never offered back to itself. */
  key?: string;
  self?: AdItem | null;
}

export interface AdTile {
  item: AdItem;
  /** The small line over the name: why it is here. */
  why: string;
}

export const MAX_TILES = 4;

/** "fit": the row built from this product. Null when there is nothing worth showing (fewer than two tiles). */
export function fitTiles(ctx: AdContext, idx: SmartAdIndex): AdTile[] | null {
  const set = ctx.setId != null ? idx.sets[String(ctx.setId)] : undefined;
  if (!set) return null;
  const tiles: AdTile[] = [];
  if (ctx.kind === "card") {
    if (set.box && set.box.k !== ctx.key) tiles.push({ item: set.box, why: "Pull it yourself" });
    for (const c of set.chase) if (c.k !== ctx.key && tiles.length < 3) tiles.push({ item: c, why: `Also from ${set.code}` });
  } else if (ctx.kind === "sealed") {
    for (const c of set.chase) tiles.push({ item: c, why: `Worth pulling from ${set.code}` });
    if (set.box && set.box.k !== ctx.key && tiles.length < MAX_TILES) tiles.push({ item: set.box, why: `${set.code} booster box` });
  }
  return tiles.length >= 2 ? tiles.slice(0, MAX_TILES) : null;
}

export const AD_SETS_KEY = "op:ad-sets";
export const MAX_AD_SETS = 6;

/** Newest first, one entry per set, capped. Pure. */
export function withAdSet(list: readonly number[], setId: number, max = MAX_AD_SETS): number[] {
  return [setId, ...list.filter((s) => s !== setId)].slice(0, max);
}

export function parseAdSets(raw: string | null): number[] {
  try {
    const v: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(v) ? v.filter((n): n is number => Number.isInteger(n) && n > 0).slice(0, MAX_AD_SETS) : [];
  } catch {
    return [];
  }
}

/** "picks": the sets this browser looked at (newest first), each set's box then its dearest card, then popular sealed. */
export function pickTiles(ctx: AdContext, idx: SmartAdIndex, seenSets: readonly number[]): { tiles: AdTile[]; tailored: boolean } | null {
  const tiles: AdTile[] = [];
  const used = new Set<string>(ctx.key ? [ctx.key] : []);
  const add = (item: AdItem | null | undefined, why: string) => {
    if (!item || used.has(item.k) || tiles.length >= MAX_TILES) return;
    used.add(item.k);
    tiles.push({ item, why });
  };
  for (const id of seenSets) {
    const set = idx.sets[String(id)];
    if (!set) continue;
    add(set.box, `You looked at ${set.code}`);
    add(set.chase[0], `Top card in ${set.code}`);
  }
  const tailored = tiles.length > 0;
  for (const p of idx.popular) add(p, "Popular this week");
  return tiles.length >= 2 ? { tiles, tailored } : null;
}

/** "bar": this product, else the visitor's first pick. */
export function barItem(ctx: AdContext, idx: SmartAdIndex, seenSets: readonly number[]): AdItem | null {
  if (ctx.self) return ctx.self;
  return pickTiles(ctx, idx, seenSets)?.tiles[0]?.item ?? null;
}

/** The bar may open: the page's price comparison was on screen and is now above it, 10 s in, no buy click this visit, nothing busy. */
export const BAR_DELAY_MS = 10_000;
export function barDue(p: { boardSeen: boolean; boardAbove: boolean; homeHalf: boolean; ms: number; bought: boolean; busy: boolean; slotFree: boolean }): boolean {
  if (p.bought || p.busy || !p.slotFree || p.ms < BAR_DELAY_MS) return false;
  return (p.boardSeen && p.boardAbove) || p.homeHalf;
}
