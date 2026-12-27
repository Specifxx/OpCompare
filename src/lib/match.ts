// Matching a store's listing title to ONE TCGplayer printing — pure, and pinned
// in tests/match.test.ts against real titles from the stores we read.
//
// One Piece makes the first half easy: nearly every store prints the card
// number ("OP01-120"). The hard half is the printing. OP01-120 Shanks exists as
// the standard print, a Parallel and a Manga art, at roughly $40, $400 and
// $4,000, so a listing matched to the wrong one is worse than no listing. The
// rule is RiftCompare's: understated, never wrong. A title is matched only when
// exactly one printing of that number fits it; anything ambiguous is skipped.

import type { SealedKind } from "./constants";
import { cardNames, strayListing } from "./stray";

// ── Shared filters ───────────────────────────────────────────────────────────

// Non-English printings (ported from RiftCompare's lib/scrape-http.ts): any CJK
// character, or a language word an English title can still carry.
export const FOREIGN_LANG =
  /[㐀-鿿぀-ヿ가-힯]|\b(cn|chn|chs|cht|jp|jpn|jap|kr|kor|chinese|japanese|korean|asia|asian|simplified|traditional|mandarin|cantonese|french|francais|français|german|deutsch|italian|italiano|spanish|español|non[\s-]?english)\b/i;

// Graded slabs, live breaks, lots and serialised prints are not the card a
// shopper is pricing. A "binder" is an accessory, but the "Seven Warlords of the
// Sea Binder Set" is a promo distribution TCGplayer prints as a variant.
const NOT_A_RAW_SINGLE =
  /\b(psa|bgs|cgc|beckett|sgc|graded|slab(bed)?|gem mint|live break|serialized|serialised|lot of|playset|prox(?:y|ies)\w*|custom|replica|sticker|sleeves?|playmat|binder(?!\s+set)|figure|pop!|ace grading)\b|\b(?:tag|ags)\s?(?:10|[1-9](?:\.5)?)\b|\b\d{1,4}\/\d{2,4}\b(?!\s*cards)|\bx\s?[2-9]\b|\b[2-9]\s?x\b/i;

/**
 * Language words the stores of mainland Europe and South America write for a
 * Japanese, French or Chinese edition ("Display japanisch", "Booster Box Japones",
 * "Boîte japonaise", "-japans", "Version Française", "st34-fr"), and Bandai's own
 * "J" after the set code ("OP-18 J Booster Box", "OP18J", "[J]"). Unread, a
 * Japanese OP-18 box at Smoke and Mirrors (US$94.99) and Misticards' "Display
 * japanisch" were the cheapest English OP-18 box (2026-12-17). German bends the
 * word ("Koreanische Version", "Japanisches Booster-Display": ten boxes at Heart for
 * Cards, the cheapest OP-08 and OP-12 in Europe), Dutch writes "Koreaans", and OTK
 * Cards says "(JAPAN)" (2026-12-22). "MADE IN JAPAN" is where an English card was printed, not its language.
 * eBay Spain turns every European title into Spanish: "Tarjeta One Piece OP06 OP04-024 Sugar SR SP Era Japonesa", "Mosaico
 * chino One Piece TCG Enel Op05-100", "Tarjeta One Piece Francesa - Nami ALT PL OP11-041" (16 of Europe's 101 first eBay rows
 * for a card, 2026-12-23). Sellers misspell the word too ("Japanish"), and no card, set or product of ours begins with "jap".
 */
export const FOREIGN_LANG_MORE =
  /\b((?<!made in )jap\w*|giappones[ei]|chinesisch\w*|chinois(?:e)?|chin[oa]s?|koreanisch\w*|koreaans(?:e)?|cor[eé]en(?:ne)?|corean[oa]s?|fr|vf|fran[cç]aise|franc[eé]s(?:as?|es)?|franz[oö]sisch\w*)\b|\b(?:OP|EB|PRB|ST)[-\s]?\d{2}[-\s]?J\b|[\[(]\s*(?:J|JP|JPN|JAP)\s*[\])]/i;

/**
 * The flag of a language the game is printed in, beside a title that does not say English: "✨️ Shanks OP09-004 SR Alt Art 🇯🇵 One
 * Piece Emperors New World", "One Piece – Starter Deck – ST29 « Egghead » 🇫🇷" (2026-12-23). "🇬🇧 One Piece - The Desert Princess" is English.
 */
const FOREIGN_FLAG = /🇯🇵|🇨🇳|🇹🇼|🇭🇰|🇰🇷|🇹🇭|🇫🇷/u;

export function isForeign(title: string): boolean {
  return FOREIGN_LANG.test(title) || FOREIGN_LANG_MORE.test(title) || (FOREIGN_FLAG.test(title) && !saysEnglish(title));
}

/** A title that says English in a shop's own language ("Englisch", "Inglés", "Anglais", "(EN)"). */
const SAYS_ENGLISH = /\b(english|englisch|ingl[eé]s|anglais|inglese|engels|engelsk)\b|[([]\s*(?:en|eng)\s*[)\]]/i;
/** The same said more ways ("Version Anglaise", "OP-17 | ENG", "ST-34 EN"), asked before a sentence of the page is believed over the title. */
export const saysEnglish = (title: string) => SAYS_ENGLISH.test(title) || /\b(?:englisch\w+|anglaises?|inglesa)\b/i.test(title) || /(?<![A-Za-z])ENG?(?![A-Za-z])/.test(title);

/** A store's URL handle read as words ("one-piece-op-16-booster-box-japanisch" → "... japanisch"). */
export function isForeignHandle(handle: string | null | undefined): boolean {
  return handle != null && isForeign(handle.replace(/[-_+.]+/g, " "));
}

const FOREIGN_TAG = /^(?:japanese|japan|jp|jpn|chinese|simplified chinese|traditional chinese|korean|korea|thai|french|german|italian|spanish|portuguese)$/i;

/**
 * A store's own language tag: Shopify products carry "Japanese" / "English" in
 * `tags` (or `product_type`) even when the title says neither ("OP16-118 Portgas
 * D.Ace - One Piece TCG" tagged Japanese was priced as the English card). A
 * foreign tag with no English tag beside it is a foreign card; both together is
 * a mixed listing and not safe to price. Pure.
 */
export function foreignByTags(tags: string[] | string | null | undefined, productType?: string | null): boolean {
  const list = (Array.isArray(tags) ? tags : typeof tags === "string" ? tags.split(",") : []).concat(productType ?? "").map((t) => t.trim()).filter(Boolean);
  return list.some((t) => FOREIGN_TAG.test(t));
}

// "Langue : Française", "Sprache: Deutsch", "Lingua: Italiano", read with the accents off: the label, then what it says.
const LANGUAGE_LABEL = /(?<![a-z])(?:langues?|languages?|(?:produkt)?sprachen?|lingua|idiomas?|taal)\s?: ?([^:]{2,40})/g;
const ENGLISH_NAME = /^eng?(?![a-z])|(?<![a-z])(?:english|englisch\w*|anglaise?s?|ingles[ae]?|engels\w*)(?![a-z])/;
const FOREIGN_NAME = new RegExp(
  `^(?:(?:simplified|traditional) )?(?:${[
    "francaise?s?|french|franzosisch\\w*|frances[ae]?|frans(?:e)?",
    "deutsch\\w*|german|allemande?s?|tedesc[oa]|aleman[ae]?|alemao?|duits(?:e)?",
    "italien(?:ne)?s?|italian[oa]?|italienisch\\w*|italiaans(?:e)?",
    "espagnole?s?|espanola?|castellano|spanish|spanisch\\w*|spagnol[oa]|spaans(?:e)?",
    "portugaise?s?|portugues[ae]?|portuguese|portugiesisch\\w*|portoghese|portugees",
    "japonaise?s?|japanese|japanisch\\w*|giapponese|japones[ae]?|japans(?:e)?",
    "chinoise?s?|chinese|chinesisch\\w*|cinese|chin[oa]|chinees",
    "coreen(?:ne)?s?|korean|koreanisch\\w*|corean[oa]|koreaans",
  ].join("|")})(?![a-z])`,
);

/**
 * The print's language as the shop's own page states it. A shop in France sells the French and the English box under one
 * style of title and tells them apart only here: "One Piece - Display 24 boosters OP-13 : Successeurs" says "Langue :
 * Française", its English boxes "Langue : Anglaise". The French one (€299.90) was Europe's lowest price for the English
 * OP-13 box, and five more like it led their products (2026-12-22). A label that names English beside another language
 * ("Language: English / French") is no refusal, and neither is the word anywhere but in a label. Pure.
 */
