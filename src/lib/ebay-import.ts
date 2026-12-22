// The eBay pass: search eBay for the (product, market) pairs that are due, and
// write each pair's result as soon as its search completes. Script-side only —
// run by scripts/ebay.ts from .github/workflows/ebay-prices.yml (12:37
// UTC), never from a page, a route or the store import.
//
// Partial-run safety (lib/ebay-plan.ts pairWrite): a COMPLETED search upserts
// the pair's row (match) or deletes it (no match); a failed, 429'd or
// budget-refused search touches nothing, so the pair stays due and a run cut
// short never removes a live price. Nothing is ever replaced wholesale.
//
// This pass does not aggregate, record history or revalidate: the 07:07 and
// 19:07 store import does all three with the fresh eBay rows.
import { readFileSync } from "node:fs";
import path from "node:path";
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { SEALED_VIEW_PREFIX } from "./card-views";
import { pub } from "./pubdb";
import type { Country } from "./country";
import { convertUsdCents, toUsdCents } from "./fx";
import { buildCardIndex, type SealedRef } from "./match";
import { SNAPSHOT_FRESH_MS } from "./price-snapshot";
import { EBAY_MARKETPLACE, capEbayBudget, ebaySpentThisRun, isEbayRateLimited, primeEbayBudget, searchBrowse, type BrowseItem, type BrowseResult } from "./ebay";
import {
  CARD_GAMES_CATEGORY,
  CARD_LIMIT,
  SEALED_LIMIT,
  cardFilter,
  cardQuery,
  englishAspect,
  englishListings,
  languageInDoubt,
  pickListing,
  screenItems,
  sealedFilter,
  selfMatches,
  sealedQuery,
  panelListings,
  screenGraded,
  type ChooseTarget,
  type EbayListing,
  type GradedListing,
} from "./ebay-match";
import {
  DAILY_CALL_CAP,
  DEFAULT_MIN_VALUE_CENTS,
  HOT_DEMAND_POINTS,
  SEALED_MIN_CENTS,
  SINGLES_ABS_MIN_CENTS,
  demandPoints,
  singlesFloor,
  fillPairs,
  TOPUP_MAX_CALLS,
  marketScope,
  EBAY_MARKETS,
  FOREIGN_SPEND_BUDGET,
  FailureBreaker,
  combineQueries,
  duePairs,
  envInt,
  isLaunch,
  pairKey,
  pairWrite,
  parseOnlyMarket,
  quotaDayStart,
  planRun,
  tierOf,
  type EbayMarket,
  type Pair,
  type PlanProduct,
  type QueryStatus,
  type Tier,
} from "./ebay-plan";

type Log = (...a: unknown[]) => void;

export interface MarketStats {
  due: number;
  planned: number;
  searched: number; // completed
  matched: number;
  deleted: number; // completed with no match, and a row was removed
  failed: number; // not completed (error, timeout, 429, budget)
  singles: number; // singles searches completed
  retries: number; // singles whose strict query returned 0
}

export interface EbayPassSummary {
  remainingStart: number | null;
  dailyLimit: number;
  reset: string | null;
  budget: number;
  spent: number;
  modelled: number;
  byMarket: Record<string, MarketStats>;
  /** Oldest checkedAt age (hours) per "market:tier" over every eligible pair; null = some pair never searched. */
  tierSlip: Record<string, { oldestHours: number | null; neverSearched: number; pairs: number }>;
  latched: "429" | "budget" | "failures" | null;
  /** Pairs whose search completed (matched or not), over every market. */
  completed: number;
  /** Why the failure breaker stopped the run. */
  breaker?: string;
  /** Singles never searched because their own canonical title can't match them. */
  unmatchable: number;
  /** Unpriced launch products with / without a store reference price. */
  unpriced: { withRef: number; withoutRef: number };
  foreignSpendWarning: boolean;
  tokenRefused?: true;
  collisions: number;
  derivedCA: { written: number; deleted: number };
  rejects: Record<string, number>;
}

/** Buy clicks are counted over this many days (data/demand.json's long window). */
export const CLICK_WINDOW_DAYS = 28;
/** A click of the last 7 days counts this many times more (it is in both windows: recent demand weighs more). */
export const RECENT_CLICK_WEIGHT = 2;

