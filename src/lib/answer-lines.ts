// The first sentence of the home pages, the sale pages and the lists of cards (AI answers, 2026-12-22): a real price, the store, the
// country and the day we read it. ChatGPT opens the home page more than any other page here, and free ChatGPT answers from a
// page's title and about its first 200 characters. Store rows only: eBay, TCGplayer and Amazon are never the store. The box is
// the most wanted one, never the lowest number on the site.
import { COUNTRIES, type Country } from "./country";
import { getCatalog, getPopular, getSealedCatalog, getSealedDetail, getSiteStats, getWantedCard, type CardLite, type OfferRow, type SealedLite, type SetLite } from "./data";
import { endStop, fixedShortDate, longDate, money } from "./format";
import { rankSealed } from "./home-demand";
import { AUTO_PREORDER_KINDS } from "./preorders";
import { cheapestStoreOffer, isRealStore, sealedHeading } from "./set-wording";
import { SITE_NAME } from "./site";
import { sourceLabel } from "./stores";
import { wantedCardLine } from "./wanted-card";

/** The next store asks at most a fifth more: a price far under every other store's is the likeliest to be a misread listing. */
const BACKED_UP = 1.2;
/** Products looked at before giving up: the most wanted ones are the point, and each look is one cached read. */
const LOOKS = 12;

/** The cheapest in-stock store row in a market when a second store backs its price up, else null. */
export function backedOffer(offers: OfferRow[], country: Country): OfferRow | null {
  const best = cheapestStoreOffer(offers, country);
  if (!best || best.currency !== COUNTRIES[country].currency) return null;
  const others = offers.filter((o) => o.market === country && o.inStock && !o.stale && isRealStore(o.source) && o.source !== best.source);
  return Math.min(...others.map((o) => o.priceCents)) <= best.priceCents * BACKED_UP ? best : null;
}

/** "EB04 One Piece Heroines Edition Vol.2 Booster Box": TCGplayer's name in the order a sentence says it. */
export const spokenName = (name: string, code: string | null | undefined): string =>
  sealedHeading(name.replace(/^Extra Booster:\s*/i, "").replace(/\s+-\s+(Booster (?:Box|Case))$/i, " $1"), code);

const inStores = (country: Country) => `${COUNTRIES[country].adjective} stores`;

/** Stores with the product to sell in a market now: eBay, TCGplayer and Amazon are none. */
const storesOpen = (offers: readonly OfferRow[], country: Country): number =>
  new Set(offers.filter((o) => o.market === country && o.inStock && !o.stale && isRealStore(o.source)).map((o) => o.source)).size;

/** TCGplayer's own row in a market (it charges US dollars, so only the US has one), or undefined when it has none in stock. */
const tcgplayerRow = (offers: readonly OfferRow[], country: Country): OfferRow | undefined =>
  offers.filter((o) => o.source === "tcgplayer" && o.market === country && o.inStock && !o.stale).sort((a, b) => a.priceCents - b.priceCents)[0];

/**
 * "Cheapest OP18 The Dominance of God Booster Box in US stores on 22 Dec 2026: US$149.99 at Onboard Gaming." The day is short: said in
 * full it pushed the price past the 200 characters under the region homes' longer headings (2026-12-23).
 */
export const wantedAnswer = (name: string, offer: OfferRow, country: Country): string =>
  endStop(`Cheapest ${name} in ${inStores(country)} on ${fixedShortDate(offer.updatedAt)}: ${money(offer.priceCents, country)} at ${sourceLabel(offer.source, country)}`);

/** The sealed page's line around its price, which the page sets in bold. */
export interface SealedLine {
  before: string;
  price: string;
  after: string;
}

/**
 * /sealed/<product>: the day, the price and the store first, the product's name after them. The heading, the set and its release day
 * stand right above, so with the name said first the price came after the 200 characters on half of the products (2026-12-22).
 *
 * TCGplayer's price stands beside the store's when it is lower: the table below puts that row first, and one page never says two things.
 * With no store in the market TCGplayer's price answers. eBay and Amazon never do. `name` is the coded name, "OP18 <product> (OP-18 <set>)".
 */
