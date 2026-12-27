// Sets Bandai has announced that TCGplayer does not list yet (2026-12-27). The catalogue only knows a set once TCGplayer has a
// group for it, often weeks after the news, and that is when people start searching for it. Each entry gets an early page at
// /preorders/<slug> (components/AnnouncedSetPage) with what Bandai itself has published and nothing else: no price of ours, no
// guess at a box. The day the catalogue has the set, the automatic pre-order page takes the same address over with no edit
// (announcedFor), so an entry here can stay. Facts only from `source`, the publisher's own product page. Pure: no data reads.
import type { SetLite } from "./data";
import { AUTO_PREORDER_KINDS, codeSlug } from "./preorders";

export interface AnnouncedSet {
  /** As the site writes codes ("PEB01"); the box prints "PEB-01". */
  code: string;
  name: string;
  /** What Bandai calls the product line. */
  line: string;
  /** YYYY-MM-DD, as Bandai publishes it. */
  releasedOn: string;
  /** Bandai's list price for a pack, US cents. */
  packUsdCents: number;
  cardsPerPack: number;
  /** Bandai's own words for the number of card types. */
  types: string;
  /** Bandai's product page, and the day we read it. */
  source: string;
  readOn: string;
}

export const ANNOUNCED_SETS: AnnouncedSet[] = [
  {
    code: "PEB01",
    name: "The Drawing of Your Dreams",
    line: "Premium Extra Booster",
    releasedOn: "2027-04-23",
    packUsdCents: 799,
    cardsPerPack: 16,
    types: "88+30",
    source: "https://en.onepiece-cardgame.com/products/peb01.html",
    readOn: "2026-12-27",
  },
];

const plain = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** "PEB01" → "PEB-01", as the box prints it. */
export const printedCode = (code: string) => code.replace(/^([A-Z]+)(\d+)$/, "$1-$2");

/** The catalogue's own set for an announced one, in either spelling of the code, once it has a page of its own. */
function catalogued<T extends Pick<SetLite, "code" | "kind">>(a: AnnouncedSet, sets: T[]): T | null {
  return sets.find((s) => plain(s.code) === plain(a.code) && AUTO_PREORDER_KINDS.has(s.kind)) ?? null;
}

/**
 * What an announced set's address should show: its early page, or (once the catalogue has the set under another spelling, "PEB-01")
 * the address of the page that replaced it. Null for any other slug. Ask only after setForPreorderSlug found nothing.
 */
export function announcedFor(slug: string, sets: Pick<SetLite, "code" | "kind">[]): { set: AnnouncedSet } | { movedTo: string } | null {
  const a = ANNOUNCED_SETS.find((x) => codeSlug(x.code) === slug);
  if (!a) return null;
  const own = catalogued(a, sets);
  return own ? { movedTo: `/preorders/${codeSlug(own.code)}` } : { set: a };
}

/** Announced sets still to come that the catalogue does not have, soonest first: the hub, the release dates and the sitemap. */
export function announcedUpcoming(sets: Pick<SetLite, "code" | "kind">[], today: string): (AnnouncedSet & { href: string })[] {
  return ANNOUNCED_SETS.filter((a) => a.releasedOn > today && !catalogued(a, sets))
    .sort((a, b) => a.releasedOn.localeCompare(b.releasedOn))
    .map((a) => ({ ...a, href: `/preorders/${codeSlug(a.code)}` }));
}