/** Buy clicks per product slug from a demand file ({ clicks: { slug: [28 days, 7 days] } }): 28-day + RECENT_CLICK_WEIGHT × 7-day. */
export function buyClicksFrom(demand: { clicks?: Record<string, readonly number[] | undefined> } | null | undefined): Map<string, number> {
  const out = new Map<string, number>();
  for (const [slug, v] of Object.entries(demand?.clicks ?? {})) {
    const n = Math.max(0, Number(v?.[0]) || 0) + RECENT_CLICK_WEIGHT * Math.max(0, Number(v?.[1]) || 0);
    if (n > 0) out.set(slug, n);
  }
  return out;
}

function readBuyClicks(file = path.join(process.cwd(), "data", "demand.json")): Map<string, number> {
  try {
    return buyClicksFrom(JSON.parse(readFileSync(file, "utf8")));
  } catch {
    return new Map();
  }
}

/** Our own spend over the last 24h + this much slack before we suspect someone else spends this keyset. */
export const FOREIGN_SPEND_SLACK = 300;

/**
 * dailyLimit − remaining > ourSpend24h + slack + the other site's allowance →
 * something else is spending this keyset. The keyset is SHARED with another
 * site by design (owner, 2026-10-07: the key's 5,000 a day are split, OP Compare
 * takes DAILY_CALL_CAP of them), so that site's share is expected, not foreign;
 * only use beyond it, such as a pasted RiftCompare keyset, trips the warning.
 */
export function foreignSpend(
  remaining: number | null,
  dailyLimit: number,
  ourSpend24h: number,
  otherSiteAllowance: number = Math.max(0, dailyLimit - DAILY_CALL_CAP),
): boolean {
  if (remaining == null) return false;
  return dailyLimit - remaining > ourSpend24h + FOREIGN_SPEND_SLACK + otherSiteAllowance;
}

interface CardRow {
  id: number;
  name: string;
  number: string | null;
  variant: string | null;
  marketUsd: number | null;
  refUsd: number | null;
  setName: string | null;
}
interface SealedRow {
  id: number;
  name: string;
  marketUsd: number | null;
  refUsd: number | null;
  /** The cheapest shop with it in stock, per market, in US cents (ebay-match.ts sealedFloorUsd). */
  shopUsd: Partial<Record<string, number>>;
}

/** A GitHub Actions annotation, shown on the run's summary page (never carries a secret). */
const annotate = (level: "warning" | "error", title: string, msg: string) => console.log(`::${level} title=${title}::${msg}`);

const emptyStats = (): MarketStats => ({ due: 0, planned: 0, searched: 0, matched: 0, deleted: 0, failed: 0, singles: 0, retries: 0 });