export function sealedLine(name: string, offers: OfferRow[], country: Country, presale: boolean): SealedLine | null {
  const store = cheapestStoreOffer(offers, country);
  const tcg = tcgplayerRow(offers, country);
  const from = store ?? tcg;
  if (!from) return null;
  const said = { before: `As of ${longDate(from.updatedAt)}: `, price: money(from.priceCents, country) };
  const { adjective } = COUNTRIES[country];
  if (!store) return { ...said, after: ` on TCGplayer for ${name}. No ${adjective} store ${SITE_NAME} tracks ${presale ? "is taking pre-orders" : "has it in stock"}.` };
  const open = storesOpen(offers, country);
  const under = tcg && tcg.priceCents < store.priceCents ? ` (${money(tcg.priceCents, country)} on TCGplayer)` : "";
  return {
    ...said,
    after:
      ` at ${sourceLabel(store.source, country)} is the cheapest ${presale ? "pre-order " : ""}price in ${inStores(country)}${under} for ${name}, ` +
      `${presale ? "open for pre-order" : "in stock"} at ${open} ${open === 1 ? "store" : "stores"} ${SITE_NAME} tracks.`,
  };
}

/** What a move is said of: a catalogue card (`lib/data.ts` CardLite). */
export type Moved = Pick<CardLite, "name" | "variant" | "number" | "marketUsd" | "change7d">;

/** /movers: the first card of the page's own two lists, how far each moved in the week, and TCGplayer's market price now. */
export function moversAnswer(up: Moved | undefined, down: Moved | undefined, day: string | null | undefined): string | null {
  const move = (label: string, c: Moved | undefined): string =>
    c?.marketUsd && c.change7d ? `${label}: ${c.name}${c.variant ? ` (${c.variant})` : ""}${c.number ? ` ${c.number}` : ""}, ${c.change7d > 0 ? "+" : ""}${c.change7d.toFixed(1)}% to ${money(c.marketUsd, "US")}.` : "";
  const moves = [move("Biggest rise", up), move("Biggest fall", down)].filter(Boolean);
  return moves.length ? `TCGplayer market prices, ${day ? `week to ${longDate(day)}` : "this week"}. ${moves.join(" ")}` : null;
}

export interface SaleDeal {
  name: string;
  offer: OfferRow;
  /** whole % under TCGplayer's market price */
  under: number;
}

/** "Top deals in US stores on 27 December 2026: <box>, US$149.99 at <store>, 8% under TCGplayer's market price; <the next one>." */
export function dealsAnswer(deals: readonly SaleDeal[], country: Country): string | null {
  if (!deals.length) return null;
  const day = longDate(deals.map((d) => d.offer.updatedAt).sort()[0]);
  const said = deals.map((d) => `${d.name}, ${money(d.offer.priceCents, country)} at ${sourceLabel(d.offer.source, country)}, ${d.under}% under TCGplayer's market price`);
  return `Top deal${deals.length > 1 ? "s" : ""} in ${inStores(country)} on ${day}: ${said.join("; ")}.`;
}

/** The home page's line: the most wanted booster box that is out, whose cheapest store price a second store backs up and TCGplayer does not beat. */
export async function homeLine(country: Country): Promise<string | null> {
  const [cat, sealed] = await Promise.all([getCatalog(), getSealedCatalog()]);
  const today = new Date().toISOString().slice(0, 10);
  const boxes = sealed.filter((s) => s.kind === "Booster Box" && !s.presale && (s.releasedOn == null || s.releasedOn <= today) && s.stores[country] > 1);
  for (const s of rankSealed(boxes, { explore: false }).slice(0, LOOKS)) {
    const offer = worthNaming((await getSealedDetail(s.slug))?.offers ?? [], country);
    if (offer) return wantedAnswer(spokenName(s.name, codeOf(cat, s)), offer, country);
  }
  return null;
}