export function foreignByLabel(bodyHtml: string | null | undefined): boolean {
  const said = labelled(bodyHtml);
  return said.some((v) => FOREIGN_NAME.test(v)) && !said.some((v) => ENGLISH_NAME.test(v));
}

const labelled = (bodyHtml: string | null | undefined) => (bodyHtml ? [...pageWords(bodyHtml).matchAll(LANGUAGE_LABEL)].map((m) => m[1].trim()) : []);

// What a page says its own cards, packs or box are. "Expédié du Japon", "made in Japan", "the illustration is of the
// Japanese version" and "l'édition japonaise contient 6 cartes" say nothing about them, and are not here.
const FOREIGN_GOODS =
  /(?<![a-z])(?:cartes? officielles? (?:japonaises?|coreennes?|chinoises?)|version ?: ?(?:japonaise?|francaise?|coreenne?|chinoise?)|(?:cartes?|boosters?|paquets?|produits?|displays?|decks?) (?:officiels? )?en (?:japonais|francais|coreen|chinois)|(?:cartes?|boosters?|displays?|decks?|produits?|produits? originaux?|produit original) (?:japonaise?s?|coreen(?:ne)?s?)|sealed (?:japanese|korean|chinese) (?:booster )?(?:box|pack|display)|(?:in )?lingua (?:giapponese|coreana|cinese)|japanische karten|cartas (?:en|em) japones|card game (?:en )?(?:edition |version )?(?:japonaise?|francaise?|coreen(?:ne)?|chinoise?)|set (?:op|eb|prb|st)-?\d\d en (?:japonais|francais|coreen|chinois))(?![a-z])/;
const ENGLISH_ANYWHERE = /(?<![a-z])(?:english|englisch\w*|anglaise?s?|ingles[ae]?|engels\w*)(?![a-z])/;

/**
 * The print's language in a sentence of the shop's own page: "Cartes Officielles Japonaises", "10 cartes en japonais",
 * "24 boosters japonais scellés", "Lingua Giapponese". Only where the page names English nowhere: a page that weighs the
 * two editions against each other says nothing about which one is in the box (2026-12-22). Pure.
 */
export function foreignBySentence(bodyHtml: string | null | undefined): boolean {
  if (!bodyHtml) return false;
  const text = pageWords(bodyHtml);
  return FOREIGN_GOODS.test(text) && !ENGLISH_ANYWHERE.test(text);
}

/** A page's text for the two rules above: no tags, no accents, one space, lower case. */
function pageWords(bodyHtml: string): string {
  return bodyHtml
    .replace(/<[^>]*>/g, " ")
    .replace(/&([a-z])(?:acute|grave|circ|cedil|uml|tilde);/gi, "$1")
    .replace(/&nbsp;|&#160;|\u00a0/gi, " ")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

// ── Card numbers ─────────────────────────────────────────────────────────────

/**
 * Every One Piece card number in a title, normalised: "OP-01-003" → "OP01-003",
 * "p-001" → "P-001". A rarity glued to the number ("OP06-085UC") is still it.
 */
export function cardNumbersIn(title: string): string[] {
  const out = new Set<string>();
  for (const m of title.matchAll(/\b(OP|ST|EB|PRB)[-\s]?(\d{2})-(\d{3})(?:C|UC|R|SR|SEC|L)?\b/gi)) out.add(`${m[1].toUpperCase()}${m[2]}-${m[3]}`);
  for (const m of title.matchAll(/\bP-(\d{3})\b/gi)) out.add(`P-${m[1]}`);
  return [...out];
}

// ── Printing keys ────────────────────────────────────────────────────────────
// A printing is described by a small set of keys. A title fits a printing when
// its keys are EXACTLY the printing's keys and it names every extra word the
// printing's tag carries (e.g. "judge" for a "Judge Pack Vol. 2" print).

const KEY_PATTERNS: [string, RegExp][] = [
  // The red-bordered SAA and the Super Leader AA are their own printings; a
  // title has to say so in one phrase ("Sabo OP13-120 Red SAA"). A stray "Red"
  // (the card's colour) or "Leader" (its type) elsewhere in a title is not it.
  ["redsaa", /\bred\s+(?:super\s+(?:alt(?:ernate)?[\s-]*art|parallel)|saa)\b/i],
  ["superleader", /\bsuper\s+leader\b/i],
  ["superalt", /\bsuper\s+(?:alt(?:ernate)?\s*art|parallel)\b|\bsaa\b/i],
  ["alt", /\bparallel\b|\balt(?:ernat(?:e|ive))?\.?[\s-]*art\b|\bfull[\s-]*art\b|\baa\b|\balt\b/i],
  ["manga", /\bmanga\b/i],
  ["wanted", /\bwanted\b/i],
  // "Okiku (OP07 Special)", "(Special Rare)": the SP reprint, said as a set's special.
  ["sp", /\bsp\b(?!\s*played)|\bspecial card\b|\(\s*(?:OP|EB|ST|PRB)-?\d{2}\s+special\s*\)|\bspecial rare\b/i],
  ["treasure", /\btreasure rare\b|\btr\b/i],
  ["gold", /\bgold\b(?!\s*(?:roger|en))/i],
  ["jolly", /\bjolly roger\b/i],
  ["piratefoil", /\bpirate foil\b/i],
  ["textured", /\btextured\b/i],
  ["gem", /\(gem\)|\bgem foil\b/i],
  ["reprint", /\breprint\b/i],
];

const STOP = new Set([
  "the", "and", "vol", "pack", "packs", "edition", "version", "ver", "card", "cards", "set", "one", "piece", "game",
  "alternate", "art", "parallel", "foil", "special", "rare", "super",
]);

/** Keys for a TCGplayer printing, from its variant tokens ("Parallel · Manga"). */
export function printingKeys(variant: string | null): { keys: Set<string>; extras: string[] } {
  const keys = new Set<string>();
  const extras: string[] = [];
  if (!variant) return { keys, extras };
  for (const tok of variant.split(" · ")) {
    let rest = tok;
    for (const [k, re] of KEY_PATTERNS) {
      if (re.test(rest)) {
        keys.add(k);
        rest = rest.replace(new RegExp(re.source, "gi"), " ");
      }
    }
    // Whatever the keys did not explain must be named by the title too:
    // "Red Super Alternate Art" → "red"; "Judge Pack Vol. 2" → "judge", "2".
    for (const w of rest.toLowerCase().split(/[^a-z0-9]+/)) {
      if (w && !STOP.has(w) && (w.length >= 2 || /^\d$/.test(w))) extras.push(w);
    }
  }
  normaliseKeys(keys);
  return { keys, extras: [...new Set(extras)] };
}

/**
 * Keys that imply others. A Manga is always an alternate art, but TCGplayer
 * writes the original-set Mangas "(Alternate Art) (Manga)" and the Premium
 * Booster ones just "(Manga)", while stores write "Manga Rare" for both — so
 * "manga" stands alone on both sides and the set decides between them.
 */
function normaliseKeys(keys: Set<string>): void {
  if (keys.has("redsaa")) keys.delete("superalt");
  if (keys.has("redsaa") || keys.has("superalt") || keys.has("manga")) keys.delete("alt");
}

/** Keys a store title states. "Foil" alone is not a key: stores add it to every SR. */
export function titleKeys(title: string): Set<string> {
  const t = title.replace(/\bslightly played\b/gi, "");
  const keys = new Set<string>();
  for (const [k, re] of KEY_PATTERNS) if (re.test(t)) keys.add(k);
  normaliseKeys(keys);
  // "Shanks (Wanted) … Special Foil": the wanted-poster print, not an SP.
  if (keys.has("wanted")) keys.delete("sp");
  return keys;
}

export interface PrintingRef {
  id: number;
  name: string;
  number: string | null;
  variant: string | null;
  setCode?: string | null; // "OP01", "PRB-01", "ST-01"
  setName?: string | null;
  setTcgName?: string | null; // TCGplayer's own set name ("ST-01: Starter Deck 1 Straw Hat Crew")
}

type Indexed = PrintingRef & { keys: Set<string>; extras: string[]; nameWords: string[]; home: boolean; canon: string[] };
export type CardIndex = Map<string, Indexed[]>;

const nameWords = (name: string): string[] => {
  const words = name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter(Boolean);
  const long = words.filter((w) => w.length >= 4);
  return long.length ? long : words.filter((w) => w.length >= 3);
};

/** Is this the card number's own set ("OP01-003" in OP01; "P-001" in OP-PR)? */
export function isHomeSet(number: string, setCode: string | null | undefined): boolean {
  if (!setCode) return false;
  const code = setCode.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const prefix = number.toUpperCase().split("-")[0];
  if (prefix === "P") return code.startsWith("OPPR");
  return code.includes(prefix);
}

export function buildCardIndex(cards: PrintingRef[]): CardIndex {
  const idx: CardIndex = new Map();
  for (const c of cards) {
    if (!c.number) continue;
    const { keys, extras } = printingKeys(c.variant);
    const key = c.number.toUpperCase();
    const list = idx.get(key) ?? [];
    const canon = [...new Set([c.setName, c.setTcgName].filter((n): n is string => !!n).map(canonSet))].filter((n) => n.length >= 6);
    list.push({ ...c, keys, extras, nameWords: nameWords(c.name), home: isHomeSet(c.number, c.setCode), canon });
    idx.set(key, list);
  }
  return idx;
}

const sameSet = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((x) => b.has(x));

// Words that name a printing other than the plain one: event stamps, promo
// distributions, reprint products. The keys above only ever ASK a title for
// words; these work the other way. A printing fits a title that says one only
// if the printing's own name, tag or set says it too, so "Koala (3rd Anniversary
// Stamp) OP13-081" or "Rayleigh (OP14-108) - Unnumbered Promos" is skipped when
// TCGplayer has no such printing, instead of being priced as the plain card.
const PRINTING_WORDS: [string, RegExp][] = [
  ["prerelease", /\bpre[\s-]?release\b|\b(?:OP|ST|EB)-?\d{2}\s+PRE\b/i],
  ["releaseevent", /\brelease event\b|\b(?:OP|ST|EB)-?\d{2}\s+RE\b/i],
  ["judge", /\bjudge\b/i],
  // "Robson (OP08-013) OP08P": a store's code for the set's promo, never the plain print.
  ["promo", /\bpromo(?:s|tion|tional)?\b|\b(?:OP|EB|ST|PRB)\d{2}P\b/i],
  ["anniversary", /\banniversary\b|\b(?:OP|ST|EB)-?\d{2}\s+ANN\b/i],
  ["tournament", /\btournament\b/i],
  ["winner", /\bwinner\b/i],
  ["finalist", /\bfinalist\b/i],
  ["participa", /\bparticipa(?:nt|tion)\b/i],
  ["championship", /\bchampionships?\b/i],
  ["regional", /\bregionals?\b/i],
  ["treasurecup", /\btreasure cup\b/i],
  ["celebration", /\bcelebration\b/i],
  ["eventpack", /\bevent pack\b/i],
  ["dashpack", /\bdash pack\b/i],
  ["stamp", /\bstamp(?:ed)?\b/i],
  ["illustrationbox", /\billustration box\b/i],
  ["demodeck", /\bdemo deck\b/i],
  ["thebest", /\bthe best\b/i],
  ["premiumbooster", /\bpremium booster\b/i],
  ["bestselection", /\bbest selection\b/i],
  ["boxtopper", /\bbox topper\b/i],
  // "Izo (OP01-033) (Extended Art)": no such printing, and never the OP01 card.
  ["extendedart", /\bextended art\b/i],
];
const compact = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "");
const PRB_TITLE = /\bthe best\b|\bpremium booster\b/i;
const EVENT_CODE = /\b(?:OP|ST|EB)-?\d{2}\s+(PRE|RE|ANN)\b/gi;
const EVENT_WORDS: Record<string, string[]> = { PRE: ["pre", "release"], RE: ["release", "event"], ANN: ["anniversary", "tournament"] };
// "(V.2)": the store's second version of the card, never the plain print.
const LATER_VERSION = /\(\s*v(?:er(?:sion)?)?\.?\s*[2-9]\s*\)/i;

/** Drop printings the title rules out: it names a stamp, promo or reprint they don't carry. */
function ruledOut(title: string, codes: string[]): (c: Indexed) => boolean {
  const said = PRINTING_WORDS.filter(([, re]) => re.test(title)).map(([w]) => w);
  const later = LATER_VERSION.test(title);
  const prb = codes.filter((c) => c.startsWith("PRB-"));
  const flat = compact(title);
  return (c) => {
    // A P- number is a promo by definition, whatever set TCGplayer files it in;
    // and "Uta - ST08-002 - Starter Deck 8: Monkey.D.Luffy Promo" is one store's
    // word for a deck card: "promo" right after the card's own set is allowed.
    const set = compact(c.setName ?? "");
    const promo = c.number?.startsWith("P-") || (set.length >= 6 && flat.includes(`${set}promo`));
    const own = compact(`${c.name} ${c.variant ?? ""} ${c.setName ?? ""}`) + (promo ? "promo" : "");
    if (!said.every((w) => own.includes(w))) return true;
    if (later && !c.keys.size && !c.extras.length) return true;
    // A Premium Booster code ("PRB01-ST14-013") names that reprint.
    return prb.length > 0 && !prb.some((tc) => codeNamesSet(tc, c.setCode));
  };
}

/** Does a set code named in a title ("OP-01" → "OP01", "PRB01" → "PRB-01") name this set? */
export function codeNamesSet(titleCode: string, setCode: string | null | undefined): boolean {
  if (!setCode) return false;
  const sc = setCode.toUpperCase();
  return sc === titleCode || sc.startsWith(`${titleCode}-`) || sc.endsWith(`-${titleCode.replace("-", "")}`);
}

export type MatchMiss = "foreign" | "not-single" | "no-number" | "many-numbers" | "unknown-number" | "name" | "no-printing" | "ambiguous";

const FULL_ART = /\bfull[\s-]*art\b/i;
const ALT_ART = /\balt(?:ernat(?:e|ive))?\.?[\s-]*art\b/i;

const TRAILING_SET = /\[([^\]]+)\]\s*(?:foil|non-foil|normal|holofoil)?\s*$/i;

