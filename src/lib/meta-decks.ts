// THIS WEEK'S TOURNAMENT DECKS (owner, 2026-12-21: bold-ideas item 2, "meta deck pages + whole-deck TCGplayer cart"; GSC already
// sends "op18 green luffy decklist" searches at position 8.7, CTR 20%). Pure rules, shared by the weekly import
// (scripts/import-meta-decks.ts), the library, the deck page and /decks/meta. Client-safe.
//
// THE SOURCE: Limitless TCG's public developer API (play.limitlesstcg.com/api, docs.limitlesstcg.com/developer): tournaments run on
// Limitless Play with decklist submission, their final standings and each player's submitted list. A documented API meant for
// third-party apps, read by the API only (never a page, never a scrape), credited on every deck it gave us. NOT a hand copy
// (RiftCompare's 2026-09-12 rule: meta decks only from a licensed source). The other places lists live do not allow this:
// TopDeck.gg's developer terms forbid commercial or marketing use, Piltover Archive's terms forbid automated collection,
// riftdecks.com's robots.txt bans competing services by name. Riftbound barely runs on Limitless Play (one 32-player event in a
// year), so RiftCompare gets no tournament decks from here: nothing is invented to fill it.
//
// WHAT IS TAKEN: Standard-format events of MIN_PLAYERS or more from the last LOOKBACK_DAYS, biggest first; the top PER_EVENT
// finishers of each; at most PER_WEEK decks a run. Each goes through the same resolution and shape check as a player's publish
// (a Leader and 50 cards, at most 4 of a number, at most 3 unmatched lines): a list we cannot read exactly is skipped, never guessed.
// The event is named in the title and the description; the player's Limitless display name is the author.

export const META_SOURCE = "meta";
export const LIMITLESS_API = "https://play.limitlesstcg.com/api";
export const LIMITLESS_GAME = "OP";
export const LIMITLESS_CREDIT_URL = "https://play.limitlesstcg.com";
export const MIN_PLAYERS = 32;
export const LOOKBACK_DAYS = 8;
export const PER_EVENT = 4;
export const PER_WEEK = 20;
/** /decks/meta is indexable (and in the sitemap) only with at least this many tournament decks from the last two weeks. */
export const META_PAGE_MIN = 5;
/** The page shows tournament decks imported in the last this-many days. */
export const META_PAGE_DAYS = 14;

export interface LimitlessTournament {
  id: string;
  name: string;
  date: string;
  players: number;
  format?: string | null;
}

export interface LimitlessStanding {
  player?: string;
  name?: string;
  placing?: number | null;
  record?: { wins?: number; losses?: number; ties?: number } | null;
  deck?: { id?: string; name?: string } | null;
  decklist?: unknown;
  drop?: number | null;
}

/** The events worth reading this week: Standard (or unset), big enough, recent; biggest first. */
export function pickTournaments(rows: LimitlessTournament[], now: Date, lookbackDays = LOOKBACK_DAYS): LimitlessTournament[] {
  const from = now.getTime() - lookbackDays * 86_400_000;
  return rows
    .filter((t) => t && typeof t.id === "string" && typeof t.name === "string")
    .filter((t) => (t.players ?? 0) >= MIN_PLAYERS)
    .filter((t) => !t.format || t.format.toUpperCase() === "STANDARD")
    .filter((t) => {
      const at = Date.parse(t.date);
      return Number.isFinite(at) && at >= from && at <= now.getTime();
    })
    .sort((a, b) => b.players - a.players || Date.parse(b.date) - Date.parse(a.date));
}

/** An event's top finishers with a list, best placing first (a dropped player is never a "finish"). */
export function pickStandings(rows: LimitlessStanding[], perEvent = PER_EVENT): LimitlessStanding[] {
  return rows
    .filter((s) => s && typeof s.placing === "number" && s.placing > 0 && s.decklist != null && !s.drop)
    .sort((a, b) => (a.placing ?? 0) - (b.placing ?? 0))
    .slice(0, perEvent);
}

const CARD_ID = /^[A-Z]{1,4}\d{0,3}-\d{3}$/;

/**
 * A Limitless decklist as deck-builder lines ("4xOP09-051"). The format "differs by game" (Limitless' docs) and is not
 * published for One Piece, so this reads any shape that carries cards as {count, id} (or {count, set, number}), at any depth,
 * or a plain text list. Anything else gives no lines, and the deck is skipped.
 */