/** The store price a first line may name: a second store backs it up, and TCGplayer's own row does not beat it (2026-12-23). */
export function worthNaming(offers: OfferRow[], country: Country): OfferRow | null {
  const offer = backedOffer(offers, country);
  const tcg = tcgplayerRow(offers, country);
  return offer && !(tcg && tcg.priceCents < offer.priceCents) ? offer : null;
}

/** The sale pages' line: the two most wanted of the page's own US deals that a store (not eBay or TCGplayer) sells under market. */
export async function saleLine(under: readonly SealedLite[]): Promise<string | null> {
  const cat = await getCatalog();
  const deals: SaleDeal[] = [];
  for (const s of rankSealed(under, { explore: false }).slice(0, LOOKS)) {
    const offer = worthNaming((await getSealedDetail(s.slug))?.offers ?? [], "US");
    const pct = offer && s.marketUsd ? Math.round((1 - offer.priceCents / s.marketUsd) * 100) : 0;
    if (offer && pct >= 5) deals.push({ name: spokenName(s.name, codeOf(cat, s)), offer, under: pct });
    if (deals.length === 2) break;
  }
  return dealsAnswer(deals, "US");
}

/**
 * /sets and /preorders: "The newest One Piece set is The Dominance of God (OP18), out 20 November 2026. Its booster box is US$149.99 at
 * Onboard Gaming, the lowest of 16 US stores on 22 Dec 2026." The next set's box is a pre-order and is called one; TCGplayer's price
 * stands beside a store's it beats; a price no second store backs up is left out and the line ends at the release day.
 */
export function setAnswer(which: "newest" | "next", set: Pick<SetLite, "name" | "code" | "releasedOn">, box: OfferRow[], country: Country): string {
  const out = `The ${which} One Piece set is ${set.name} (${set.code}), out ${longDate(set.releasedOn)}.`;
  const best = backedOffer(box, country);
  if (!best) return out;
  const tcg = tcgplayerRow(box, country);
  const under = tcg && tcg.priceCents < best.priceCents ? ` (${money(tcg.priceCents, country)} on TCGplayer)` : "";
  return (
    `${out} Its booster box is ${money(best.priceCents, country)}${which === "next" ? " to pre-order" : ""} at ${sourceLabel(best.source, country)}, ` +
    `the lowest of ${storesOpen(box, country)} ${inStores(country)} on ${fixedShortDate(best.updatedAt)}${under}.`
  );
}

/** setAnswer for the booster, extra or premium set that came out last, or the one that comes out next. */
export async function setLine(which: "newest" | "next", country: Country): Promise<string | null> {
  const [cat, sealed] = await Promise.all([getCatalog(), getSealedCatalog()]);
  const today = new Date().toISOString().slice(0, 10);
  const dated = cat.sets.filter((s) => AUTO_PREORDER_KINDS.has(s.kind) && s.releasedOn).sort((a, b) => a.releasedOn!.localeCompare(b.releasedOn!));
  const set = which === "next" ? dated.find((s) => s.releasedOn! > today) : dated.filter((s) => s.releasedOn! <= today).at(-1);
  if (!set) return null;
  const box = sealed.find((s) => s.setId === set.id && s.kind === "Booster Box");
  return setAnswer(which, set, (box ? await getSealedDetail(box.slug) : null)?.offers ?? [], country);
}

/** The one product a set is bought as. */
const MAIN_PRODUCT: Record<string, string | undefined> = { booster: "Booster Box", extra: "Booster Box", premium: "Booster Box", starter: "Starter Deck" };

/**
 * A set's own page: the two prices people ask a set for. "As of 22 Dec 2026, its most valuable card is Sabo (Red Super Alternate Art)
 * OP13-120, US$4,800 at TCGplayer's market price. Its booster box is US$389.75 at Common Lands, the lowest of 10 US stores." A starter set
 * says its deck first, because its cards are worth cents. A set that is not out has no card price yet, and its box is called a pre-order.
 *
 * `product` is the rows of its box or deck. Where TCGplayer asks less than every store its price is said first; a store's price that no
 * second store backs up is not said at all, and then TCGplayer's is only when it is the lowest.
 */