export async function runEbayPass(
  log: Log,
  opts: { now?: Date; onProgress?: (spent: number) => Promise<void> } = {},
): Promise<EbayPassSummary> {
  const now = opts.now ?? new Date();
  const only = parseOnlyMarket(process.env.EBAY_ONLY_MARKET);
  const force = process.env.EBAY_FORCE === "1";
  const fixedFloor = envInt(process.env.EBAY_MIN_VALUE_CENTS);

  // Our own spend in the current eBay quota day, 07:00 UTC to 07:00 UTC (every eBay run records `spent`, also when
  // it throws). It bounds the budget when eBay's live count can't be read, and
  // it is what the foreign-spend check compares eBay's used count with.
  const recent = await prisma.importRun.findMany({
    where: { kind: "ebay", startedAt: { gte: quotaDayStart(now) } },
    select: { summary: true },
  });
  const ourSpend24h = recent.reduce((s, r) => s + (Number((r.summary as { spent?: unknown } | null)?.spent) || 0), 0);

  const prime = await primeEbayBudget((m) => log(m), { ourSpend24h });
  const summary: EbayPassSummary = {
    remainingStart: prime.remaining,
    dailyLimit: prime.dailyLimit,
    reset: prime.reset,
    budget: prime.budget,
    spent: 0,
    modelled: 0,
    byMarket: {},
    tierSlip: {},
    latched: null,
    completed: 0,
    unmatchable: 0,
    unpriced: { withRef: 0, withoutRef: 0 },
    foreignSpendWarning: false,
    collisions: 0,
    derivedCA: { written: 0, deleted: 0 },
    rejects: {},
  };
  if (prime.tokenRefused) {
    summary.tokenRefused = true;
    return summary;
  }

  // ── Foreign-spend check (the shared-keyset guard) ──────────────────────────
  // A pasted RiftCompare keyset would otherwise spend RiftCompare's quota on
  // every run with nothing failing: annotate the run, and spend only a sample.
  // The other site's allowance is whatever the day leaves after OUR cap (EBAY_MAX_CALLS): since
  // 2026-12-09 OP takes 1,900 of the Compare Empire keyset's 5,000 and Compare Empire 2,900, so the
  // old default (limit − DAILY_CALL_CAP = 2,500) called Compare Empire's own share foreign and cut
  // every run to FOREIGN_SPEND_BUDGET calls.
  if (foreignSpend(prime.remaining, prime.dailyLimit, ourSpend24h, Math.max(0, prime.dailyLimit - prime.cap))) {
    summary.foreignSpendWarning = true;
    summary.budget = capEbayBudget(FOREIGN_SPEND_BUDGET);
    const msg =
      `another app is spending this keyset — check EBAY_CLIENT_ID/SECRET are OP Compare's own ` +
      `(used ${prime.dailyLimit - (prime.remaining ?? 0)} of ${prime.dailyLimit}; our last 24h: ${ourSpend24h}). ` +
      `This run spends at most ${FOREIGN_SPEND_BUDGET} calls.`;
    log(`⚠ ${msg}`);
    annotate("warning", "eBay keyset", msg);
  }

  // ── Products ───────────────────────────────────────────────────────────────
  const [cardsRaw, sealedRaw, checkRows] = await Promise.all([
    pub.card.findMany({
      select: { id: true, slug: true, name: true, number: true, variant: true, marketUsd: true, set: { select: { code: true, name: true, releasedOn: true } } },
    }),
    pub.sealed.findMany({
      select: { id: true, slug: true, name: true, kind: true, marketUsd: true, releasedOn: true, presale: true, set: { select: { code: true, name: true, releasedOn: true } } },
    }),
    pub.ebayCheck.findMany({ select: { productId: true, market: true, checkedAt: true, matched: true } }),
  ]);
  // The FULL index, as the store import builds it: a title that fits another printing is a miss.
  const idx = buildCardIndex(cardsRaw.filter((c) => c.number).map((c) => ({ ...c, setCode: c.set.code, setName: c.set.name })));
  const sealedRefs: SealedRef[] = sealedRaw.map((s) => ({ id: s.id, name: s.name, kind: s.kind as SealedRef["kind"], setCode: s.set?.code ?? null, setName: s.set?.name ?? null }));

  // Unpriced products in a launch window are judged against the cheapest
  // non-eBay offer in any market (RiftCompare's trustedRef); without one they
  // are not searched at all.
  const cardLaunch = new Map(cardsRaw.map((c) => [c.id, isLaunch(c.set.releasedOn, false, now)]));
  const sealedLaunch = new Map(sealedRaw.map((s) => [s.id, isLaunch(s.releasedOn ?? s.set?.releasedOn, s.presale, now)]));
  const unpricedIds = [
    ...cardsRaw.filter((c) => c.marketUsd == null && c.number && cardLaunch.get(c.id)).map((c) => c.id),
    ...sealedRaw.filter((s) => s.marketUsd == null && sealedLaunch.get(s.id)).map((s) => s.id),
  ];
  const refUsd = new Map<number, number>();
  if (unpricedIds.length) {
    const offers = await pub.offer.findMany({
      where: { productId: { in: unpricedIds }, NOT: { source: { startsWith: "ebay" } } },
      select: { productId: true, priceCents: true, currency: true },
    });
    for (const o of offers) {
      const usd = toUsdCents(o.priceCents, o.currency);
      if (usd > 0 && usd < (refUsd.get(o.productId) ?? Infinity)) refUsd.set(o.productId, usd);
    }
  }
  summary.unpriced = { withRef: unpricedIds.filter((id) => refUsd.has(id)).length, withoutRef: unpricedIds.filter((id) => !refUsd.has(id)).length };

  const cards = new Map<number, CardRow>(
    cardsRaw.map((c) => [c.id, { id: c.id, name: c.name, number: c.number, variant: c.variant, marketUsd: c.marketUsd, refUsd: refUsd.get(c.id) ?? null, setName: c.set.name }]),
  );
  const sealed = new Map<number, SealedRow>(sealedRaw.map((s) => [s.id, { id: s.id, name: s.name, marketUsd: s.marketUsd, refUsd: refUsd.get(s.id) ?? null, shopUsd: {} }]));
  const shopOffers = await pub.offer.findMany({
    where: { productId: { in: [...sealed.keys()] }, source: { startsWith: "store:" }, inStock: true, updatedAt: { gte: new Date(now.getTime() - SNAPSHOT_FRESH_MS) } },
    select: { productId: true, market: true, priceCents: true, currency: true },
  });
  for (const o of shopOffers) {
    const usd = toUsdCents(o.priceCents, o.currency);
    const at = sealed.get(o.productId)!.shopUsd;
    if (usd > 0 && usd < (at[o.market] ?? Infinity)) at[o.market] = usd;
  }
  // A printing whose own canonical title can't match it is never searched (a
  // "Japanese Version" promo, a Playmat promo, two same-tag printings in a set).
  const matchable = (c: (typeof cardsRaw)[number]) =>
    !c.number || selfMatches({ id: c.id, name: c.name, number: c.number, variant: c.variant, setName: c.set.name, setCode: c.set.code }, idx);
  // What visitors search and open (private, in Neon): CardDemand for cards, the
  // "sealedview:<id>" counters for sealed. It decides who is refreshed first
  // (lib/ebay-plan.ts HOT_DEMAND_POINTS); an unreadable table means no demand,
  // never a failed run (the plan then ranks by price alone).
  const demand = new Map<number, number>();
  try {
    for (const d of await prisma.cardDemand.findMany({ where: { OR: [{ searchCount: { gt: 0 } }, { viewCount: { gt: 0 } }] }, select: { cardId: true, searchCount: true, viewCount: true, lastViewedAt: true } })) {
      demand.set(d.cardId, demandPoints(d.searchCount, d.viewCount, d.lastViewedAt, now));
    }
    for (const c of await prisma.counter.findMany({ where: { key: { startsWith: SEALED_VIEW_PREFIX } }, select: { key: true, value: true } })) {
      const id = Number(c.key.slice(SEALED_VIEW_PREFIX.length));
      if (Number.isSafeInteger(id)) demand.set(id, c.value);
    }
  } catch (e) {
    log(`eBay: demand could not be read (${e instanceof Error ? e.message.split("\n")[0] : e}); ranking by price alone`);
  }
  // Buy clicks (owner, 2026-11-26: calls go first to the products with the most buy clicks and earnings): the buy_product events
  // of the last 28 days by product slug, plus the last 7 days' again (data/demand.json, from RiftCompare's /api/demand/oc, committed
  // daily by import-prices.yml). A missing or unreadable file means no clicks, never a failed run.
  const clicksBySlug = readBuyClicks();
  let products: PlanProduct[] = [
    ...cardsRaw.map((c): PlanProduct => ({ id: c.id, kind: "single", marketUsd: c.marketUsd, number: c.number, launch: cardLaunch.get(c.id)!, refUsd: refUsd.get(c.id) ?? null, demand: demand.get(c.id), clicks: clicksBySlug.get(c.slug) })),
    ...sealedRaw.map((s): PlanProduct => ({ id: s.id, kind: "sealed", marketUsd: s.marketUsd, sealedKind: s.kind, launch: sealedLaunch.get(s.id)!, refUsd: refUsd.get(s.id) ?? null, demand: demand.get(s.id), clicks: clicksBySlug.get(s.slug) })),
  ];
  const clicked = products.filter((p) => (p.clicks ?? 0) > 0);
  log(`eBay: ${clicked.length} products had buy clicks in the last ${CLICK_WINDOW_DAYS} days (${clicked.filter((p) => p.kind === "sealed").length} sealed); they are hot and go first, most clicks × price first`);
  // ONE floor (owner, 2026-10-24: nothing under US$20, whatever its demand; US$40 in
  // the EU): lib/ebay-plan.ts singlesFloor. EBAY_MIN_VALUE_CENTS can only raise it.
  const floor = Math.max(fixedFloor ?? DEFAULT_MIN_VALUE_CENTS, SINGLES_ABS_MIN_CENTS);
  const floors = Object.fromEntries(EBAY_MARKETS.map((m) => [m, floor])) as Record<EbayMarket, number>;
  const tiers = { hot: 0, rotating: 0 };
  for (const p of products) {
    const t = tierOf(p, "US", floor) ?? tierOf(p, "AU", floor);
    if (t === "S1" && (p.demand ?? 0) >= HOT_DEMAND_POINTS) tiers.hot++;
    else if (t) tiers.rotating++;
  }
  log(`eBay floor: US$${(singlesFloor("US", floor) / 100).toFixed(0)} (EU US$${(singlesFloor("EU", floor) / 100).toFixed(0)}); ${demand.size} products have demand, ${tiers.hot} eligible ones are hot (refreshed first, every 48h), ${tiers.rotating} rotate`);
  // Only products that would otherwise be searched somewhere pay for the check.
  const rawById = new Map(cardsRaw.map((c) => [c.id, c]));
  for (const p of products) {
    if (p.kind !== "single" || !EBAY_MARKETS.some((m) => tierOf(p, m, floors[m]))) continue;
    const c = rawById.get(p.id)!;
    if (!matchable(c)) {
      p.matchable = false;
      summary.unmatchable++;
    }
  }
  if (summary.unmatchable) log(`eBay: ${summary.unmatchable} printings skipped — their own canonical title can't match them (no call is spent on them)`);
  if (unpricedIds.length) log(`eBay: ${summary.unpriced.withRef} unpriced launch products have a store reference price; ${summary.unpriced.withoutRef} without one are not searched`);
  // EBAY_ONLY_NAME narrows the run to products whose name contains the text
  // (with EBAY_FORCE it re-searches just those after a matching fix, for a few
  // calls instead of the whole catalogue).
  const onlyName = (process.env.EBAY_ONLY_NAME ?? "").trim().toLowerCase();
  if (onlyName) {
    const nameOf = (id: number) => (cards.get(id)?.name ?? sealed.get(id)?.name ?? "").toLowerCase();
    products = products.filter((p) => nameOf(p.id).includes(onlyName));
    log(`eBay: only products named "${onlyName}" (${products.length})`);
  }
  const checks = new Map<string, Date>(checkRows.map((r) => [pairKey(r.productId, r.market), r.checkedAt]));
  // The cache of empty searches: a pair whose last completed search found nothing waits a week (lib/ebay-plan.ts UNMATCHED_INTERVAL_HOURS).
  const unmatched = new Set(checkRows.filter((r) => !r.matched).map((r) => pairKey(r.productId, r.market)));

  // Sweep what the floor now excludes: an eBay price or panel left by an earlier
  // run for a card worth less than the floor (or sealed under US$20) is removed,
  // so a US$5 card stops showing an eBay price within this run, not after 72h.
  // A product with NO market price is left alone (launch products are judged by a store price).
  if (!onlyName) {
    const swept = { offers: 0, panels: 0 };
    for (const m of EBAY_MARKETS) {
      const lowSingles = cardsRaw.filter((c) => c.number && c.marketUsd != null && c.marketUsd < singlesFloor(m, floor)).map((c) => c.id);
      const lowSealed = marketScope(m).sealed ? sealedRaw.filter((x) => x.marketUsd != null && x.marketUsd < SEALED_MIN_CENTS).map((x) => x.id) : [];
      const ids = [...lowSingles, ...lowSealed];
      if (!ids.length) continue;
      for (let i = 0; i < ids.length; i += 5000) {
        const chunk = ids.slice(i, i + 5000);
        swept.offers += (await pub.offer.deleteMany({ where: { productId: { in: chunk }, market: m, source: "ebay" } })).count;
        if (m === "US") swept.offers += (await pub.offer.deleteMany({ where: { productId: { in: chunk }, market: "CA", source: "ebay_us" } })).count;
        swept.panels += (await pub.ebayListing.deleteMany({ where: { productId: { in: chunk }, market: m } })).count;
        swept.panels += (await pub.ebayGradedListing.deleteMany({ where: { productId: { in: chunk }, market: m } })).count;
      }
    }
    log(`eBay floor sweep: ${swept.offers} price rows and ${swept.panels} listing panels under the floor removed`);
  }

  // ── Plan ───────────────────────────────────────────────────────────────────
  const markets = only ? [only] : EBAY_MARKETS;
  const due: Partial<Record<EbayMarket, Pair[]>> = {};
  for (const m of markets) {
    due[m] = duePairs(products, m, checks, now, { force, minValueCents: floors[m], unmatched });
    summary.byMarket[m] = { ...emptyStats(), due: due[m]!.length };
  }
  const plan = planRun(due, prime.budget, now, { only });
  // Top-up: what the due pairs leave goes ONLY to products visitors clicked to buy whose row is a day or more old, at most
  // TOPUP_MAX_CALLS (owner, 2026-11-26: until then it spent the whole day, ~1,260 calls on 25 Nov refreshing rows that were still
  // valid). The rest stays on the shared keyset. Not for a forced or name-narrowed run.
  let fillOrder: Pair[] = [];
  if (!force && !onlyName) {
    const fill: Partial<Record<EbayMarket, Pair[]>> = {};
    for (const m of markets) fill[m] = fillPairs(products, m, checks, now, { minValueCents: floors[m], unmatched });
    const room = Math.max(0, Math.min(TOPUP_MAX_CALLS, prime.budget - plan.modelled));
    fillOrder = room > 0 ? planRun(fill, room, now, { only }).order : [];
    log(`eBay top-up: ${fillOrder.length} clicked pairs refreshed early (at most ${TOPUP_MAX_CALLS} calls)`);
  }
  summary.modelled = Math.round(plan.modelled);
  for (const p of plan.order) summary.byMarket[p.market].planned++;
  log(
    `eBay plan: ${plan.order.length} pairs (${Math.round(plan.modelled)} modelled calls, spill ${Math.round(plan.spill)}), ` +
      `${plan.overflow.length} more due; order ${plan.marketOrder.join(" → ") || "—"}`,
  );

  // ── Search and write, pair by pair ─────────────────────────────────────────
  const banned = new Map<string, Set<string>>(); // market → item ids dropped for a collision
  const claimed = new Map<string, number>(); // itemId|market → productId
  const survivorsOf = new Map<string, EbayListing[]>(); // productId|market → survivors
  const gradedOf = new Map<string, GradedListing[]>(); // productId|market → slabs (display only, never an Offer)
  const kindOf = (id: number): "single" | "sealed" => (cards.has(id) ? "single" : "sealed");
  const bannedIn = (m: string) => banned.get(m) ?? banned.set(m, new Set()).get(m)!;

  const writePair = async (productId: number, market: EbayMarket, listing: EbayListing | null): Promise<number> => {
    const ops: Prisma.PrismaPromise<unknown>[] = [];
    const data = (l: EbayListing) => ({
      priceCents: l.priceCents, currency: l.currency, url: l.url, inStock: true, condition: l.condition, title: l.title, shippingCents: l.shippingCents, updatedAt: now,
    });
    if (listing) {
      ops.push(pub.offer.upsert({ where: { productId_source_market: { productId, source: "ebay", market } }, create: { productId, source: "ebay", market, ...data(listing) }, update: data(listing) }));
    } else {
      ops.push(pub.offer.deleteMany({ where: { productId, source: "ebay", market } }));
    }
    ops.push(
      pub.ebayCheck.upsert({
        where: { productId_market: { productId, market } },
        create: { productId, market, checkedAt: now, matched: Boolean(listing) },
        update: { checkedAt: now, matched: Boolean(listing) },
      }),
    );
    // CA singles are derived from the US search at no cost — only when the
    // seller is in the US or Canada, so "ships from the US" is true.
    let caWrite: "write" | "delete" | null = null;
    if (market === "US" && kindOf(productId) === "single") {
      if (listing && (listing.location === "US" || listing.location === "CA")) {
        const ca = { ...data(listing), priceCents: convertUsdCents(listing.priceCents, "CAD"), currency: "CAD", shippingCents: null };
        ops.push(pub.offer.upsert({ where: { productId_source_market: { productId, source: "ebay_us", market: "CA" } }, create: { productId, source: "ebay_us", market: "CA", ...ca }, update: ca }));
        caWrite = "write";
      } else {
        ops.push(pub.offer.deleteMany({ where: { productId, source: "ebay_us", market: "CA" } }));
        caWrite = "delete";
      }
    }
    // The listing panels (EbayListing: the first 8 survivors, headline pick
    // first; EbayGradedListing: slabs). Replaced as one set in the SAME
    // transaction, and only here, which only runs after a COMPLETED search.
    const panel = panelListings(survivorsOf.get(pairKey(productId, market)) ?? [], listing, bannedIn(market));
    const slabs = gradedOf.get(pairKey(productId, market)) ?? [];
    ops.push(pub.ebayListing.deleteMany({ where: { productId, market } }));
    if (panel.length) {
      ops.push(
        pub.ebayListing.createMany({
          data: panel.map((l, rank) => ({ productId, market, rank, priceCents: l.priceCents, shippingCents: l.shippingCents, currency: l.currency, url: l.url, title: l.title, imageUrl: l.imageUrl, updatedAt: now })),
        }),
      );
    }
    ops.push(pub.ebayGradedListing.deleteMany({ where: { productId, market } }));
    if (slabs.length) {
      ops.push(
        pub.ebayGradedListing.createMany({
          data: slabs.map((l) => ({ productId, market, itemId: l.itemId, priceCents: l.priceCents, shippingCents: l.shippingCents, currency: l.currency, url: l.url, title: l.title, imageUrl: l.imageUrl, grader: l.grader, grade: l.grade, updatedAt: now })),
          skipDuplicates: true,
        }),
      );
    }
    const res = await pub.$transaction(ops);
    if (caWrite === "write") summary.derivedCA.written++;
    else if (caWrite === "delete" && ((res[2] as { count?: number })?.count ?? 0) > 0) summary.derivedCA.deleted++;
    checks.set(pairKey(productId, market), now);
    return listing ? 0 : ((res[0] as { count?: number }).count ?? 0);
  };

  /** Pick a listing no other product claimed; on a collision, drop the item from BOTH and re-settle the other. */
  const settle = async (productId: number, market: EbayMarket): Promise<EbayListing | null> => {
    const survivors = survivorsOf.get(pairKey(productId, market)) ?? [];
    for (;;) {
      const pick = pickListing(survivors, bannedIn(market));
      if (!pick) return null;
      const key = `${pick.itemId}|${market}`;
      const other = claimed.get(key);
      if (other == null || other === productId) {
        claimed.set(key, productId);
        return pick;
      }
      summary.collisions++;
      log(`  eBay ${market}: listing ${pick.itemId} matched both ${other} and ${productId} — dropped from both`);
      bannedIn(market).add(pick.itemId);
      claimed.delete(key);
      const again = await settle(other, market);
      await writePair(other, market, again);
    }
  };

  /** One search of the card games category; `english`: only listings whose seller says they are English (ebay-match.ts englishAspect). */
  const ask = (market: EbayMarket, q: string, filter: string, limit: number, english: boolean): Promise<BrowseResult> =>
    searchBrowse({ marketplace: EBAY_MARKETPLACE[market], q, filter, limit, category: CARD_GAMES_CATEGORY, aspects: english ? englishAspect(market) : undefined });

  /** What to ask for a pair, and what a listing has to be. `retry`: the broader words, sent when the first find nothing. */
  const question = (pair: Pair): { target: ChooseTarget; q: string; retry: string | null; filter: string; limit: number } => {
    const market = pair.market as Country;
    if (pair.kind === "single") {
      const c = cards.get(pair.productId)!;
      const { strict, retry } = cardQuery({ number: c.number!, name: c.name });
      const target: ChooseTarget = { kind: "single", id: c.id, name: c.name, variant: c.variant, setName: c.setName, marketUsd: c.marketUsd, refUsd: c.refUsd, idx };
      return { target, q: strict, retry, filter: cardFilter(market, c.marketUsd ?? c.refUsd), limit: CARD_LIMIT };
    }
    const s = sealed.get(pair.productId)!;
    const shopUsd = s.shopUsd[pair.market] ?? null;
    const target: ChooseTarget = { kind: "sealed", id: s.id, name: s.name, marketUsd: s.marketUsd, refUsd: s.refUsd, shopUsd, refs: sealedRefs };
    return { target, q: sealedQuery(s.name), retry: null, filter: sealedFilter(market, s.marketUsd ?? s.refUsd, shopUsd), limit: SEALED_LIMIT };
  };

  const search = async (pair: Pair): Promise<{ status: QueryStatus; items: BrowseItem[]; target: ChooseTarget | null }> => {
    const { target, retry, filter, limit, ...first } = question(pair);
    const english = pair.market !== "EU";
    let q = first.q;
    let r = await ask(pair.market, q, filter, limit, english);
    if (r.status === "ok" && !r.items.length && retry) {
      summary.byMarket[pair.market].retries++;
      q = retry;
      r = await ask(pair.market, q, filter, limit, english);
    }
    if (r.status !== "ok" || english) return { status: r.status, items: r.status === "ok" ? r.items : [], target };
    // Europe: what the title does not say, eBay's language field does (one more call, and only when it can change the row).
    const stated = languageInDoubt(r.items, target, pair.market as Country) ? await ask(pair.market, q, filter, limit, true) : null;
    const status = combineQueries(r.status, stated?.status ?? null);
    const items = status === "ok" ? englishListings(r.items, stated?.status === "ok" ? stated.items : []) : [];
    if (status === "ok" && items.length < r.items.length) summary.rejects["language-unsaid"] = (summary.rejects["language-unsaid"] ?? 0) + r.items.length - items.length;
    return { status, items, target };
  };

  let saw429 = false;
  const breaker = new FailureBreaker();
  let sinceProgress = 0;
  for (const pair of [...plan.order, ...plan.overflow, ...fillOrder]) {
    if (isEbayRateLimited()) break;
    const st = summary.byMarket[pair.market];
    const r = await search(pair);
    if (r.status === "rate-limited") saw429 = true;
    if (r.status === "budget") break; // the run's budget is spent; the pair stays due
    // A lower bound on our spend survives a timeout kill (the next run's foreign-spend check reads it).
    if (opts.onProgress && ++sinceProgress >= 100) {
      sinceProgress = 0;
      await opts.onProgress(ebaySpentThisRun()).catch(() => {});
    }
    const outcome = r.status === "ok" ? ({ status: "ok", matched: false } as const) : ({ status: r.status } as const);
    if (pairWrite(outcome).check === "keep") {
      st.failed++;
      // A 5xx, 4xx, timeout or network error is charged and the pair stays due:
      // stop before one broken thing spends the whole budget.
      if (r.status === "failed" && breaker.record(true)) {
        summary.breaker = breaker.tripped!;
        log(`eBay: stopping — ${breaker.tripped}`);
        annotate("error", "eBay searches failing", `${breaker.tripped}; stopped after ${ebaySpentThisRun()} calls`);
        break;
      }
      continue;
    }
    breaker.record(false);
    summary.completed++;
    const { survivors, rejects } = screenItems(r.items, r.target!, pair.market as Country);
    for (const [k, v] of Object.entries(rejects)) summary.rejects[k] = (summary.rejects[k] ?? 0) + v;
    survivorsOf.set(pairKey(pair.productId, pair.market), survivors);
    gradedOf.set(pairKey(pair.productId, pair.market), screenGraded(r.items, r.target!, pair.market as Country));
    const listing = await settle(pair.productId, pair.market);
    const deleted = await writePair(pair.productId, pair.market, listing);
    st.searched++;
    if (pair.kind === "single") st.singles++;
    if (listing) st.matched++;
    else if (deleted) st.deleted++;
  }
  // Panel rows not refreshed for 72 hours are dropped: an old eBay row is never shown.
  // (Only when a search completed: a run that failed everywhere touches nothing.)
  if (summary.completed > 0) {
    const sweepBefore = new Date(now.getTime() - 72 * 3600 * 1000);
    await pub.ebayListing.deleteMany({ where: { updatedAt: { lt: sweepBefore } } }).catch(() => {});
    await pub.ebayGradedListing.deleteMany({ where: { updatedAt: { lt: sweepBefore } } }).catch(() => {});
  }
  summary.spent = ebaySpentThisRun();
  summary.latched = summary.breaker ? "failures" : saw429 ? "429" : isEbayRateLimited() ? "budget" : null;

  // ── Slip: how old is the oldest pair of each tier, per market? ─────────────
  for (const m of markets) {
    for (const p of products) {
      const tier: Tier | null = tierOf(p, m, floors[m]);
      if (!tier) continue;
      const k = `${m}:${tier}`;
      const row = summary.tierSlip[k] ?? (summary.tierSlip[k] = { oldestHours: null, neverSearched: 0, pairs: 0 });
      row.pairs++;
      const at = checks.get(pairKey(p.id, m));
      if (!at) row.neverSearched++;
      else row.oldestHours = Math.max(row.oldestHours ?? 0, Math.round((now.getTime() - at.getTime()) / 360_000) / 10);
    }
  }

  // ── Log ────────────────────────────────────────────────────────────────────
  for (const m of markets) {
    const st = summary.byMarket[m];
    const slipTier = summary.tierSlip[`${m}:S2`] ? "S2" : "P1";
    const slip = summary.tierSlip[`${m}:${slipTier}`];
    if (!st.due && !slip) continue;
    log(
      `eBay ${m}: due ${st.due}, searched ${st.searched}, matched ${st.matched}, deleted ${st.deleted}, failed ${st.failed}, ` +
        `oldest ${slipTier} pair ${slip?.oldestHours ?? "—"}h${slip?.neverSearched ? ` (${slip.neverSearched} never searched)` : ""}`,
    );
    if (st.singles) log(`eBay ${m}: retry rate ${Math.round((st.retries / st.singles) * 100)}%`);
  }
  if (summary.derivedCA.written || summary.derivedCA.deleted) log(`eBay CA (from US): ${summary.derivedCA.written} written, ${summary.derivedCA.deleted} deleted`);
  const funnel = Object.entries(summary.rejects).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ");
  if (funnel) log(`eBay rejects: ${funnel}`);
  log(`eBay: spent ${summary.spent} calls (modelled ${summary.modelled})${summary.latched ? `; stopped: ${summary.latched === "429" ? "eBay returned 429" : summary.latched === "failures" ? `searches failing (${summary.breaker})` : "budget used"}` : ""}`);
  return summary;
}

