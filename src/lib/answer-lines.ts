// The first sentence of the home pages and the seasonal sale pages (AI answers, 2026-12-22): a real price, the store, the
// country and the day we read it. ChatGPT opens the home page more than any other page here, and free ChatGPT answers from a
// page's title and about its first 200 characters. Store rows only: eBay, TCGplayer and Amazon are never the store. The box is
// the most wanted one, never the lowest number on the site.
import { COUNTRIES, type Country } from "./country";
import { getCatalog, getSealedCatalog, getSealedDetail, type OfferRow, type SealedLite } from "./data";
import { endStop, longDate, money } from "./format";
import { rankSealed } from "./home-demand";
import { cheapestStoreOffer, isRealStore, sealedHeading } from "./set-wording";
import { sourceLabel } from "./stores";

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

/** "Cheapest OP18 The Dominance of God Booster Box in US stores on 22 December 2026: US$149.99 at Onboard Gaming." */
export const wantedAnswer = (name: string, offer: OfferRow, country: Country): string =>
  endStop(`Cheapest ${name} in ${inStores(country)} on ${longDate(offer.updatedAt)}: ${money(offer.priceCents, country)} at ${sourceLabel(offer.source, country)}`);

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

/** The home page's line: the most wanted booster box that is out, whose cheapest store price a second store backs up. */
export async function homeLine(country: Country): Promise<string | null> {
  const [cat, sealed] = await Promise.all([getCatalog(), getSealedCatalog()]);
  const today = new Date().toISOString().slice(0, 10);
  const boxes = sealed.filter((s) => s.kind === "Booster Box" && !s.presale && (s.releasedOn == null || s.releasedOn <= today) && s.stores[country] > 1);
  for (const s of rankSealed(boxes, { explore: false }).slice(0, LOOKS)) {
    const offer = backedOffer((await getSealedDetail(s.slug))?.offers ?? [], country);
    if (offer) return wantedAnswer(spokenName(s.name, codeOf(cat, s)), offer, country);
  }
  return null;
}

/** The sale pages' line: the two most wanted of the page's own US deals that a store (not eBay or TCGplayer) sells under market. */
export async function saleLine(under: readonly SealedLite[]): Promise<string | null> {
  const cat = await getCatalog();
  const deals: SaleDeal[] = [];
  for (const s of rankSealed(under, { explore: false }).slice(0, LOOKS)) {
    const offer = backedOffer((await getSealedDetail(s.slug))?.offers ?? [], "US");
    const pct = offer && s.marketUsd ? Math.round((1 - offer.priceCents / s.marketUsd) * 100) : 0;
    if (offer && pct >= 5) deals.push({ name: spokenName(s.name, codeOf(cat, s)), offer, under: pct });
    if (deals.length === 2) break;
  }
  return dealsAnswer(deals, "US");
}

const codeOf = (cat: Awaited<ReturnType<typeof getCatalog>>, s: SealedLite) => (s.setId != null ? cat.setById.get(s.setId)?.code : null);