export function decklistLines(decklist: unknown): string[] {
  if (typeof decklist === "string") {
    return decklist
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => /^\d+\s*[xX×]?\s+\S/.test(l));
  }
  const out = new Map<string, number>();
  const visit = (v: unknown, depth: number) => {
    if (depth > 6 || v == null || typeof v !== "object") return;
    if (Array.isArray(v)) {
      for (const x of v) visit(x, depth + 1);
      return;
    }
    const o = v as Record<string, unknown>;
    const count = [o.count, o.amount, o.qty, o.quantity].find((x) => typeof x === "number" && Number.isInteger(x));
    const rawId =
      typeof o.id === "string" ? o.id : typeof o.set === "string" && (typeof o.number === "string" || typeof o.number === "number") ? `${o.set}-${String(o.number).padStart(3, "0")}` : null;
    const id = rawId?.trim().toUpperCase() ?? null;
    if (typeof count === "number" && count > 0 && count <= 50 && id && CARD_ID.test(id)) {
      out.set(id, (out.get(id) ?? 0) + count);
      return;
    }
    for (const x of Object.values(o)) visit(x, depth + 1);
  };
  visit(decklist, 0);
  return [...out].map(([id, n]) => `${n}x${id}`);
}

export function ordinal(n: number): string {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${s}`;
}

/** Text that passes the library's no-link and no-shouting checks: link-shaped words dropped, spacing folded. */
function clean(s: string): string {
  return s
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/\b[a-z0-9-]+\.(com|net|org|io|gg|xyz|ru|shop|store|co|app)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** "Red/Green Monkey.D.Luffy OP18-001": the deck's colours and Leader as players search them ("op18 green luffy decklist"). */
export function metaArchetype(colors: string[], leaderName: string | null | undefined, leaderNumber: string | null | undefined, fallback: string): string {
  if (!leaderName) return fallback;
  return [colors.join("/"), leaderName, leaderNumber].filter(Boolean).join(" ");
}

/** "Buggy · 1st of 102 · [OP18] ChinoizeCup #148" — the archetype, the finish and the event, within the 80-character title. */
export function metaTitle(deckName: string, placing: number, players: number, event: string): string {
  const head = `${clean(deckName) || "Tournament deck"} · ${ordinal(placing)} of ${players} · `;
  let ev = clean(event).replace(/\b(MONDAY|TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY|SUNDAY)\b/g, (d) => d[0] + d.slice(1).toLowerCase());
  const room = 80 - head.length;
  if (ev.length > room) ev = ev.slice(0, Math.max(0, room - 1)).trimEnd() + "…";
  return (head + ev).trim();
}

export function metaDescription(s: LimitlessStanding, t: LimitlessTournament): string {
  const day = new Date(t.date).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const r = s.record ?? {};
  const record = [r.wins ?? 0, r.losses ?? 0, r.ties ?? 0].join("-");
  return [
    `Finished ${ordinal(s.placing ?? 0)} of ${t.players} players at ${clean(t.name)} (${day}), record ${record}.`,
    `The list as the player submitted it to the event. Decklist from Limitless TCG.`,
  ].join("\n");
}

/** The import's de-duplication key is the title (archetype, finish, size and event): one row per finish per event. */
export const metaKey = (title: string) => title.toLowerCase();

// ── The guard test (owner, 2026-12-21: "guard buy clicks and earnings per visitor with the early-stop rule") ───────────────────
// op-meta: the "This week's tournament decks" strip at the top of /decks and /deck (arm "on", 80% of browsers) vs the holdout
// ("off", 20%; the owner dislikes half-and-half, 2026-12-18, so the holdout is small but kept, because RiftCompare's cut rule needs a
// control to see harm). Exposure "seen" is counted on /decks and /deck in BOTH arms; goals are the visit's first buy and paid click
// anywhere, and "cart" (a whole-deck TCGplayer cart). RiftCompare's reader line op-meta, sequential, with the CUT NOW rule (20%+ worse
// on buy or paid at p < 0.01) mailing the owner within hours.
export const META_TEST_KEY = "oc-meta";
export const META_TEST_EVENT = "op_meta";
export const META_TEST_START = Date.parse("2026-12-21T00:00:00Z");
export const META_TEST_END = Date.parse("2027-01-18T00:00:00Z");
export const META_ON_SHARE = 0.8;

export const META_TEST_BOOT = `(function(){try{var n=Date.now();if(n<${META_TEST_START}||n>=${META_TEST_END})return;var k=${JSON.stringify(META_TEST_KEY)},a=localStorage.getItem(k);if(a!=="on"&&a!=="off"){a=Math.random()<${META_ON_SHARE}?"on":"off";localStorage.setItem(k,a);if(localStorage.getItem(k)!==a)return;}document.documentElement.setAttribute("data-om",a);}catch(e){}})();`;
