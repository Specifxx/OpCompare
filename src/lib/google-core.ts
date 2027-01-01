// THE GOOGLE CORE (owner, 2026-12-31: "lets cut down on stuff to make our SEO better - less is more"; DECISIONS.md). Google has shown
// little but our home page since 20 November 2026. Of the 1,241 addresses we listed, 138 had ten showings or more in 90 days and 40 had
// a click. So Google is asked to look at the pages that say something of their own (home, guides, sets, new sealed product, tools) and at
// nothing else. Every other page stays live, linked and open to every other engine: Bing, ChatGPT and the rest see no difference.
//
// ONE RULE, read by the page's own robots tag (googleOnly) and by /sitemap.xml, so they cannot disagree. The full list of addresses is
// /all-pages.xml, for IndexNow. STABLE on purpose: a page is in by what it is and its release date, never by today's stock or price; a
// page that flips in and out loses what it earned. To undo everything at once: GOOGLE_CORE_ONLY = false. tests/google-core.test.ts.
import type { Metadata } from "next";

export const GOOGLE_CORE_ONLY = true;

// "none" is Google's own word for noindex, nofollow, and it is written that way on purpose (2027-01-01): Brave, whose search answers for
// Claude, finds pages through its browser and drops any page whose <head> holds the letters "noindex", whoever they are addressed to
// (brave/web-discovery-project, "no-index check"). So never spell it out here. DECISIONS.md, 2027-01-01.
/** Hidden from Google by name, open to every other engine. */
export const NOT_FOR_GOOGLE: NonNullable<Metadata["robots"]> = { index: true, follow: true, googleBot: "none" };

const monthsBefore = (today: string, months: number): string => {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - months);
  return d.toISOString().slice(0, 10);
};
const utcToday = () => new Date().toISOString().slice(0, 10);
const since = (date: string | null | undefined, months: number, today: string) => !!date && date >= monthsBefore(today, months);

/** Main sets keep their page whatever their age; a starter deck, event or promo list for a year after release. */
const MAIN_SETS: ReadonlySet<string> = new Set(["booster", "extra", "premium"]);
/** The sealed products people search for by name. */
const CORE_KINDS: ReadonlySet<string> = new Set(["Booster Box", "Booster Case", "Booster Pack", "Starter Deck"]);

/**
 * Card, shop and Leader pages somebody reached from Google in the 90 days to 31 December 2026. Frozen: add one only on the same evidence
 * from Search Console.
 */
export const EARNED: ReadonlySet<string> = new Set([
  "/card/marshall-d-teach-p-100-cs-26-27-event-pack", "/card/op10-117-room", "/card/jewelry-bonney-eb05-001",
  "/card/black-maria-eb05-037-alternate-art", "/card/alvida-eb05-021", "/card/nico-robin-op18-031-manga", "/card/nami-eb05-061",
  "/card/nami-eb05-061-alternate-art", "/card/boa-hancock-op13-051-mini-case-set-vol-3-ryuda-artwork", "/card/saint-gunko-op18-060-alternate-art",
  "/card/monkey-d-luffy-op17-079", "/stores/justcardstuff", "/stores/lotuspetalgaming", "/stores/animealley",
]);

type SetFacts = { kind: string; releasedOn: string | null };
type SealedFacts = { kind: string; releasedOn: string | null };

export function setInGoogleCore(s: SetFacts, today = utcToday()): boolean {
  if (!GOOGLE_CORE_ONLY || MAIN_SETS.has(s.kind)) return true;
  return s.kind === "starter" && since(s.releasedOn, 12, today);
}

/** A box, case, pack or starter deck of a set from the last two years, or still to come. */
export function sealedInGoogleCore(p: SealedFacts, set: SetFacts | null | undefined, today = utcToday()): boolean {
  if (!GOOGLE_CORE_ONLY) return true;
  return CORE_KINDS.has(p.kind) && since(p.releasedOn ?? set?.releasedOn, 24, today);
}

/** A card: revealed for a set that is not out yet and for six months after its release (main sets only), or one that has earned a visit. */
export function cardInGoogleCore(slug: string, set: SetFacts | null | undefined, today = utcToday()): boolean {
  if (!GOOGLE_CORE_ONLY || EARNED.has(`/card/${slug}`)) return true;
  // Sets already out on 31 December 2026 stay out of the core: Google had read their cards and kept none.
  return !!set && MAIN_SETS.has(set.kind) && (set.releasedOn ?? "") > "2026-12-31" && since(set.releasedOn, 6, today);
}

/** A Leader with a guide of its own. */
export const leaderInGoogleCore = (hasGuide: boolean): boolean => !GOOGLE_CORE_ONLY || hasGuide;

/**
 * Every other address. The four kinds above answer true here when they are listed by their own rule: a path does not say what set a card
 * is from, so their pages and the sitemap ask those functions.
 */
export function pathInGoogleCore(path: string): boolean {
  if (!GOOGLE_CORE_ONLY) return true;
  const p = path.split(/[?#]/)[0].replace(/\/$/, "") || "/";
  if (p === "/sg" || p === "/eu" || /^\/[a-z]{2}\/compare-/.test(p)) return false;
  if (p.startsWith("/stores/")) return EARNED.has(p) || p === "/stores/suggest" || p === "/stores/partners";
  if (p.startsWith("/decks/")) return p === "/decks/meta";
  return !/^\/(authors\/|cards\/type\/|cards\/all$|tools\/pack-sim\/|tools\/pull-tracker\/|forum\/)/.test(p);
}

/** A page's robots tag, to be spread last: nothing for a page Google is asked to read, so it keeps the layout's own. */
export function googleOnly(keep: boolean): Pick<Metadata, "robots"> {
  return keep ? {} : { robots: NOT_FOR_GOOGLE };
}