export function setPageAnswer(
  set: Pick<SetLite, "name" | "kind" | "releasedOn">,
  card: Pick<CardLite, "name" | "variant" | "number" | "marketUsd"> | undefined,
  product: OfferRow[],
  country: Country,
  readAt: string | null | undefined,
  today: string,
): string | null {
  const upcoming = !!set.releasedOn && set.releasedOn > today;
  const lowest = cheapestStoreOffer(product, country);
  const tcg = tcgplayerRow(product, country);
  const sellers: { row: OfferRow; at: string }[] = [];
  if (tcg && !(lowest && lowest.priceCents <= tcg.priceCents)) sellers.push({ row: tcg, at: "on TCGplayer" });
  const best = backedOffer(product, country);
  if (best) sellers.push({ row: best, at: `at ${sourceLabel(best.source, country)}, the lowest of ${storesOpen(product, country)} ${inStores(country)}` });

  const said: { text: string; day: string }[] = [];
  if (!upcoming && card?.marketUsd && readAt) {
    const name = `${card.name}${card.variant ? ` (${card.variant})` : ""}${card.number ? ` ${card.number}` : ""}`;
    said.push({ text: `most valuable card is ${name}, ${money(card.marketUsd, "US")} at TCGplayer's market price`, day: readAt });
  }
  if (sellers.length) {
    const noun = set.kind !== "starter" ? "booster box" : /\bdeck set\b/i.test(set.name) ? "deck set" : "deck";
    const prices = sellers.map(({ row, at }, i) => `${money(row.priceCents, country)}${upcoming && i === 0 ? " to pre-order" : ""} ${at}`);
    const box = { text: `${noun} is ${prices.join(" and ")}`, day: sellers.map(({ row }) => row.updatedAt).sort()[0] };
    if (set.kind === "starter") said.unshift(box);
    else said.push(box);
  }
  if (!said.length) return null;
  const day = fixedShortDate(said.map((x) => x.day).sort()[0]);
  return `As of ${day}, its ${said.map((x) => x.text).join(". Its ")}.`;
}

/** setPageAnswer for a set in the catalogue; `card` is the page's own most valuable card. */
export async function setPageLine(set: SetLite, card: CardLite | undefined, country: Country): Promise<string | null> {
  const [sealed, stats] = await Promise.all([getSealedCatalog(), getSiteStats()]);
  // Romance Dawn has a box of each of its two printings: the line names neither.
  const boxes = sealed.filter((s) => s.setId === set.id && s.kind === MAIN_PRODUCT[set.kind]);
  const offers = boxes.length === 1 ? ((await getSealedDetail(boxes[0].slug))?.offers ?? []) : [];
  return setPageAnswer(set, card, offers, country, stats.lastImportAt, new Date().toISOString().slice(0, 10));
}

/**
 * The first line of a list of cards (/price-guide, /browse, /cards/all, /singles, the compare pages): one of the cards visitors search
 * most, its lowest store price, the store and the day (lib/wanted-card.ts), then what half of the cards in stock cost. `half` is false
 * where the page's own tiles give the middle price. Null while the search counter is empty: getPopular's stand-in is the newest set's
 * dearest cards, which nobody searched for.
 */
export async function cardLine(country: Country, half = true): Promise<string | null> {
  const [popular, cat] = await Promise.all([getPopular(24), getCatalog()]);
  if (popular.kind !== "popular") return null;
  const wanted = await getWantedCard(country, popular.cards.map((c) => c.id));
  return wantedCardLine(wanted, country, half ? cat.cards.flatMap((c) => (c.printing !== "don" && c.low[country] != null ? [c.low[country]!] : [])) : []);
}

const codeOf = (cat: Awaited<ReturnType<typeof getCatalog>>, s: SealedLite) => (s.setId != null ? cat.setById.get(s.setId)?.code : null);