/** The set a title ends on in brackets: "Buggy (OP09-042) [Starter Deck: Blue Buggy] Foil" → "Starter Deck: Blue Buggy". */
export function trailingSet(title: string): string | null {
  return TRAILING_SET.exec(title)?.[1] ?? null;
}

/**
 * A card number written as the set's short number: "Charlotte Linlin (112)
 * (Alternate Art) - The World's Strongest Warriors (OP17)" is OP17-112. Only
 * with exactly one "(NNN)" and exactly one plain OP/EB/ST set code.
 */
function shortNumber(title: string): string[] {
  const short = [...title.matchAll(/\((\d{3})\)/g)].map((m) => m[1]);
  const codes = setCodesIn(title).filter((c) => /^(?:OP\d{2}|EB-\d{2}|ST-\d{2})$/.test(c));
  return short.length === 1 && codes.length === 1 ? [`${codes[0].replace("-", "")}-${short[0]}`] : [];
}

/** The one printing a store title names, or why not. */
export function matchCardTitle(title: string, idx: CardIndex): { id: number } | { miss: MatchMiss } {
  if (isForeign(title)) return { miss: "foreign" };
  if (NOT_A_RAW_SINGLE.test(title)) return { miss: "not-single" };
  const nums = cardNumbersIn(title);
  if (!nums.length) nums.push(...shortNumber(title));
  if (!nums.length) return { miss: "no-number" };
  if (nums.length > 1) return { miss: "many-numbers" };
  const cands = idx.get(nums[0]);
  if (!cands?.length) return { miss: "unknown-number" };
  const lower = title.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  // The number must belong to the card the title names (catches a typo'd number).
  const named = cands.filter((c) => c.nameWords.some((w) => lower.includes(w)));
  if (!named.length) return { miss: "name" };
  const tk = titleKeys(title);
  const words = new Set(lower.replace(/[’']/g, "").split(/[^a-z0-9]+/).filter(Boolean));
  // "[OP03 PRE - OP03-111]": the stamp written as a suffix to the set code.
  for (const m of title.matchAll(EVENT_CODE)) for (const w of EVENT_WORDS[m[1].toUpperCase()] ?? []) words.add(w);
  const codes = setCodesIn(title);
  const flat = lower.replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ");
  // "[Starter Deck: Blue Buggy]": a set named the way BinderPOS's older TCGplayer
  // catalogue named it ("Starter Deck 25: BLUE Buggy" today) still names it.
  const bracket = trailingSet(title);
  const bracketCanon = bracket ? canonSet(bracket) : "";
  const setNamed = (c: Indexed) =>
    codes.some((tc) => codeNamesSet(tc, c.setCode)) || nameInTitle(flat, c.setName) || (bracketCanon.length >= 6 && c.canon.includes(bracketCanon));
  const out = ruledOut(title, codes);
  // When the title names the set of one of this number's printings, only
  // printings in a set it names fit: "Roronoa Zoro (OP06-118) - Wings of the
  // Captain (Manga Rare)" is OP06's Manga, not the Premium Booster's, and "Van
  // Augur (OP09-083) - Starter Deck: Black Marshall.D.Teach [ST-27-OP09-083]"
  // is not OP09's card.
  const namesSet = named.some(setNamed);
  const fit = (keys: Set<string>) =>
    named.filter((c) => sameSet(c.keys, keys) && c.extras.every((w) => words.has(w)) && !out(c) && (!namesSet || setNamed(c)));
  let fits = fit(tk);
  // A reprint title with no printing words sells the plain reprint, which
  // TCGplayer tags "(Reprint)": "Premium Booster 02 - Sabo (Common) - ST13-007"
  // is "Sabo - ST13-007 (Reprint)" [PRB-02].
  if (!fits.length && !tk.size && (namesSet || PRB_TITLE.test(title) || codes.some((c) => c.startsWith("PRB-")))) fits = fit(new Set(["reprint"]));
  if (!fits.length) return { miss: "no-printing" };
  // A plain printing outside the number's own set, which the title doesn't
  // name, is only a guess when the number has other printings: "Monkey.D.Luffy
  // (P-001)" is not the Demo Deck card just because every promo P-001 is tagged.
  const accept = (c: Indexed) =>
    c.home || c.keys.size > 0 || c.extras.length > 0 || setNamed(c) || named.length === 1 ? { id: c.id } : { miss: "ambiguous" as const };
  if (fits.length === 1) return accept(fits[0]);

  // Several printings fit. Narrow, in order, by what the title says:
  // 1. a set code it names ("… PRB-01 …" → the Premium Booster reprint);
  if (codes.length) {
    const byCode = fits.filter((c) => codes.some((tc) => codeNamesSet(tc, c.setCode)));
    if (byCode.length) fits = byCode;
  }
  // 2. a set name it names ("… The Best …", "… Demo Deck …");
  if (fits.length > 1) {
    const byName = fits.filter((c) => nameInTitle(flat, c.setName));
    if (byName.length) fits = byName;
  }
  // 3. Full Art against Alternate Art, which share the "alt" key: when the
  //    title says exactly one of the two phrases, not the printing that says
  //    only the other ("Satori (Full Art) (OP05-105) [Premium Booster -The
  //    Best-]" is the Full Art, not the AA). A Parallel is left alone.
  if (fits.length > 1) {
    const full = FULL_ART.test(title);
    const alt = ALT_ART.test(title);
    if (full !== alt) {
      const [said, other] = full ? [FULL_ART, ALT_ART] : [ALT_ART, FULL_ART];
      const bySaid = fits.filter((c) => said.test(c.variant ?? "") || !other.test(c.variant ?? ""));
      if (bySaid.length) fits = bySaid;
    }
  }
  // 4. the most specific tag (a "Judge Pack" print over the standard one);
  if (fits.length > 1) {
    const best = Math.max(...fits.map((c) => c.extras.length));
    fits = fits.filter((c) => c.extras.length === best);
  }
  // 5. and, when nothing else separates them, the card number's own set: a
  //    store selling "Luffy OP01-024" with no other word sells the OP01 print.
  if (fits.length > 1 && !codes.length) {
    const home = fits.filter((c) => c.home);
    if (home.length === 1) fits = home;
  }
  return fits.length === 1 ? accept(fits[0]) : { miss: "ambiguous" };
}

/**
 * Does a title name this set, by code ("OP-01", "PRB01") or by name ("Romance
 * Dawn")? The card number's own prefix ("OP01-120") is not a set code. The
 * same test matchCardTitle uses; exported for lib/ebay-match.ts.
 */
export function titleNamesSet(title: string, setCode: string | null | undefined, setName: string | null | undefined): boolean {
  const flat = title.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ");
  return setCodesIn(title).some((tc) => codeNamesSet(tc, setCode)) || nameInTitle(flat, setName);
}

/** Does the title (flattened to "a z 0 9" words) name this set? */
function nameInTitle(flat: string, setName: string | null | undefined): boolean {
  const n = (setName ?? "").toLowerCase().normalize("NFKD").replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  return n.length >= 6 && ` ${flat} `.includes(` ${n} `);
}

// ── The name path ────────────────────────────────────────────────────────────
// Stores on BinderPOS-style catalogues title singles exactly as TCGplayer does,
// with the set instead of the number: "Arlong (Alternate Art) [A Fist of Divine
// Speed]", "Kuzan (Parallel) - Royal Blood Foil". Exact TCGplayer name + set
// name is as unambiguous as a number, so it is a second, strict path.

export function normName(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’'"”“]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * A set name in the one form every catalogue generation shares. BinderPOS stores
 * still carry TCGplayer's older names: "Starter Deck: Black Marshall.D.Teach" is
 * today's "Starter Deck 27: BLACK Marshall.D.Teach", "… Release Event" is
 * "… Release Event Cards", and the Super Pre-Release decks put the edition
 * first or last. So: no "ST-27:" prefix, no deck number, "super pre release"
 * first, no trailing "cards".
 */
export function canonSet(name: string): string {
  let n = normName(name).replace(/^(?:st|op|eb|prb) ?\d{2}(?: \w+)? (?=starter|ultra)/, "");
  n = n.replace(/\b(starter deck|ultra deck) \d{1,2}\b/, "$1");
  const spr = /\bsuper pre release\b/.test(n);
  n = n.replace(/\bsuper pre release( edition)?\b/g, " ").replace(/\s+/g, " ").trim();
  if (spr) n = `super pre release ${n}`;
  return n.replace(/ cards$/, "").replace(/\s+/g, " ").trim();
}

/** "ST-01: Starter Deck 1 Straw Hat Crew" → also "starter deck 1 straw hat crew" and its canonical form. */
function setNameForms(names: string[]): string[] {
  const out = new Set<string>();
  for (const n of names) {
    if (!n) continue;
    out.add(normName(n));
    out.add(normName(n.replace(/^[A-Z]{2,3}-?\d{2}(?:-[A-Z]{2}\d{2})?:\s*/, "")));
    out.add(canonSet(n));
  }
  out.delete("");
  return [...out];
}

export type NameIndex = Map<string, number>; // -1 = more than one product

export function buildNameIndex(items: { id: number; tcgName: string; setNames: string[] }[]): NameIndex {
  const idx: NameIndex = new Map();
  for (const it of items) {
    const n = normName(it.tcgName);
    for (const s of setNameForms(it.setNames)) {
      const k = `${n}|${s}`;
      const prev = idx.get(k);
      idx.set(k, prev == null || prev === it.id ? it.id : -1);
    }
  }
  return idx;
}

/** A product id from "Name (Variant) [Set]" or "Name (Variant) - Set Foil", or null. */
export function matchByName(title: string, idx: NameIndex): number | null {
  if (isForeign(title) || NOT_A_RAW_SINGLE.test(title)) return null;
  const t = title.replace(/\s+(?:foil|non-foil|normal|holofoil)\s*$/i, "").trim();
  let m = /^(.+?)\s*\[([^\]]+)\]\s*$/.exec(t);
  if (!m) m = /^(.+?)\s+-\s+(.+)$/.exec(t);
  if (!m) return null;
  const name = normName(m[1]);
  const id = idx.get(`${name}|${normName(m[2])}`) ?? idx.get(`${name}|${canonSet(m[2])}`);
  return id != null && id > 0 ? id : null;
}

// ── The SKU path ─────────────────────────────────────────────────────────────
// Many stores title a single without its number ("Shanks [Legacy of the
// Master]") but carry it in the variant SKU ("OP12-007-EN-NF-1"). The SKU only
// lends a number to a title that has none; the title must still pick ONE
// printing through matchCardTitle, and a title that names a set must name that
// printing's set ("Helmeppo [Starter Deck: Black Smoker]" with an OP-set SKU is
// not the OP card).

// A SKU marked as another language never lends its number.
const FOREIGN_SKU = /(?:^|-)(JP|JPN|CN|KR|FR)(?:-|$)|-JP\d/;

/** The one card number a product's variant SKUs agree on, or null. */
export function skuCardNumber(skus: (string | null | undefined)[]): string | null {
  const out = new Set<string>();
  for (const raw of skus) {
    if (!raw) continue;
    const s = raw.trim().toUpperCase();
    if (FOREIGN_SKU.test(s)) return null;
    let ns = cardNumbersIn(s.replace(/_/g, "-"));
    if (!ns.length) {
      // Compact forms: "OP12007-123456" and "OP17-105-NORMAL…" (short number).
      const a = /^(OP|ST|EB|PRB)(\d{2})(\d{3})-\d{5,}$/.exec(s);
      const b = /^(OP|ST|EB)(\d{2})-(\d{1,3})-NORMAL/.exec(s);
      if (a) ns = [`${a[1]}${a[2]}-${a[3]}`];
      else if (b) ns = [`${b[1]}${b[2]}-${b[3].padStart(3, "0")}`];
    }
    for (const n of ns) out.add(n);
  }
  return out.size === 1 ? [...out][0] : null;
}

export type SkuMiss = "no-sku-number" | "unknown-set" | "set-mismatch" | MatchMiss;

const indexMeta = new WeakMap<CardIndex, { byId: Map<number, Indexed>; canon: Set<string>; names: Set<string> }>();
function metaOf(idx: CardIndex) {
  let m = indexMeta.get(idx);
  if (!m) {
    const all = [...idx.values()].flat();
    m = { byId: new Map(all.map((c) => [c.id, c])), canon: new Set(all.flatMap((c) => c.canon)), names: cardNames(all.map((c) => c.name)) };
    indexMeta.set(idx, m);
  }
  return m;
}

/** A numberless title matched through the number its SKUs carry, strictly. */
export function matchCardBySku(title: string, skus: (string | null | undefined)[], idx: CardIndex): { id: number } | { miss: SkuMiss } {
  const n = skuCardNumber(skus);
  if (!n) return { miss: "no-sku-number" };
  const bracket = trailingSet(title);
  const named = bracket ? canonSet(bracket) : "";
  const meta = metaOf(idx);
  // "[Best Selection Vol.1]", "[One Piece Film: Red]": a set the catalogue doesn't
  // know is a printing it doesn't list, not the plain card the SKU numbers.
  if (named && !meta.canon.has(named)) return { miss: "unknown-set" };
  // The number goes before a trailing "[Set]", which must stay the title's last word.
  const at = TRAILING_SET.exec(title)?.index ?? title.length;
  const m = matchCardTitle(`${title.slice(0, at).trimEnd()} (${n}) ${title.slice(at)}`.trim(), idx);
  if (!("id" in m)) return m;
  if (named && !meta.byId.get(m.id)?.canon.includes(named)) return { miss: "set-mismatch" };
  return m;
}

// ── DON!! cards ──────────────────────────────────────────────────────────────
// DON!! cards have no number, so the number path never sees them, and their
// names repeat across sets ("DON!! Card (Alternate Art)" is in a dozen). A DON!!
// title is matched only when it names the set, says every word of the
// printing's TCGplayer name, says nothing the printing lacks, and exactly one
// printing fits.

export interface DonRef {
  id: number;
  tcgName: string; // "DON!! Card (Teach) (Gold)"
  setCode: string | null;
  setName: string | null;
}
type DonIndexed = DonRef & { toks: string[]; gold: boolean; text: string; own: string; setNorm: string };
export type DonIndex = DonIndexed[];

export const DON_TITLE = /\bdon!!|\bdon card\b/i;

/** Words a DON!! title may carry only when the printing carries them too. */
const DON_MARKS: [RegExp, string][] = [
  [/\bparallel\b|\balt(?:ernat(?:e|ive))?\.?[\s-]*art\b|\baa\b/i, "alternate art"],
  [/\bmanga\b/i, "manga"],
  [/\bspecial foil\b/i, "special foil"],
  [/\bdouble pack\b/i, "double pack"],
  [/\btextured\b/i, "textured"],
];
// "(V.2)": the store's own numbering of a set's DON!! versions; never readable.
const ANY_VERSION = /\(\s*v(?:er(?:sion)?)?\.?\s*\d+\s*\)/i;

export function buildDonIndex(dons: DonRef[]): DonIndex {
  return dons
    .filter((d) => /^DON!! Card\b/i.test(d.tcgName))
    .map((d) => ({
      ...d,
      toks: [...d.tcgName.matchAll(/[([]([^)\]]+)[)\]]/g)].map((m) => normName(m[1])).filter(Boolean),
      gold: /\bgold\b/i.test(d.tcgName),
      text: ` ${normName(`${d.tcgName} ${d.setName ?? ""}`)} `,
      own: compact(`${d.tcgName} ${d.setName ?? ""}`),
      setNorm: normName(d.setName ?? ""),
    }));
}

export function matchDonTitle(title: string, idx: DonIndex): { id: number } | { miss: string } {
  if (isForeign(title)) return { miss: "foreign" };
  if (NOT_A_RAW_SINGLE.test(title)) return { miss: "not-single" };
  if (ANY_VERSION.test(title)) return { miss: "no-printing" };
  const words = ` ${normName(title)} `;
  const flat = title.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, "").replace(/[^a-z0-9]+/g, " ");
  const codes = setCodesIn(title);
  // By name, the longest set name the title says: "Premium Booster -The Best-
  // Vol. 2" names PRB-02, not also PRB-01.
  const byName = new Set(idx.filter((d) => nameInTitle(flat, d.setName)).map((d) => d.setNorm));
  const named = (d: DonIndexed) =>
    codes.some((tc) => codeNamesSet(tc, d.setCode)) || (byName.has(d.setNorm) && ![...byName].some((o) => o !== d.setNorm && o.includes(d.setNorm)));
  const inSet = idx.filter(named);
  if (!inSet.length) return { miss: "no-set" };
  const gold = /\bgold\b/i.test(title);
  const marks = DON_MARKS.filter(([re]) => re.test(title)).map(([, w]) => w);
  const said = PRINTING_WORDS.filter(([, re]) => re.test(title)).map(([w]) => w);
  const fits = inSet.filter(
    (d) =>
      d.gold === gold &&
      d.toks.every((t) => words.includes(` ${t} `)) &&
      marks.every((w) => d.text.includes(` ${w} `)) &&
      said.every((w) => d.own.includes(w)),
  );
  // A printing whose words are a strict part of another fit's leaves the rest
  // of the title unexplained: "(Alternate Art) (The Four Emperors)" is not the
  // plain "(Alternate Art)" DON!!.
  const top = fits.filter((d) => !fits.some((o) => o !== d && o.toks.length > d.toks.length && d.toks.every((t) => o.toks.includes(t))));
  if (top.length === 1) return { id: top[0].id };
  return { miss: fits.length ? "ambiguous" : "no-printing" };
}

