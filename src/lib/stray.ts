// A shop's listing that carries a sealed product's name without being that product: a single card out of it, a pack
// opened on a stream, a release event's pack or ticket, the six decks as one, a deck without its box, a box with a
// hole in it, another game's "ST09". lib/match.ts reads WHICH product a title names; this reads what the listing is.
//
// Every rule may only refuse, and each has the shops' own titles behind it (tests/stray.test.ts): on 2026-12-22 all
// 9,588 listings the matcher read as sealed were read through these rules, and every refusal by eye. The sister
// sites' version is lib/import/stray.ts (Gundam, Lorcana, Cyberpunk, YGO Compare). Pure.
import type { SealedKind } from "./constants";

// ── What a title says the listing is ─────────────────────────────────────────

const NAMES_ONE_PIECE = /one[\s-]?piece|\bop(?:cg|tcg)\b/i;
const OTHER_GAME =
  /\b(?:gundam|digimon|dragon\s?ball|fusion world|union arena|pok[eé]mon|yu-?gi-?oh|magic:? the gathering|mtg|lorcana|riftbound|star wars|flesh (?:and|&) blood|weiss schwarz|hololive|naruto)\b/i;

/** What each says the listing is, in the order they are asked. */
const OTHER_GOODS: [string, RegExp][] = [
  // "*BREAK* One Piece TCG: The Time of Battle Booster Pack [OP-16]", "LIVE OPENING - ... Booster Pack": opened on
  // camera, only the pulls are posted. A shop called Break The Case, and "Loose Booster Pack", are not this.
  ["opened on a stream", /\*\s*breaks?\s*\*|\blive[\s-]?(?:stream|opening|break|rip)\b|\b(?:box|case|pack|online)\s+breaks?\b|\brip\s*(?:&|and|n'?)\s*ship\b/i],
  // "One Piece The Time of Battle: Release Event Pack" (EUR 4.95), "... 4th Anniversary Tournament Pack", and the
  // evening itself: "[OPCE] - ST-37 & ST-38 Release Event" (C$40). TCGplayer lists these packs as products of their own.
  ["an event or its pack", /\brelease\s+events?\b|\b(?:event|tournament|judge|winner|treasure|dash)\s+packs?\b|\bsealed battle\b|\bparticipa(?:nt|tion)\b/i],
  // "(In-Store Only)", "Local Pickup Only", "(DO NOT BUY IT INDIVIDUALLY, ONLY FOR EVENTS)": nobody can have it posted.
  // "ONLINE ONLY [cheaper in store]" can be.
  ["not posted", /(?<!cheaper )\bin[\s-]?store\b|\b(?:local|store|counter)\s+pick[\s-]?up\b|\bpick[\s-]?up only\b|\bonly for events\b/i],
  // "Starter Deck 35: RED/BLACK Sabo (ST-35) (Deck Only)", "Deck Brick": the cards without the box or the promo.
  ["a deck without its box", /\bbricks?\b|(?<!\bsealed )\bdecks? only\b/i],
  ["damaged", /\b(?:dent(?:ed|s)?|imperfect|no shrink(?:[\s-]?wrap)?|tear|torn|cut seal|broken seal|resealed|schade|taglio|ammacc\w+|seconda scelta|difett[oi]|besch[aä]digt\w*|ab[iî]m[eé]e?|endommag[eé]e?|da[nñ]ad[oa])\b/i],
  // "Protection en plexiglass pour display anglaise OP03": made for the box, not the box.
  ["a cover for it", /\bplexi(?:glass?)?\b/i],
  // "Bundle ST31-36 – Starter Decks", "10-Pack Bundle", "Sleeved Booster Pack Lot - 3 Packs", "Box Sealed da 6 Mazzi".
  ["several of them", /\bbundle\b|\blots?\b|\bda \d+ mazzi\b|\bset of \d+\b/i],
  // "Donquixote Rosinante (Box Topper) - Paramount War (OP02)", "Heroines Edition Gift box [EB-05]", "Tin Set Pack vol.3
  // TS-03 OP17 Packs": other things that carry the box's code.
  ["another product", /\(box topper\)|\bgift box\b|\bmini box\b|\btin\b/i],
];

// "ST31-36", "ST-15 à 20", "ST37 & ST38", "ST-23 24 25 26 27 28": more than one deck. "[ST-33 - 33]" is one.
const DECK_RANGE = /\bST[\s-]?(\d{2})\s*(?:[-–—/&+,]|to|à|a|and|et|und|y|e)\s*(?:ST[\s-]?)?(\d{2})(?![\d%])/gi;
const DECK_ROW = /\bST[\s-]?\d{2}(?:\s+\d{2}){2,}\b/i;

function severalDecks(title: string): boolean {
  return DECK_ROW.test(title) || [...title.matchAll(DECK_RANGE)].some((m) => m[1] !== m[2]);
}

// ── A single card under the product's name ───────────────────────────────────

const GRADE = "near mint|mint|lightly played|slightly played|light play|moderately played|heavily played|played|damaged|excellent|good|poor|nm|lp|sp|mp|hp|dmg|ex";
/** An option that is nothing but a card's condition: "Near Mint", "Normal - Near Mint - EN", "LP+ Moncton", "Near Mint French". */
const CONDITION_OPTION = new RegExp(`^(?:(?:normal|foil|non[\\s-]?foil|holo(?:foil)?|english|en)\\s*[-/|]\\s*)*(?:${GRADE})\\+?(?![a-z])(?!.*\\b(?:box|pack|deck|display|case|sealed)\\b)`, "i");
/** "... (ST-28) NM *FOIL*", "ST24 - 004 (ST24) - Near Mint (SR)", "(BGS 9,5)", "PSA 10 ...". */
const CONDITION_IN_TITLE = /\b(?:NM|LP|MP|HP|DMG)\b\s*\*?\s*(?:foil|normal|non[\s-]?foil)\b|\bnear mint\b|\b(?:psa|bgs|cgc|sgc|beckett)\s*\d/i;
/**
 * A card's number with a space or a slash in it, which lib/match.ts does not read as one: "ST10/006", "ST01 -007", "ST04
 * 003". Card numbers run from 001 to 1xx: "OP-07 500 Years in the Future" is a set, "[OP13 - 000]" a shop's code for the pack.
 */
const LOOSE_NUMBER = /\b(?:OP|EB|PRB|ST)[\s-]?\d{2}\s*[-/ ]\s*(?!000)[01]\d{2}\b(?!\s*(?:cards?|cart\w+|karten|kaarten|packs?|boosters?)\b)/i;
/** One pack under the box's name: "... Booster Box Single Packs" (C$38.94 for a C$600 box). */
const ONE_PACK = /\bsingle packs?\b/i;

const words = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ'’]/g, "").split(/[^a-z0-9]+/).filter(Boolean);

/** The names of the game's cards, as this file reads them ("Kouzuki Oden (012)" → "kouzuki oden"). */
export function cardNames(names: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const n of names) {
    const w = words(n.replace(/\s*\([^)]*\)/g, ""));
    if (w.length) out.add(w.join(" "));
  }
  return out;
}