// ── Conditions ───────────────────────────────────────────────────────────────

/** 0 = Near Mint / unstated … 4 = Damaged. Ported from RiftCompare. */
export function conditionRank(label: string): number {
  const t = label.toLowerCase();
  if (/damaged|\bdmg\b|poor/.test(t)) return 4;
  if (/heav(il)?y|\bhp\b/.test(t)) return 3;
  if (/moderate|\bmp\b|played(?!.*light)/.test(t) && !/light|slight/.test(t)) return 2;
  if (/light|slight|\blp\b|\bsp\b|excellent|\bex\b/.test(t)) return 1;
  return 0;
}

export function conditionLabel(label: string | null | undefined): string | null {
  if (!label || /default title/i.test(label)) return null;
  const r = conditionRank(label);
  return ["NM", "LP", "MP", "HP", "DMG"][r];
}

export interface StoreVariant {
  // Shopify's variant id (products.json carries it): the cart link's key (lib/checkout-link.ts).
  id?: number;
  title: string;
  price: string;
  available: boolean;
}

// A variant that is a graded slab, not the raw card: "Graded - Beckett 9.5",
// "PSA 10", "BGS 9.5", "CGC 9", "Slab". A store sells the raw card and its slabs
// as variants of ONE product, so the product title passes NOT_A_RAW_SINGLE while
// a slab variant would price the raw card (Stomping Grounds' Shanks OP09-004,
// 2026-11-19). Such a variant is never a price, never "the cheapest", never shown.
export const GRADED_VARIANT =
  /\b(psa|bgs|cgc|beckett|sgc|graded|grade[d]?\s*\d|slab(bed)?|gem\s*mint|ace\s*grading|pristine\s*10|black\s*label)\b|\b(?:tag|ags)\s?(?:10|[1-9](?:\.5)?)\b/i;

// A variant that is another language's printing, in the store's own language too:
// zillerstore.it's "NM / Giapponese / SECRETRARE" was priced as the English card
// (2026-11-19), and so were 72 French cards at Eldar TCG, "Français / Near Mint /
// Régulière" (Carrying On His Will's Ace, EUR 2.00; 2026-12-22). "Inglese",
// "Englisch" and "English" variants stay.
const FOREIGN_VARIANT =
  /japanese|\b(?<!made in )japan\b|jp\b|jpn\b|chinese|korean|giapponese|cinese|coreano|japonais|chinois|cor[ée]en|japanisch|chinesisch|koreanisch|japon[ée]s|\bchino\b|[㐀-鿿぀-ヿ가-힯]|\b(?:french|fran[cç]aise?|franz[oö]sisch|francese|franc[eé]s|german|deutsch|allemande?|tedesc[oa]|alem[aá]n|italian[oa]?|italienne?|italienisch|spanish|espa[nñ]ol|espagnole?|castellano|spagnol[oa]|spanisch|portuguese|portugu[eê]s|portugaise?)\b/i;

export function isGradedVariant(title: string | null | undefined): boolean {
  return !!title && GRADED_VARIANT.test(title);
}

// A graded slab the store titled like the raw card: the title passes
// NOT_A_RAW_SINGLE, but the product's handle ("...-grade-10-foil-en-psa-6acaa...",
// "...-op05-119-psa10-88396308-..."), a tag or its product type says slab. Seen on
// 151Collectables, Beardy Cards, Crystal Collectables, GS GameOn and Collector Store
// (2026-11-19 snapshot): slabs at US$240 to US$1,100 published as the card's price.
// The handle is read by its hyphen-separated words only, so a random handle that
// happens to contain "psa" ("...75bjpsa41...") is not refused.
const GRADED_HANDLE = /-(?:psa|bgs|cgc|sgc|beckett|graded|slab|slabbed)(?:-?\d{1,2})?-|-grade-\d/i;
const GRADED_TAG = /^(?:graded(?:\s+(?:cards?|singles?|slabs?))?|slabs?|slabbed|psa|bgs|cgc|sgc|beckett|psa\s*graded|graded\s+one\s+piece(?:\s+cards?)?)$/i;