// "Kouzuki Oden - ST-32: Starter Deck 32 GREEN Roronoa Zoro ST-32": a card's whole name, then its set. The front is
// what stands before the first " - ", "[" or "(", without the game's name.
function cardInFront(title: string, product: string, cards: ReadonlySet<string>): boolean {
  const rest = title.replace(/^\W*(?:one[\s-]?piece(?:\s+(?:tcg|cg|card game|trading card game))?)\b[\s:|–—-]*/i, "");
  const cut = /\s[-–—]\s|\s?[[(]/.exec(rest);
  if (!cut || cut.index === 0) return false;
  const front = words(rest.slice(0, cut.index));
  if (!front.length || !cards.has(front.join(" "))) return false;
  // "Monkey.D.Luffy - Starter Deck ST-08", "Uta (ST-11) Starter Deck": the deck is named after the card.
  const own = new Set(words(product));
  return !front.every((w) => own.has(w));
}

/**
 * What a listing read as `product` really is, or null when it is the product. `options` are the titles of ALL its
 * options; `cards` comes from cardNames().
 */
export function strayListing(title: string, options: string[], product: string, cards: ReadonlySet<string>): string | null {
  if (OTHER_GAME.test(title) && !NAMES_ONE_PIECE.test(title)) return "another game";
  if (options.length && options.every((o) => CONDITION_OPTION.test(o.trim()))) return "a single card";
  if (CONDITION_IN_TITLE.test(title) || LOOSE_NUMBER.test(title)) return "a single card";
  for (const [what, re] of OTHER_GOODS) if (re.test(title) && !re.test(product)) return what;
  if (ONE_PACK.test(title) && !/\bpack\b/i.test(product)) return "one pack of it";
  if (severalDecks(title)) return "several of them";
  return cardInFront(title, product, cards) ? "a single card" : null;
}

// ── One shop, one product, two listings ──────────────────────────────────────

/**
 * Which of a shop's two listings of one sealed product is the product, when they are more than a quarter apart and only
 * one carries the set's own name. Collectors Emporium asks US$214.99 for "The Dominance of God Booster Box (OP-18) - 24
 * Packs" and US$114.99 for "Booster Pack, God Rule OP-18 (Box), 24 Packs": the Japanese box, by the Japanese set's name.
 * Null when that settles nothing: two prices close together, or both titles alike.
 */
export function listingBySetName<L extends { title: string; priceCents: number }>(a: L, b: L, setName: string | null | undefined): L | null {
  // "Dominance of God" and "GEAR5" are the set's name too.
  const set = words(setName ?? "").filter((w) => !/^(?:the|an?|of|on|in|and)$/.test(w));
  if (!set.length || Math.min(a.priceCents, b.priceCents) >= Math.max(a.priceCents, b.priceCents) * 0.75) return null;
  const named = (l: L) => set.every((w) => words(l.title).join("").includes(w));
  return named(a) === named(b) ? null : named(a) ? a : b;
}

// ── A listing's options ──────────────────────────────────────────────────────

type Unit = "pack" | "box" | "case" | "deck";
const UNIT_OF: Partial<Record<SealedKind, Unit>> = {
  "Booster Pack": "pack",
  "Sleeved Booster Pack": "pack",
  "Booster Box": "box",
  Display: "box",
  "Booster Case": "case",
  "Display Case": "case",
  "Starter Deck": "deck",
  "Double Pack Set": "deck",
};

/**
 * What an option says it is: "Boîte de 24 paquets" a box, "Caisse de 12 boîtes" a case, "Paquet de 12 cartes" a pack. The
 * unit is the last such word before "of", "de" or a bracket: a "Single Booster Box Pack" is a pack, a "Display Box of 6" a box.
 */
function unitOf(option: string): Unit | null {
  const t = option.toLowerCase().replace(/\bcase[\s-]fresh\b/g, "");
  if (/\b(?:cases?|caisses?|kartons?|cartons?)\b/.test(t)) return "case";
  const head = t.split(/\s(?:of|de|da|mit|avec|with)\s|[(/|]/)[0];
  const said = [...head.matchAll(/(box(?:es)?|displays?|bo[iî]tes?|caja)(?![a-z])|(packs?|boosters?|paquets?|sobres?|busta|bustine)(?![a-z])|((?:einzel)?decks?)(?![a-z])/g)].at(-1);
  return !said ? null : said[1] ? "box" : said[2] ? "pack" : "deck";
}

// Never the new, posted, single product: "Damaged Booster Box (Sealed)", "Cut Seal", "DMG" and "MI" (missing items),
// "Inglés - Solo Mazo", "In-Store Pick Up", "PACK X2", "2x ST-14", "A LA SALIDA (150 €)" (a deposit), "Bundle up with ...".
const NOT_THIS_OPTION =
  /\bdamaged?\b|\bdmg\b|\bdent(?:ed)?\b|^mi$|\bcut seal\b|\bda[nñ]ad[oa]\b|\bsolo mazo\b|\bdeck only\b|\bpick[\s-]?up\b|\bbundle\b|\b(?:pack|combo)\s*x\s?[2-9]\b|\b[2-9]\s?x\b|\ba la salida\b|\bdeposit\b/i;

/**
 * The options of a listing that ARE the product its title was read as. A shop sells the box, its packs and the case
 * as options of one listing ("Box / Pack / Case", "Boîte de 24 paquets / Paquet de 12 cartes"), and the cheapest of
 * them all, the pack, used to stand for the box: refused by the price band, so the shop's real box price was never
 * shown, or shown when TCGplayer had no price to check it by. Options that name the product's own unit win; else those
 * that name none; else every option stays, as before ("1 booster / 1 sealed case of 12 booster" on a box's page).
 */
export function ownOptions<V extends { title: string }>(kind: SealedKind | string | null | undefined, variants: V[]): V[] {
  const usable = variants.filter((v) => !NOT_THIS_OPTION.test(v.title));
  const unit = UNIT_OF[kind as SealedKind];
  if (!unit || variants.length < 2) return usable;
  const own = usable.filter((v) => unitOf(v.title) === unit);
  if (own.length) return own;
  const silent = usable.filter((v) => unitOf(v.title) == null);
  if (silent.length) return silent;
  return unit === "case" ? usable : usable.filter((v) => unitOf(v.title) !== "case");
}