export function gradedByListing(
  handle: string | null | undefined,
  tags?: string[] | string | null,
  productType?: string | null,
): boolean {
  if (handle && GRADED_HANDLE.test(`-${handle}-`)) return true;
  const list = (Array.isArray(tags) ? tags : typeof tags === "string" ? tags.split(",") : []).concat(productType ?? "");
  return list.some((t) => GRADED_TAG.test(t.trim()));
}

/** Best condition first, then cheapest, among in-stock raw variants. Null = nothing buyable. */
export function bestVariant(variants: StoreVariant[]): { priceCents: number; condition: string | null; variantId?: number } | null {
  const ok = variants.filter((v) => v.available && parseFloat(v.price) > 0 && !FOREIGN_VARIANT.test(v.title) && !isGradedVariant(v.title));
  if (!ok.length) return null;
  const best = ok.reduce((a, b) => {
    const ra = conditionRank(a.title);
    const rb = conditionRank(b.title);
    if (ra !== rb) return ra < rb ? a : b;
    return parseFloat(a.price) <= parseFloat(b.price) ? a : b;
  });
  return { priceCents: Math.round(parseFloat(best.price) * 100), condition: conditionLabel(best.title), ...(best.id != null ? { variantId: best.id } : {}) };
}

/** Cheapest variant of any condition (for out-of-stock listings we still show greyed). */
export function anyVariant(variants: StoreVariant[]): number | null {
  const ps = variants.filter((v) => !isGradedVariant(v.title) && !FOREIGN_VARIANT.test(v.title)).map((v) => parseFloat(v.price)).filter((p) => p > 0);
  return ps.length ? Math.round(Math.min(...ps) * 100) : null;
}

// ── Sanity against TCGplayer's market price ──────────────────────────────────

/**
 * A matched single far below or far above the card's TCGplayer market price is
 * a wrong match (a base print priced as its parallel, or the other way round)
 * far more often than a deal. Dropped, not shown.
 */
export function plausibleSinglePrice(priceUsdCents: number, marketUsdCents: number | null): boolean {
  if (marketUsdCents == null) return true;
  if (marketUsdCents >= 300 && priceUsdCents < marketUsdCents * 0.3) return false;
  if (priceUsdCents > marketUsdCents * 4 + 500) return false;
  return true;
}

export function plausibleSealedPrice(priceUsdCents: number, marketUsdCents: number | null, floorUsdCents: number | null = null): boolean {
  // A market of 0 is no market (it would refuse every price).
  if (marketUsdCents == null || marketUsdCents <= 0) return floorUsdCents == null || priceUsdCents >= floorUsdCents;
  return priceUsdCents >= marketUsdCents * 0.5 && priceUsdCents <= marketUsdCents * 3;
}

/**
 * A product that holds several of another (a starter deck Display holds 6 decks,
 * a booster box 10-24 packs, a case several boxes) cannot cost what ONE of them
 * costs. While TCGplayer has no market price for it (a new set's Display or box),
 * nothing else stops a single deck priced on the Display page: Ninpo Store's
 * "Starter Deck Display ST37 (Inglés)" at EUR 19.95 (2026-11-28; the ST-37 deck's
 * market is US$39.99), Guf's ST-20 "Starter Deck Display" at A$29.99.
 *
 * The floor is three quarters of one unit's market (a box: three packs), so it
 * holds when a pre-release unit market runs high or a shop sells old stock at RRP
 * (an Ultra Deck display at A$149.95 against a US$91 deck market stays). A unit
 * with no market lends its own floor (a new set's case is floored by its box's).
 * Only where the set has exactly one such product and exactly one unit: the promo
 * set's several Displays and Display Cases are left alone. It only refuses, and
 * only where the product itself has no market (DECISIONS.md, 2026-11-28).
 */
const UNIT_OF: [SealedKind, SealedKind[], number][] = [
  // In dependency order: a case reads its box's floor, worked out just before.
  ["Display", ["Starter Deck", "Double Pack Set"], 0.75],
  ["Booster Box", ["Booster Pack"], 3],
  ["Booster Case", ["Booster Box"], 0.75],
  ["Display Case", ["Display"], 0.75],
];

export function sealedPriceFloors(rows: { id: number; kind: string; marketUsd: number | null; setKey: string | null }[]): Map<number, number> {
  const bySet = new Map<string, typeof rows>();
  for (const r of rows) if (r.setKey != null) bySet.set(r.setKey, [...(bySet.get(r.setKey) ?? []), r]);
  const priced = (m: number | null) => (m != null && m > 0 ? m : null);
  const floors = new Map<number, number>();
  for (const [kind, units, times] of UNIT_OF) {
    for (const rs of bySet.values()) {
      const multi = rs.filter((r) => r.kind === kind);
      const unit = rs.filter((r) => (units as string[]).includes(r.kind));
      if (multi.length !== 1 || unit.length !== 1 || priced(multi[0].marketUsd) != null) continue;
      const u = priced(unit[0].marketUsd) ?? floors.get(unit[0].id) ?? null;
      if (u != null) floors.set(multi[0].id, Math.round(u * times));
    }
  }
  return floors;
}

// ── Sealed ───────────────────────────────────────────────────────────────────

export interface SealedRef {
  id: number;
  name: string;
  kind: SealedKind;
  setCode: string | null; // "OP01", "EB-01", "ST-01", "PRB-01", "OP15-EB04"
  setName: string | null;
}

/** "OP-13" / "op13" / "[OP-13]" → "OP13"; "ST36" → "ST-36"; "EB-02" → "EB-02". */
export function setCodesIn(title: string): string[] {
  const out = new Set<string>();
  for (const m of title.matchAll(/\b(OP|EB|PEB|PRB|ST|SD)[-\s]?(\d{2})\b(?!-\d{3})(?:\s+(PRE|RE|ANN|pre[\s-]?release|release\s+event|anniversary)\b)?/gi)) {
    const p = m[1].toUpperCase();
    const code = p === "OP" || p === "SD" ? `${p}${m[2]}` : `${p}-${m[2]}`;
    // "OP03 PRE", "OP15 RE" / "OP15 Release Event", "OP09 ANN": the event group,
    // as TCGplayer codes it.
    const ev = m[3] ? (/^pre/i.test(m[3]) ? "PRE" : /^re/i.test(m[3]) ? "RE" : "ANN") : null;
    out.add(ev ? `${code} ${ev}` : code);
  }
  // "Monkey.D.Luffy [OPRP - ST01-001]": BinderPOS's code for the Revision Pack
  // reprint (TCGplayer's OP-RP), a different, cheaper printing than ST01's own.
  // Unread, it priced ST01-001 at a third of its market (2026-11-19).
  if (/\bOP-?RP\b/i.test(title)) out.add("OP-RP");
  return [...out];
}

/** The product type a store's sealed title names, in TCGplayer's vocabulary. */
export function sealedKindOfTitle(title: string): SealedKind | null {
  const t = title.toLowerCase();
  // Products we do not match from store titles (their names vary too much to
  // tell apart safely), and singles that name the product they came from.
  // A "Dash Pack" single ("Nami (Dash Pack) [Adventure on Kami's Island]") is not a booster pack.
  if (/illustration box|tin pack|gift collection|premium card collection|devil fruits|dash pack|don!!|\bdon card\b|alternate art|full art|parallel|\bmanga\b|\bleader\b|\[sp\]|\(sp\)/.test(t)) return null;
  const deck = /starter deck|ultra deck|deck set|\bst-?\d{2}\b/.test(t);
  const dbl = /double pack/.test(t);
  // A case is said in so many words ("Booster Box Case", "Booster Case (12
  // Boxes)", "Display Case"). "Booster Box (Case Fresh)" is a box; a title with
  // any other "case" in it is an accessory or a puzzle, and is not matched.
  const u = t.replace(/\bcase[\s-]fresh\b/g, "");
  if (/\b(?:box|booster|display|sealed|master)\s+case\b|\bcase\s+of\s+\d+|\bcase\s*\(\s*\d+\s*(?:x\s*)?(?:booster\s+)?(?:boxes|displays)\b/.test(u)) return deck || dbl ? "Display Case" : "Booster Case";
  if (/\bcase\b/.test(u)) return null;
  if (dbl) return /display/.test(t) ? "Display" : "Double Pack Set";
  if (deck) return /display/.test(t) ? "Display" : "Starter Deck";
  if (/sleeved/.test(t)) return "Sleeved Booster Pack";
  // European stores call a booster box a "display".
  if (/booster box|\bbox\b|\bdisplay\b/.test(t)) return "Booster Box";
  if (/booster pack|\bpack\b/.test(t)) return "Booster Pack";
  return null;
}

// "Loyalty Box" (a shop's own reward bundle, Galactic Gamez's "OP16 Loyalty Box" at
// US$100 against a US$186 box), "brick only" (a deck's cards without its box).
const NOT_SEALED_PRODUCT = /\b(empty|opened|open box|damaged|dented|live break|loyalty|mystery|brick only|cards only|no box|storage box|deck box|sleeves?|playmat|binder|card case|toploader|acrylic|protector|magnetic|lot of|bundle of|\d+\s?x\b|x\s?\d+\b)\b/i;

// "starter deck 24" (BeachesTCG): a deck's number said after "starter deck",
// and not a count ("Starter Deck 2-Pack", "2x").
const STARTER_DECK_NO = /\bstarter deck\s+(\d{1,2})\b(?!\s*-?\s*(?:packs?|pk|x|decks|bundle|lot)\b)/;
/** The number in a TCGplayer set name "Starter Deck 24: GREEN Jewelry Bonney" (null for "Ultra Deck: …", "Set Sail Deck Set"). */
const starterDeckNo = (setName: string | null): number | null => {
  const m = /^starter deck (\d{1,2}):/i.exec(setName ?? "");
  return m ? Number(m[1]) : null;
};

export function matchSealedTitle(title: string, sealed: SealedRef[]): { id: number } | { miss: string } {
  if (isForeign(title)) return { miss: "foreign" };
  if (NOT_SEALED_PRODUCT.test(title)) return { miss: "not-sealed" };
  if (cardNumbersIn(title).length) return { miss: "single" };
  const kind = sealedKindOfTitle(title);
  if (!kind) return { miss: "no-kind" };
  const lower = title.toLowerCase().replace(/[’']/g, "");
  const codes = setCodesIn(title);
  // "Vol. 2" / "Vol.2" / "Vol 2" are one spelling for a set name.
  const squash = (x: string) => x.toLowerCase().replace(/[’']/g, "").replace(/\bvol\.?\s*(\d)/g, "vol$1").replace(/[:\-–]/g, " ").replace(/\s+/g, " ").trim();
  const squashed = squash(title);
  const nameIn = (s: SealedRef) => {
    const n = squash(s.setName ?? "");
    return n.length >= 6 && squashed.includes(n) ? n : null;
  };
  // "Heroines Edition" is inside "Heroines Edition Vol. 2": when several sets'
  // names are in the title, only the longest (most specific) one is meant.
  const longestName = sealed.reduce((m, s) => Math.max(m, nameIn(s)?.length ?? 0), 0);
  // A title with no set code and no set name may still say the deck's number:
  // "starter deck 24" names the set TCGplayer calls "Starter Deck 24: …" and no
  // other (ST-10 and ST-13 are Ultra Decks, never "Starter Deck 10"). Where two
  // sets carry the number (ST-01 and its Super Pre-Release edition) it stays
  // ambiguous unless the title says which.
  const deckNo = !codes.length && longestName === 0 ? STARTER_DECK_NO.exec(lower)?.[1] : undefined;
  const bySet = (s: SealedRef) => {
    if (!s.setCode) return false;
    const sc = s.setCode.toUpperCase();
    // TCGplayer writes "EB05" where a title says "EB-05" (and "OP15-EB04" for a crossover set).
    if (codes.length) return codes.some((c) => sc === c || sc.replace(/-/g, "") === c.replace("-", "") || sc.startsWith(`${c}-`) || sc.endsWith(`-${c.replace("-", "")}`));
    if (deckNo != null) return starterDeckNo(s.setName) === Number(deckNo);
    const n = nameIn(s);
    return n != null && n.length === longestName;
  };
  let cands = sealed.filter((s) => s.kind === kind && bySet(s));
  // "Super Pre-Release Starter Deck 1" is not Starter Deck 1.
  if (/pre[\s-]?release/.test(lower)) cands = cands.filter((s) => /pre[\s-]?release/i.test(`${s.name} ${s.setName ?? ""}`));
  if (!cands.length) return { miss: "no-product" };
  // A title that says one set's code and ANOTHER set's whole name is not safe:
  // "The World's Strongest Warriors OP-18 J Booster Box" (OP-17's name, OP-18's
  // code, a Japanese box) was priced as the English OP-18 box (2026-12-17).
  if (codes.length && longestName > 0) {
    const named = sealed.filter((s) => nameIn(s)?.length === longestName).map((s) => squash(s.setName ?? ""));
    if (!cands.some((c) => named.includes(squash(c.setName ?? "")))) return { miss: "set-conflict" };
  }
  if (cands.length > 1) {
    // Romance Dawn's two box waves, and similar: only a title that says which.
    const wave = /wave\s*1|blue/.test(lower) ? "wave 1" : /wave\s*2|white/.test(lower) ? "wave 2" : null;
    if (wave) cands = cands.filter((s) => s.name.toLowerCase().includes(wave));
  }
  return cands.length === 1 ? { id: cands[0].id } : { miss: "ambiguous" };
}


// ── Sealed peer guard ────────────────────────────────────────────────────────

/** High-value, tightly priced sealed kinds: a store far under its peers here is a wrong product. */
const TIGHT_KINDS = new Set(["Booster Box", "Booster Case", "Display", "Display Case"]);

export interface PeerOffer {
  id: string;
  productId: number;
  market: string;
  source: string;
  priceCents: number;
  inStock: boolean;
}

/**
 * Store rows of a sealed product priced far under every other seller in the same
 * market: a Japanese box, a pack, a shop's own "loyalty box" or another set
 * matched to the product more often than a real deal (OP-18's box at US$94.99
 * and OP-16's at US$100 against US$165+ everywhere else, 2026-12-17). A store row
 * under 65% of the median of the other in-stock sellers (stores and TCGplayer,
 * never eBay) for a box, case or display, or under 50% for anything else, is
 * dropped, once there are three other sellers to judge by, unless it is at 75% of TCGplayer's market or more.
 * Only refuses. Pure.
 */
export function underpricedSealed(
  offers: PeerOffer[],
  kindOf: (productId: number) => string | null | undefined,
  /** TCGplayer's market (US cents) and a row's price in US cents: a row at 75% of the market or more always stays. */
  ref?: { marketUsdCents: (productId: number) => number | null | undefined; usd: (o: PeerOffer) => number },
): Set<string> {
  const groups = new Map<string, PeerOffer[]>();
  for (const o of offers) {
    if (!o.inStock || o.source.startsWith("ebay")) continue;
    const k = `${o.productId}|${o.market}`;
    groups.set(k, [...(groups.get(k) ?? []), o]);
  }
  const drop = new Set<string>();
  for (const rows of groups.values()) {
    if (rows.length < 4) continue;
    const ratio = TIGHT_KINDS.has(kindOf(rows[0].productId) ?? "") ? 0.65 : 0.5;
    for (const o of rows) {
      if (!o.source.startsWith("store:")) continue;
      const peers = rows.filter((r) => r !== o).map((r) => r.priceCents).sort((a, b) => a - b);
      const mid = peers.length % 2 ? peers[(peers.length - 1) / 2] : (peers[peers.length / 2 - 1] + peers[peers.length / 2]) / 2;
      // Old stock at its shelf price is real: near TCGplayer's market it stays, whatever the other shops ask
      // (a 2023 Yu-Gi-Oh! box at US$49.95 against a US$41 market and US$99 elsewhere, on TCG Prices' data).
      const mk = ref?.marketUsdCents(o.productId);
      if (o.priceCents < mid * ratio && !(mk != null && mk > 0 && ref!.usd(o) >= mk * 0.75)) drop.add(o.id);
    }
  }
  return drop;
}

// ── One store product ────────────────────────────────────────────────────────

export interface StoreMatchIndexes {
  cards: CardIndex;
  names: NameIndex;
  dons: DonIndex;
  sealed: SealedRef[];
}

export type StoreMatchPath = "number" | "name" | "don" | "sku" | "sealed";

// ── Event entries ────────────────────────────────────────────────────────────
// A store's event or tournament entry is never a product, whatever it names.
// BeachesTCG lists "One Piece - Pirates Party 2026 Vol.3 2-on-2 Battle format -
// Sat. September 12, 2026 01:00 PM" (product type "Event Entry", tagged SEALED)
// inside its One Piece collection. A product type that says it is an entry or
// a ticket, or a title that states a time of day ("@ 1:00pm", "10am Start"),
// is an event listing on every path.
const EVENT_PRODUCT_TYPE = /^(?:(?:event|tournament)s?\s+(?:entry|entries|tickets?|registration)|(?:event\s+)?tickets?)$/i;
const TIME_OF_DAY = /\b\d{1,2}(?::[0-5]\d)?\s?[ap]\.?m\b/i;
// The French way to state an event's time and day (Games Avenue, gamesavenue.fr, 2026-12-04: "Tournoi One Piece
// Card Game ST37/38 Event - Samedi 19 décembre à 16h", priced on the ST-37 deck): "à 16h", "14h30", "samedi 19".
// A handle drops the accent ("a-16h"), so "a" is read too, never inside a word.
const FRENCH_TIME = /(?:^|[^\p{L}\d])[aà]\s?(?:[01]?\d|2[0-3])\s?h(?:[0-5]\d)?(?![\p{L}\d])|(?<![\p{L}\d])(?:[01]?\d|2[0-3])h[0-5]\d(?![\p{L}\d])/iu;
const FRENCH_DAY = /\b(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\s+\d{1,2}\b/i;

export function isEventListing(title: string, productType?: string | null): boolean {
  return EVENT_PRODUCT_TYPE.test((productType ?? "").trim()) || TIME_OF_DAY.test(title) || isFrenchEventWords(title);
}

/** The French day or time alone: the only event words read from a handle (an English "4-pm" there can be a promo name). */
export const isFrenchEventWords = (s: string) => FRENCH_TIME.test(s) || FRENCH_DAY.test(s);

/** The miss a sealed-only store reports for a title the sealed path refused. */
function sealedOnlyMiss(miss: string): string {
  if (miss === "single") return "sealed-only-single";
  if (miss === "no-product" || miss === "ambiguous") return `sealed-${miss}`;
  return miss === "no-kind" ? "not-sealed" : miss;
}

/** A listing read as a sealed product that is really a card out of it, a pack opened on camera, an event... (lib/stray.ts). */
const isStray = (title: string, id: number, ix: StoreMatchIndexes, options: string[] = []) =>
  strayListing(title, options, ix.sealed.find((s) => s.id === id)?.name ?? "", metaOf(ix.cards).names) != null;

/**
 * The one product a store listing is, by the strict paths in order — its card
 * number, TCGplayer name + set, a DON!! card, the number in its SKUs, a sealed
 * product — or the reason none fits. The reason names the path that got
 * furthest: "sealed-ambiguous" is a sealed title, "don-no-set" a DON!! card,
 * "name-unmatched" a "Name [Set]" title none of them knew. A `sealedOnly` store
 * (lib/stores.ts) runs the sealed path alone: nothing it lists is ever priced
 * as a single ("sealed-only-single" when a title carries a card number).
 */
export function matchStoreProduct(
  title: string,
  skus: (string | null | undefined)[],
  ix: StoreMatchIndexes,
  meta: { tags?: string[] | string | null; productType?: string | null; sealedOnly?: boolean; handle?: string | null; body?: string | null; options?: string[]; defaultPrint?: string } = {},
): { id: number; path: StoreMatchPath } | { miss: string } {
  if (foreignByTags(meta.tags, meta.productType)) return { miss: "foreign" };
  // A store's handle keeps the language when its title drops it ("…-op-18-j-booster-box"), and its page's own label does.
  // Unless the title itself says English (a German shop's "(Englisch)" listing copied from its German one).
  if (!SAYS_ENGLISH.test(title) && (isForeignHandle(meta.handle) || foreignByLabel(meta.body))) return { miss: "foreign" };
  if (!saysEnglish(title) && foreignBySentence(meta.body)) return { miss: "foreign" };
  // A shop whose own cards are the Japanese or French print (lib/stores.ts `defaultPrint`) names neither: what it sells
  // is the English card only where a title, an option or the page's label says so.
  if (meta.defaultPrint && !saysEnglish(title) && !(meta.options ?? []).some(saysEnglish) && !labelled(meta.body).some((v) => ENGLISH_NAME.test(v))) return { miss: "foreign" };
  if (gradedByListing(meta.handle, meta.tags, meta.productType)) return { miss: "graded" };
  // The handle too: a shop can keep the day and time only there ("...-event-samedi-19-decembre-a-16h").
  if (isEventListing(title, meta.productType) || (meta.handle && isFrenchEventWords(meta.handle.replace(/-/g, " ")))) return { miss: "event" };
  if (meta.sealedOnly) {
    const s = matchSealedTitle(title, ix.sealed);
    if (!("id" in s)) return { miss: sealedOnlyMiss(s.miss) };
    return isStray(title, s.id, ix, meta.options) ? { miss: "sealed-stray" } : { id: s.id, path: "sealed" };
  }
  const r = matchStoreProductInner(title, skus, ix);
  if (!("id" in r)) return r;
  if (r.path === "sealed" && isStray(title, r.id, ix, meta.options)) return { miss: "sealed-stray" };
  // The one rule every path answers to: when the product's SKUs agree on ONE card
  // number, the card we picked must be that number. A title that says one number
  // and a SKU another, or a name the catalogue knows for a different card, is not
  // safe to price (understated, never wrong).
  const sn = skuCardNumber(skus);
  const cn = metaOf(ix.cards).byId.get(r.id)?.number;
  if (sn && cn && sn.toUpperCase() !== cn.toUpperCase()) return { miss: "sku-number-mismatch" };
  return r;
}

function matchStoreProductInner(
  title: string,
  skus: (string | null | undefined)[],
  ix: StoreMatchIndexes,
): { id: number; path: StoreMatchPath } | { miss: string } {
  const m = matchCardTitle(title, ix.cards);
  if ("id" in m) return { id: m.id, path: "number" };
  const byName = matchByName(title, ix.names);
  // The SKUs outrank a bare "Name [Set]" title. Stores list several different
  // cards under the SAME title ("Monkey.D.Luffy [The Time of Battle]" is OP16-015,
  // -052, -095 ... at one store), and the one the name index happens to know would
  // take them all; a SKU naming another number is that other card, not this one.
  const skuNumber = byName != null ? skuCardNumber(skus) : null;
  const nameNumber = byName != null ? metaOf(ix.cards).byId.get(byName)?.number : null;
  const skuDisagrees = skuNumber != null && nameNumber != null && nameNumber.toUpperCase() !== skuNumber.toUpperCase();
  if (byName != null && !skuDisagrees) return { id: byName, path: "name" };
  let miss: string = m.miss;
  if (m.miss === "no-number") {
    if (DON_TITLE.test(title)) {
      const d = matchDonTitle(title, ix.dons);
      if ("id" in d) return { id: d.id, path: "don" };
      miss = `don-${d.miss}`;
    } else {
      const k = matchCardBySku(title, skus, ix.cards);
      if ("id" in k) return { id: k.id, path: "sku" };
      if (k.miss !== "no-sku-number") miss = `sku-${k.miss}`;
      else if (trailingSet(title) || / - /.test(title)) miss = "name-unmatched";
    }
  }
  const s = matchSealedTitle(title, ix.sealed);
  if ("id" in s) return { id: s.id, path: "sealed" };
  if (s.miss === "no-product" || s.miss === "ambiguous") miss = `sealed-${s.miss}`;
  else if (s.miss === "not-sealed" && m.miss === "no-number") miss = "not-sealed";
  return { miss };
}
