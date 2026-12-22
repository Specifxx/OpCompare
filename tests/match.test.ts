import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  anyVariant,
  bestVariant,
  isGradedVariant,
  gradedByListing,
  buildCardIndex,
  buildDonIndex,
  buildNameIndex,
  canonSet,
  cardNumbersIn,
  conditionRank,
  matchByName,
  matchCardBySku,
  matchCardTitle,
  matchDonTitle,
  matchSealedTitle,
  matchStoreProduct,
  foreignByLabel,
  foreignBySentence,
  foreignByTags,
  isForeign,
  isEventListing,
  isFrenchEventWords,
  plausibleSealedPrice,
  plausibleSinglePrice,
  sealedPriceFloors,
  underpricedSealed,
  isForeignHandle,
  setCodesIn,
  skuCardNumber,
  type PrintingRef,
  type SealedRef,
  type StoreMatchIndexes,
} from "../src/lib/match";
import { STORES } from "../src/lib/stores";

// A slice of the real catalogue: OP01-120 Shanks's three printings, a release-
// event reprint, a Premium Booster alt art and promo prints that share a number.
const idx = buildCardIndex([
  { id: 1, name: "Shanks", number: "OP01-120", variant: null, setCode: "OP01", setName: "Romance Dawn" },
  { id: 2, name: "Shanks", number: "OP01-120", variant: "Parallel", setCode: "OP01", setName: "Romance Dawn" },
  { id: 3, name: "Shanks", number: "OP01-120", variant: "Parallel · Manga · Alternate Art", setCode: "OP01", setName: "Romance Dawn" },
  { id: 4, name: "Shanks", number: "OP01-120", variant: "Alternate Art", setCode: "PRB-01", setName: "Premium Booster -The Best-" },
  { id: 10, name: "Curiel", number: "OP16-004", variant: null, setCode: "OP16", setName: "The Time of Battle" },
  { id: 11, name: "Curiel", number: "OP16-004", variant: "Release Event", setCode: "OP16 RE", setName: "The Time of Battle Release Event Cards" },
  { id: 20, name: "Franky", number: "OP01-021", variant: null, setCode: "OP01", setName: "Romance Dawn" },
  { id: 21, name: "Franky", number: "OP01-021", variant: "Tournament Pack Vol. 2", setCode: "OP-PR", setName: "One Piece Promotion Cards" },
  { id: 22, name: "Franky", number: "OP01-021", variant: "Tournament Pack Vol. 2 · Winner", setCode: "OP-PR", setName: "One Piece Promotion Cards" },
  { id: 30, name: "Portgas.D.Ace", number: "OP13-119", variant: "Super Alternate Art", setCode: "OP13", setName: "Carrying On His Will" },
  { id: 31, name: "Portgas.D.Ace", number: "OP13-119", variant: "Red Super Alternate Art", setCode: "OP13", setName: "Carrying On His Will" },
  { id: 40, name: "Luffy", number: "OP01-024", variant: null, setCode: "OP01", setName: "Romance Dawn" },
  { id: 41, name: "Luffy", number: "OP01-024", variant: null, setCode: "OP-DD", setName: "One Piece Demo Deck Cards" },
  { id: 50, name: "Gecko Moria", number: "ST03-004", variant: "SP", setCode: "OP08", setName: "Two Legends" },
]);
const id = (t: string) => {
  const r = matchCardTitle(t, idx);
  return "id" in r ? r.id : r.miss;
};

test("card numbers are normalised", () => {
  assert.deepEqual(cardNumbersIn("Shanks [OP-01-120] SEC"), ["OP01-120"]);
  assert.deepEqual(cardNumbersIn("Uta (p-011)"), ["P-011"]);
  assert.deepEqual(cardNumbersIn("One Piece OP-13 Booster Box"), []);
});

test("the printing words decide which Shanks", () => {
  assert.equal(id("Shanks - OP01-120 - SEC"), 1);
  assert.equal(id("Shanks (Parallel) OP01-120"), 2);
  assert.equal(id("[ALTERNATE ART] Shanks (OP01-120) SEC"), 2);
  assert.equal(id("Shanks (Parallel) (Manga) (Alternate Art) OP01-120"), 3);
  assert.equal(id("Shanks OP01-120 Alternate Art PRB-01 The Best"), 4);
});

test("event prints need their stamp in the title", () => {
  assert.equal(id("Curiel OP16-004 Common"), 10);
  assert.equal(id("Curiel (Release Event) OP16-004"), 11);
});

test("the most specific promo wins when it is unique", () => {
  assert.equal(id("Franky OP01-021"), 20);
  assert.equal(id("Franky - OP01-021 - Tournament Pack Vol. 2"), 21);
  assert.equal(id("Franky - OP01-021 - Tournament Pack Vol. 2 [Winner]"), 22);
});

test("leftover words in a printing token are required", () => {
  assert.equal(id("Portgas.D.Ace OP13-119 Super Alternate Art"), 30);
  assert.equal(id("Portgas.D.Ace OP13-119 Red Super Alternate Art"), 31);
});

test("with no other signal, the number's home set wins", () => {
  assert.equal(id("Luffy OP01-024 Super Rare"), 40);
});

test("Special Card means SP", () => {
  assert.equal(id("One Piece - Two Legends - Gecko Moria (Special Card) - ST03-004"), 50);
});

test("a title naming a stamp, promo or reprint the printing lacks is skipped", () => {
  const ix = buildCardIndex([
    { id: 60, name: "Koala", number: "OP13-081", variant: null, setCode: "OP13", setName: "Carrying On His Will" },
    { id: 61, name: "Silvers Rayleigh", number: "OP14-108", variant: null, setCode: "OP14", setName: "The Azure Sea's Seven" },
    { id: 62, name: "Silvers Rayleigh", number: "OP14-108", variant: "Dash Pack", setCode: "OP14", setName: "The Azure Sea's Seven" },
    { id: 63, name: "Boa Marigold", number: "OP07-052", variant: null, setCode: "OP07", setName: "500 Years in the Future" },
    { id: 64, name: "Baby 5", number: "OP04-032", variant: null, setCode: "OP04", setName: "Kingdoms of Intrigue" },
    { id: 65, name: "Brannew", number: "OP03-089", variant: null, setCode: "OP03", setName: "Pillars of Strength" },
    { id: 66, name: "Vinsmoke Judge", number: "OP11-044", variant: null, setCode: "OP11", setName: "A Fist of Divine Speed" },
    { id: 67, name: "Alvida", number: "OP15-003", variant: null, setCode: "OP15", setName: "Adventure on Kami's Island" },
    { id: 68, name: "Concelot", number: "OP08-024", variant: null, setCode: "OP08", setName: "Two Legends" },
    { id: 69, name: "Concelot", number: "OP08-024", variant: "Pre-Release", setCode: "OP08 PRE", setName: "Two Legends Pre-Release Cards" },
    { id: 70, name: "Adio", number: "P-078", variant: null, setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2" },
    { id: 74, name: "Uta", number: "ST08-002", variant: null, setCode: "ST-08", setName: "Starter Deck 8: Monkey.D.Luffy" },
    { id: 71, name: "Sabo", number: "ST13-007", variant: null, setCode: "ST-13", setName: "Ultra Deck: The Three Brothers" },
    { id: 72, name: "Sabo", number: "ST13-007", variant: "Reprint", setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2" },
    { id: 73, name: "Sabo", number: "ST13-007", variant: "Pirate Foil", setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2" },
  ]);
  const m = (t: string) => {
    const r = matchCardTitle(t, ix);
    return "id" in r ? r.id : r.miss;
  };
  // Real titles whose printing TCGplayer doesn't list: once priced as the plain card.
  assert.equal(m("Koala (3rd Anniversary Stamp) - C - OP13-081"), "no-printing");
  assert.equal(m("Silvers Rayleigh (OP14-108) (V.2) - Unnumbered Promos (Rare) [UP-OP14-108]"), "no-printing");
  assert.equal(m("Boa Marigold [OP07 PRE - OP07-052 - Common] - 500 Years in the Future Pre-Release Cards"), "no-printing");
  assert.equal(m("Baby 5 (OP04-032) (V.2) PRB01 Uncommon Near Mint Englisch"), "no-printing");
  assert.equal(m("Brannew (OP03-089) (V.2) - The Best (Rare) [OP03-089]"), "no-printing");
  // Still matched: the word is the card's own name, its set, its tag or a P- promo.
  assert.equal(m("Vinsmoke Judge [OP11 - OP11-044]"), 66);
  assert.equal(m("Alvida (OP15-003) (V.1) - Adventure on Kami’s Island (Rare) [OP15-003]"), 67);
  assert.equal(m("Concelot [Two Legends Pre-Release Cards] OP08-024"), 69);
  assert.equal(m("Concelot OP08-024"), 68);
  assert.equal(m("Adio (P-078) (Promo)"), 70);
  assert.equal(m("Uta - ST08-002 - Starter Deck 8: Monkey.D.Luffy Promo"), 74);
  assert.equal(m("Uta (ST08-002) - Unnumbered Promos"), "no-printing");
  // A Premium Booster title with no printing words is the booster's reprint.
  assert.equal(m("One Piece - Premium Booster 02 - Sabo (Common) - ST13-007"), 72);
  assert.equal(m("Sabo (ST13-007) [PRB02 Foil]"), 72);
  assert.equal(m("Sabo - ST13-007 (Pirate Foil) [Premium Booster -The Best- Vol. 2]"), 73);
  assert.equal(m("Sabo ST13-007"), 71);
});

test("the set a title names decides, and a stray plain print is not a guess", () => {
  const ix = buildCardIndex([
    { id: 80, name: "Roronoa Zoro", number: "OP06-118", variant: null, setCode: "OP06", setName: "Wings of the Captain" },
    { id: 81, name: "Roronoa Zoro", number: "OP06-118", variant: "Alternate Art", setCode: "OP06", setName: "Wings of the Captain" },
    { id: 82, name: "Roronoa Zoro", number: "OP06-118", variant: "Alternate Art · Manga", setCode: "OP06", setName: "Wings of the Captain" },
    { id: 83, name: "Roronoa Zoro", number: "OP06-118", variant: "Manga", setCode: "PRB-01", setName: "Premium Booster -The Best-" },
    { id: 84, name: "Roronoa Zoro", number: "OP06-118", variant: "Reprint", setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2" },
    { id: 85, name: "Van Augur", number: "OP09-083", variant: null, setCode: "OP09", setName: "Emperors in the New World" },
    { id: 86, name: "Van Augur", number: "OP09-083", variant: "Reprint", setCode: "ST-27", setName: "Starter Deck 27: BLACK Marshall.D.Teach" },
    { id: 87, name: "Charlotte Praline", number: "OP03-111", variant: null, setCode: "OP03", setName: "Pillars of Strength" },
    { id: 88, name: "Charlotte Praline", number: "OP03-111", variant: "Pre-Release", setCode: "OP03 PRE", setName: "Pillars of Strength Pre-Release Cards" },
    { id: 89, name: "Braham", number: "OP15-110", variant: null, setCode: "OP15", setName: "Adventure on Kami's Island" },
    { id: 90, name: "Monkey.D.Luffy", number: "P-001", variant: null, setCode: "OP-DD", setName: "One Piece Demo Deck Cards" },
    { id: 91, name: "Monkey.D.Luffy", number: "P-001", variant: "Promotion Pack 2022", setCode: "OP-PR", setName: "One Piece Promotion Cards" },
    { id: 92, name: "Monkey.D.Luffy", number: "P-001", variant: "Premium Card Collection -BANDAI CARD GAMES Fest. 23-24 Edition-", setCode: "OP-PR", setName: "One Piece Promotion Cards" },
    { id: 93, name: "Sabo", number: "OP13-120", variant: null, setCode: "OP13", setName: "Carrying On His Will" },
    { id: 94, name: "Sabo", number: "OP13-120", variant: "Super Alternate Art", setCode: "OP13", setName: "Carrying On His Will" },
    { id: 95, name: "Sabo", number: "OP13-120", variant: "Red Super Alternate Art", setCode: "OP13", setName: "Carrying On His Will" },
    { id: 96, name: "Monkey.D.Luffy", number: "OP17-079", variant: "Alternate Art", setCode: "OP17", setName: "The World's Strongest Warriors" },
    { id: 97, name: "Monkey.D.Luffy", number: "OP17-079", variant: "Super Leader Alternate Art", setCode: "OP17", setName: "The World's Strongest Warriors" },
  ]);
  const m = (t: string) => {
    const r = matchCardTitle(t, ix);
    return "id" in r ? r.id : r.miss;
  };
  // A store's "Manga" is the original set's Manga unless the title says The Best.
  assert.equal(m("Roronoa Zoro (OP06-118) - Wings of the Captain (Manga Rare) [OP06-118]"), 82);
  assert.equal(m("Roronoa Zoro OP06-118 Manga Alt Art"), 82);
  assert.equal(m("Roronoa Zoro - OP06-118 - Secret Rare (Manga) - The Best"), 83);
  // A set code for another printing of the number: that printing or nothing.
  assert.equal(m("Van Augur (OP09-083) - Starter Deck: Black Marshall.D.Teach (Rare) [ST-27-OP09-083]"), 86);
  assert.equal(m("Van Augur (OP09-083) - Emperors in the New World (Rare)"), 85);
  // Event stamps written as set-code suffixes.
  assert.equal(m("Charlotte Praline [OP03 PRE - OP03-111]"), 88);
  assert.equal(m("Braham [OP15 RE - OP15-110]"), "no-printing");
  // Every promo P-001 is tagged; the untagged title is not the Demo Deck card.
  assert.equal(m("Monkey.D.Luffy (P-001)"), "ambiguous");
  assert.equal(m("Monkey.D.Luffy (Promotion Pack 2022) (P-001)"), 91);
  assert.equal(m("Monkey.D.Luffy (P-001) One Piece Demo Deck Cards"), 90);
  // "Red" and "Leader" count only as part of the printing's phrase.
  assert.equal(m("Sabo - OP13-120 - Red Leader (Super Alternate Art)"), 94);
  assert.equal(m("Sabo OP13-120 Red Super Alternate Art"), 95);
  assert.equal(m("Monkey.D.Luffy - OP17-079 - Leader (Alternate Art)"), 96);
  assert.equal(m("Monkey.D.Luffy (Super Leader Alternate Art) (OP17-079)"), 97);
  // Other graders' slabs.
  assert.equal(m("2024 Monkey.D.Luffy #P-001 Card Games Fest TAG 9"), "not-single");
});

test("never matched: foreign, graded, playsets, wrong names, unknown printings", () => {
  assert.equal(id("Shanks OP01-120 (Japanese)"), "foreign");
  assert.equal(id("Shanks (OP01-120) (V.1) - The Best (Non-English) (Secret Rare) [OP01-120]"), "foreign");
  assert.equal(id("PSA 10 Shanks OP01-120 Parallel"), "not-single");
  assert.equal(id("Playset (4) 4x Shanks OP01-120"), "not-single");
  assert.equal(id("Kaido OP01-120"), "name");
  assert.equal(id("Shanks OP01-120 Jolly Roger Foil"), "no-printing");
  assert.equal(id("Shanks OP01-120 / Shanks OP01-121"), "many-numbers");
});

// Real eBay titles of 22 December 2026, first rows on Europe's and the UK's card pages until then.
test("a foreign card says so in more words than Japanese", () => {
  for (const t of [
    "One Piece Tcg OP-14 The Azure Sea's Seven Booster Box JAPONESA",
    "Yamato - OP06-022 (Alt Art, Japanish) - One Piece Card Game",
    "One Piece Card Game - The Azure Sea’s Seven OP14 Japanisches Booster-Display",
    "Mosaico chino One Piece TCG Enel Op05-100 SP SR casi nuevo",
    "Tarjeta One Piece Francesa - Nami ALT PL OP11-041",
    "One Piece Juego de Cartas Oden Kozuki ST32-002 SR SP Holo Francés",
    "Buggy OP09-051 R Alt Art 🇯🇵 One Piece Emperors The New World CCG",
    "One Piece  – Starter Deck – ST29 « Egghead » 🇫🇷",
    "JAP One Piece Box Op10 Royal Blood",
    "One Piece Royal Blood OP-10-J Booster Box",
    "Carta One Piece Zoro OP01-001 (JP)",
  ]) assert.equal(isForeign(t), true, t);
  for (const t of [
    "One Piece TCG OP07 Booster Box 500 AÑOS EN EL FUTURO - ENG",
    "🇫🇷 One Piece OP-13 Booster Box ENG",
    "One Piece OP-13 Booster Box English, made in Japan",
    "Vinsmoke Judge OP06-062 Leader Wings of the Captain",
    "Franky OP04-083 Kingdoms of Intrigue",
  ]) assert.equal(isForeign(t), false, t);
  assert.equal(id("MLB Shanks OP01-120 Leader One Piece ProxyFoil Near Mint"), "not-single");
});

test("the TCGplayer-name path", () => {
  const n = buildNameIndex([
    { id: 7, tcgName: "Arlong (Alternate Art)", setNames: ["A Fist of Divine Speed", "A Fist of Divine Speed"] },
    { id: 8, tcgName: "Monet", setNames: ["Legacy of the Master Release Event Cards", "Legacy of the Master Release Event Cards"] },
    { id: 9, tcgName: "DON!! Card (Alternate Art)", setNames: ["Kingdoms of Intrigue", "Kingdoms of Intrigue"] },
    { id: 10, tcgName: "DON!! Card (Alternate Art)", setNames: ["Kingdoms of Intrigue", "Kingdoms of Intrigue"] },
  ]);
  assert.equal(matchByName("Arlong (Alternate Art) [A Fist of Divine Speed]", n), 7);
  assert.equal(matchByName("Monet - Legacy of the Master Release Event Cards Foil", n), 8);
  assert.equal(matchByName("DON!! Card (Alternate Art) [Kingdoms of Intrigue]", n), null);
  assert.equal(matchByName("Arlong (Alternate Art) [A Fist of Divine Speed] (Japanese)", n), null);
});

const sealed: SealedRef[] = [
  { id: 100, name: "Carrying On His Will Booster Box", kind: "Booster Box", setCode: "OP13", setName: "Carrying On His Will" },
  { id: 101, name: "Carrying On His Will Booster Pack", kind: "Booster Pack", setCode: "OP13", setName: "Carrying On His Will" },
  { id: 102, name: "Romance Dawn - Booster Box (Wave 1 - Blue)", kind: "Booster Box", setCode: "OP01", setName: "Romance Dawn" },
  { id: 103, name: "Romance Dawn - Booster Box (Wave 2 - White)", kind: "Booster Box", setCode: "OP01", setName: "Romance Dawn" },
  { id: 104, name: "Starter Deck 36: YELLOW Eustass\"Captain\"Kid", kind: "Starter Deck", setCode: "ST-36", setName: "Starter Deck 36: YELLOW Eustass\"Captain\"Kid" },
  { id: 105, name: "Carrying On His Will Booster Box Case", kind: "Booster Case", setCode: "OP13", setName: "Carrying On His Will" },
];
const sid = (t: string) => {
  const r = matchSealedTitle(t, sealed);
  return "id" in r ? r.id : r.miss;
};

test("sealed titles", () => {
  assert.deepEqual(setCodesIn("[OP-13] Box"), ["OP13"]);
  assert.equal(sid("One Piece Card Game: Booster Box – Carrying On His Will [OP-13]"), 100);
  assert.equal(sid("One Piece OP13 Display (24 Packs) EN"), 100);
  assert.equal(sid("One Piece Card Game [OP-13] Carrying On His Will Booster Pack"), 101);
  assert.equal(sid("One Piece Romance Dawn Booster Box"), "ambiguous");
  assert.equal(sid("One Piece Romance Dawn Booster Box Wave 2"), 103);
  assert.equal(sid("One Piece Starter Deck ST36 - Eustass Captain Kid"), 104);
  assert.equal(sid("One Piece OP-13 Booster Box (Japanese)"), "foreign");
  assert.equal(sid("Koala (Alternate Art) [Premium Booster -The Best-]"), "no-kind");
  assert.equal(sid("One Piece OP-13 Booster Box - Empty"), "not-sealed");
  // Cases: only when the title says "box case" or similar; accessories never.
  assert.equal(sid("One Piece Card Game OP-13 Booster Box Case (12 Boxes)"), 105);
  assert.equal(sid("One Piece OP13 Booster Box (Case Fresh)"), 100);
  assert.equal(sid("Alaris Design: Premium Acrylic Case for One Piece Card Game Booster Boxes (OP-13 onwards)"), "not-sealed");
  assert.equal(sid("One Piece OP-13 Booster Box with Magnetic Case"), "not-sealed");
  assert.equal(sid("One Piece OP-13 Booster Box Protector Case"), "not-sealed");
  assert.equal(sid("Super Pre-Release Starter Deck 36: Yellow Eustass Captain Kid ST-36"), "no-product");
  // A Dash Pack single is not a booster pack.
  assert.equal(sid("Nami (Dash Pack) [Adventure on Kami's Island]"), "no-kind");
});

test("conditions and variants", () => {
  assert.equal(conditionRank("Near Mint"), 0);
  assert.equal(conditionRank("Lightly Played"), 1);
  assert.equal(conditionRank("Moderately Played"), 2);
  assert.equal(conditionRank("Heavily Played"), 3);
  assert.equal(conditionRank("Damaged"), 4);
  assert.deepEqual(
    bestVariant([
      { title: "Lightly Played", price: "8.00", available: true },
      { title: "Near Mint", price: "10.00", available: true },
      { title: "Near Mint Japanese", price: "2.00", available: true },
      { title: "Near Mint", price: "9.00", available: false },
    ]),
    { priceCents: 1000, condition: "NM" },
  );
  assert.equal(bestVariant([{ title: "Near Mint", price: "9.00", available: false }]), null);
});

test("graded slab variants never price the raw card (Stomping Grounds, 2026-11-19)", () => {
  // Real variants of Stomping Grounds' "Shanks (Wanted Poster) OP09-004": the
  // US$115 slab was published as the Near Mint price; the raw card was A$344.
  assert.deepEqual(
    bestVariant([
      { title: "Graded - Beckett 9.5", price: "115.00", available: true },
      { title: "Near Mint", price: "344.00", available: true },
    ]),
    { priceCents: 34400, condition: "NM" },
  );
  for (const t of ["Graded - Beckett 9.5", "PSA 10", "BGS 9.5 Black Label", "CGC 9", "Slab", "Graded / PSA 9", "TAG 10", "SGC 10", "ACE Grading 10"]) {
    assert.ok(isGradedVariant(t), t);
    assert.equal(bestVariant([{ title: t, price: "50.00", available: true }]), null, t);
  }
  for (const t of ["Near Mint", "Lightly Played", "Near Mint Foil", "Default Title", "Moderately Played / Foil"]) assert.ok(!isGradedVariant(t), t);
  // Another language's printing, named in the store's language (zillerstore.it).
  assert.deepEqual(
    bestVariant([
      { title: "NM / Giapponese / SECRETRARE - (Secret Rare) - OP-09: Emperors in the New Wor.", price: "7.00", available: true },
      { title: "NM / Inglese / SECRETRARE - (Secret Rare) - OP-09: Emperors in the New Wor.", price: "19.00", available: true },
    ])?.priceCents,
    1900,
  );
  assert.equal(bestVariant([{ title: "Englisch / Near Mint / Regulär", price: "5.00", available: true }])?.priceCents, 500);
  // eldartcg.com's Portgas.D.Ace OP13-119 comes in French alone: not the English card's price, in stock or greyed.
  const french = [{ title: "Français / Near Mint / Régulière", price: "2.00", available: true }];
  assert.equal(bestVariant(french), null);
  assert.equal(anyVariant(french), null);
  // Out of stock: the greyed price is the raw card's, never the slab's.
  assert.equal(anyVariant([{ title: "PSA 10", price: "40.00", available: false }, { title: "Near Mint", price: "90.00", available: false }]), 9000);
  assert.equal(anyVariant([{ title: "PSA 10", price: "40.00", available: false }]), null);
});

test("prices far from market are treated as mismatches", () => {
  assert.equal(plausibleSinglePrice(1000, 10000), false);
  assert.equal(plausibleSinglePrice(9000, 10000), true);
  assert.equal(plausibleSinglePrice(50000, 1000), false);
  assert.equal(plausibleSinglePrice(25, 10), true);
});

// ── A real catalogue slice (TCGplayer, 2026-10-03) and real store titles ─────
// Every printing of each number below, exactly as the import indexes it, so
// "exactly one printing fits" is tested against the real competition.
const REAL: PrintingRef[] = [
  { id: 643731, name: "Shanks", number: "OP12-007", variant: null, setCode: "OP12", setName: "Legacy of the Master", setTcgName: "Legacy of the Master" },
  { id: 649293, name: "Shanks", number: "OP12-007", variant: "Release Event", setCode: "OP12 RE", setName: "Legacy of the Master Release Event Cards", setTcgName: "Legacy of the Master Release Event Cards" },
  { id: 707116, name: "Charlotte Chiffon", number: "OP17-105", variant: null, setCode: "OP17", setName: "The World's Strongest Warriors", setTcgName: "The World's Strongest Warriors" },
  { id: 712733, name: "Charlotte Chiffon", number: "OP17-105", variant: "Release Event", setCode: "OP17 RE", setName: "The World's Strongest Warriors Release Event Cards", setTcgName: "The World's Strongest Warriors Release Event Cards" },
  { id: 685382, name: "Rebecca", number: "OP15-039", variant: null, setCode: "OP15-EB04", setName: "Adventure on Kami's Island", setTcgName: "Adventure on Kami's Island" },
  { id: 685383, name: "Rebecca", number: "OP15-039", variant: "Alternate Art", setCode: "OP15-EB04", setName: "Adventure on Kami's Island", setTcgName: "Adventure on Kami's Island" },
  { id: 719666, name: "Rebecca", number: "OP15-039", variant: "Flame-Flame Fruit Coliseum", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 500116, name: "Sogeking", number: "OP03-122", variant: "Alternate Art", setCode: "OP03", setName: "Pillars of Strength", setTcgName: "Pillars of Strength" },
  { id: 500118, name: "Sogeking", number: "OP03-122", variant: "Alternate Art · Manga", setCode: "OP03", setName: "Pillars of Strength", setTcgName: "Pillars of Strength" },
  { id: 501997, name: "Sogeking", number: "OP03-122", variant: null, setCode: "OP03", setName: "Pillars of Strength", setTcgName: "Pillars of Strength" },
  { id: 587710, name: "Sogeking", number: "OP03-122", variant: "Manga", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
  { id: 615564, name: "Monkey.D.Luffy", number: "ST21-001", variant: null, setCode: "ST-21", setName: "Starter Deck 21: EX Gear 5", setTcgName: "ST-21: Starter Deck 21 EX Gear 5" },
  { id: 615565, name: "Monkey.D.Luffy", number: "ST21-001", variant: "Parallel", setCode: "ST-21", setName: "Starter Deck 21: EX Gear 5", setTcgName: "ST-21: Starter Deck 21 EX Gear 5" },
  { id: 656655, name: "Monkey.D.Luffy", number: "ST21-001", variant: "Luffy Deck", setCode: "LT-01", setName: "Learn Together Deck Set", setTcgName: "Learn Together Deck Set" },
  { id: 706313, name: "Monkey.D.Luffy", number: "ST21-001", variant: null, setCode: "ST-31", setName: "Starter Deck 31: RED Monkey.D.Luffy", setTcgName: "ST-31: Starter Deck 31 RED Monkey.D.Luffy" },
  { id: 288298, name: "Blast Breath", number: "ST04-016", variant: null, setCode: "ST-04", setName: "Starter Deck 4: Animal Kingdom Pirates", setTcgName: "ST-04: Starter Deck 4 Animal Kingdom Pirates" },
  { id: 426897, name: "Blast Breath", number: "ST04-016", variant: "Super Pre-Release", setCode: "ST-04 PRE", setName: "Starter Deck 4: Animal Kingdom Pirates (Super Pre-Release Edition)", setTcgName: "ST-04: Starter Deck 4 Animal Kingdom Pirates (Super Pre-Release Edition)" },
  { id: 546671, name: "Blast Breath", number: "ST04-016", variant: "Premium Card Collection -Best Selection Vol. 1-", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 593589, name: "Blast Breath", number: "ST04-016", variant: "Jolly Roger Foil", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
  { id: 593902, name: "Blast Breath", number: "ST04-016", variant: "Textured Foil", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
  { id: 599780, name: "Blast Breath", number: "ST04-016", variant: null, setCode: "OP-RP", setName: "Revision Pack Cards", setTcgName: "Revision Pack Cards" },
  { id: 706355, name: "Bartholomew Kuma", number: "ST35-005", variant: null, setCode: "ST-35", setName: "Starter Deck 35: RED/BLACK Sabo", setTcgName: "ST-35: Starter Deck 35 RED/BLACK Sabo" },
  { id: 685362, name: "Brook", number: "OP15-022", variant: null, setCode: "OP15-EB04", setName: "Adventure on Kami's Island", setTcgName: "Adventure on Kami's Island" },
  { id: 685363, name: "Brook", number: "OP15-022", variant: "Alternate Art", setCode: "OP15-EB04", setName: "Adventure on Kami's Island", setTcgName: "Adventure on Kami's Island" },
  { id: 596924, name: "Shanks", number: "OP09-004", variant: null, setCode: "OP09", setName: "Emperors in the New World", setTcgName: "Emperors in the New World" },
  { id: 596925, name: "Shanks", number: "OP09-004", variant: "Manga", setCode: "OP09", setName: "Emperors in the New World", setTcgName: "Emperors in the New World" },
  { id: 596926, name: "Shanks", number: "OP09-004", variant: "Alternate Art", setCode: "OP09", setName: "Emperors in the New World", setTcgName: "Emperors in the New World" },
  { id: 596927, name: "Shanks", number: "OP09-004", variant: "Wanted Poster", setCode: "OP09", setName: "Emperors in the New World", setTcgName: "Emperors in the New World" },
  { id: 635477, name: "Shanks", number: "OP09-004", variant: "English Version 2nd Anniversary Set", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 646743, name: "Shanks", number: "OP09-004", variant: "Championship 25-26 Offline Regionals Season 2", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 656025, name: "Shanks", number: "OP09-004", variant: "Reprint", setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2", setTcgName: "Premium Booster -The Best- Vol. 2" },
  { id: 657442, name: "Shanks", number: "OP09-004", variant: "SP · Gold", setCode: "OP13", setName: "Carrying On His Will", setTcgName: "Carrying On His Will" },
  { id: 657443, name: "Shanks", number: "OP09-004", variant: "SP · Silver", setCode: "OP13", setName: "Carrying On His Will", setTcgName: "Carrying On His Will" },
  { id: 288235, name: "Tony Tony.Chopper", number: "ST01-006", variant: null, setCode: "ST-01", setName: "Starter Deck 1: Straw Hat Crew", setTcgName: "ST-01: Starter Deck 1 Straw Hat Crew" },
  { id: 416671, name: "Tony Tony.Chopper", number: "ST01-006", variant: "Super Pre-Release", setCode: "ST-01 PRE", setName: "Starter Deck 1: Straw Hat Crew (Super Pre-Release Edition)", setTcgName: "ST-01: Starter Deck 1 Straw Hat Crew (Super Pre-Release Edition)" },
  { id: 455815, name: "Tony Tony.Chopper", number: "ST01-006", variant: "Treasure Cup", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 485267, name: "Tony Tony.Chopper", number: "ST01-006", variant: "Alternate Art", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 501749, name: "Tony Tony.Chopper", number: "ST01-006", variant: "3-on-3 Cup · Winner", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 501750, name: "Tony Tony.Chopper", number: "ST01-006", variant: "3-on-3 Cup · Participant", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 504476, name: "Tony Tony.Chopper", number: "ST01-006", variant: "Premium Card Collection -ONE PIECE FILM RED Edition-", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 523819, name: "Tony Tony.Chopper", number: "ST01-006", variant: "Gift Collection 2023", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 557289, name: "Tony Tony.Chopper", number: "ST01-006", variant: "English Version 1st Anniversary Set", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 586180, name: "Tony Tony.Chopper", number: "ST01-006", variant: "Jolly Roger Foil", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
  { id: 593574, name: "Tony Tony.Chopper", number: "ST01-006", variant: "Full Art", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
  { id: 593575, name: "Tony Tony.Chopper", number: "ST01-006", variant: "Alternate Art", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
  { id: 602800, name: "Tony Tony.Chopper", number: "ST01-006", variant: null, setCode: "OP-DD", setName: "One Piece Demo Deck Cards", setTcgName: "One Piece Demo Deck Cards" },
  { id: 528666, name: "Satori", number: "OP05-105", variant: null, setCode: "OP05", setName: "Awakening of the New Era", setTcgName: "Awakening of the New Era" },
  { id: 586804, name: "Satori", number: "OP05-105", variant: "Alternate Art", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
  { id: 586805, name: "Satori", number: "OP05-105", variant: "Jolly Roger Foil", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
  { id: 593476, name: "Satori", number: "OP05-105", variant: "Full Art", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
  { id: 594332, name: "Satori", number: "OP05-105", variant: "Reprint", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
  { id: 599736, name: "Satori", number: "OP05-105", variant: "Welcome Pack Vol. 1", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 545825, name: "Crocodile", number: "OP07-040", variant: null, setCode: "OP07", setName: "500 Years in the Future", setTcgName: "500 Years in the Future" },
  { id: 552110, name: "Crocodile", number: "OP07-040", variant: "Pre-Release", setCode: "OP07 PRE", setName: "500 Years in the Future Pre-Release Cards", setTcgName: "500 Years in the Future Pre-Release Cards" },
  { id: 588175, name: "Crocodile", number: "OP07-040", variant: "ST15 - ST20 Release Event Winner Pack", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 588176, name: "Crocodile", number: "OP07-040", variant: "ST15 - ST20 Release Event Pack", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 641222, name: "Crocodile", number: "OP07-040", variant: "Judge Pack Vol. 6", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 648089, name: "Crocodile", number: "OP07-040", variant: "Seven Warlords of the Sea Binder Set", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 656197, name: "Crocodile", number: "OP07-040", variant: "Reprint", setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2", setTcgName: "Premium Booster -The Best- Vol. 2" },
  { id: 656198, name: "Crocodile", number: "OP07-040", variant: "Pirate Foil", setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2", setTcgName: "Premium Booster -The Best- Vol. 2" },
  { id: 656200, name: "Crocodile", number: "OP07-040", variant: "Alternate Art", setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2", setTcgName: "Premium Booster -The Best- Vol. 2" },
  { id: 454556, name: "Okiku", number: "OP01-035", variant: null, setCode: "OP01", setName: "Romance Dawn", setTcgName: "Romance Dawn" },
  { id: 499432, name: "Okiku", number: "OP01-035", variant: "Judge", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 503243, name: "Okiku", number: "OP01-035", variant: "Tournament Pack Vol. 4", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 503247, name: "Okiku", number: "OP01-035", variant: "Winner Pack Vol. 4", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 525308, name: "Okiku", number: "OP01-035", variant: "CS 2023 Celebration Pack", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 545922, name: "Okiku", number: "OP01-035", variant: "SP", setCode: "OP07", setName: "500 Years in the Future", setTcgName: "500 Years in the Future" },
  { id: 564253, name: "Okiku", number: "OP01-035", variant: "Premium Card Collection -BANDAI CARD GAMES Fest. 23-24 Edition-", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 653430, name: "Roronoa Zoro", number: "PRB02-006", variant: null, setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2", setTcgName: "Premium Booster -The Best- Vol. 2" },
  { id: 653431, name: "Roronoa Zoro", number: "PRB02-006", variant: "Alternate Art", setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2", setTcgName: "Premium Booster -The Best- Vol. 2" },
  { id: 670642, name: "Roronoa Zoro", number: "PRB02-006", variant: "SP", setCode: "OP14", setName: "The Azure Sea's Seven", setTcgName: "The Azure Sea's Seven" },
  { id: 693119, name: "Roronoa Zoro", number: "PRB02-006", variant: "Welcome Pack 2026 Vol.1", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 707252, name: "Roronoa Zoro", number: "PRB02-006", variant: "Round 1 Promo", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 482423, name: "Edward.Newgate", number: "OP02-004", variant: null, setCode: "OP02", setName: "Paramount War", setTcgName: "Paramount War" },
  { id: 485861, name: "Edward.Newgate", number: "OP02-004", variant: "Alternate Art", setCode: "OP02", setName: "Paramount War", setTcgName: "Paramount War" },
  { id: 514045, name: "Edward.Newgate", number: "OP02-004", variant: "Championship 2023", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 516553, name: "Edward.Newgate", number: "OP02-004", variant: "SP", setCode: "OP04", setName: "Kingdoms of Intrigue", setTcgName: "Kingdoms of Intrigue" },
  { id: 586182, name: "Edward.Newgate", number: "OP02-004", variant: "Alternate Art", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
  { id: 594317, name: "Edward.Newgate", number: "OP02-004", variant: "Reprint", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
  { id: 596970, name: "Buggy", number: "OP09-042", variant: null, setCode: "OP09", setName: "Emperors in the New World", setTcgName: "Emperors in the New World" },
  { id: 596971, name: "Buggy", number: "OP09-042", variant: "Parallel", setCode: "OP09", setName: "Emperors in the New World", setTcgName: "Emperors in the New World" },
  { id: 633944, name: "Buggy", number: "OP09-042", variant: null, setCode: "ST-25", setName: "Starter Deck 25: BLUE Buggy", setTcgName: "ST-25: Starter Deck 25 BLUE Buggy" },
  { id: 635470, name: "Buggy", number: "OP09-042", variant: "English Version 2nd Anniversary Set", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 615590, name: "Monkey.D.Luffy", number: "ST21-014", variant: null, setCode: "ST-21", setName: "Starter Deck 21: EX Gear 5", setTcgName: "ST-21: Starter Deck 21 EX Gear 5" },
  { id: 615591, name: "Monkey.D.Luffy", number: "ST21-014", variant: "Parallel", setCode: "ST-21", setName: "Starter Deck 21: EX Gear 5", setTcgName: "ST-21: Starter Deck 21 EX Gear 5" },
  { id: 656673, name: "Monkey.D.Luffy", number: "ST21-014", variant: "Luffy Deck", setCode: "LT-01", setName: "Learn Together Deck Set", setTcgName: "Learn Together Deck Set" },
  { id: 661704, name: "Monkey.D.Luffy", number: "ST21-014", variant: "3rd Anniversary Treasure Campaign Pack", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 541637, name: "Kumacy", number: "OP06-085", variant: null, setCode: "OP06", setName: "Wings of the Captain", setTcgName: "Wings of the Captain" },
  { id: 541744, name: "Kumacy", number: "OP06-085", variant: "Pre-Release", setCode: "OP06 PRE", setName: "Wings of the Captain Pre-Release Cards", setTcgName: "Wings of the Captain Pre-Release Cards" },
  { id: 708072, name: "Charlotte Linlin", number: "OP17-112", variant: "Manga", setCode: "OP17", setName: "The World's Strongest Warriors", setTcgName: "The World's Strongest Warriors" },
  { id: 711324, name: "Charlotte Linlin", number: "OP17-112", variant: "Alternate Art", setCode: "OP17", setName: "The World's Strongest Warriors", setTcgName: "The World's Strongest Warriors" },
  { id: 711325, name: "Charlotte Linlin", number: "OP17-112", variant: null, setCode: "OP17", setName: "The World's Strongest Warriors", setTcgName: "The World's Strongest Warriors" },
  { id: 558036, name: "Robson", number: "OP08-013", variant: null, setCode: "OP08", setName: "Two Legends", setTcgName: "Two Legends" },
  { id: 576455, name: "Robson", number: "OP08-013", variant: "Pre-Release", setCode: "OP08 PRE", setName: "Two Legends Pre-Release Cards", setTcgName: "Two Legends Pre-Release Cards" },
  { id: 454554, name: "Izo", number: "OP01-033", variant: null, setCode: "OP01", setName: "Romance Dawn", setTcgName: "Romance Dawn" },
  { id: 483155, name: "Izo", number: "OP01-033", variant: "Tournament Pack Vol. 2", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 483156, name: "Izo", number: "OP01-033", variant: "Tournament Pack Vol. 2 · Winner", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 525307, name: "Izo", number: "OP01-033", variant: "CS 2023 Celebration Pack", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 564252, name: "Izo", number: "OP01-033", variant: "Premium Card Collection -BANDAI CARD GAMES Fest. 23-24 Edition-", setCode: "OP-PR", setName: "One Piece Promotion Cards", setTcgName: "One Piece Promotion Cards" },
  { id: 586589, name: "Izo", number: "OP01-033", variant: "Jolly Roger Foil", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
  { id: 593284, name: "Izo", number: "OP01-033", variant: "Full Art", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
  { id: 593285, name: "Izo", number: "OP01-033", variant: "Alternate Art", setCode: "PRB-01", setName: "Premium Booster -The Best-", setTcgName: "Premium Booster -The Best-" },
];
const real = buildCardIndex(REAL);
const r = (t: string) => {
  const x = matchCardTitle(t, real);
  return "id" in x ? x.id : x.miss;
};
const bySku = (t: string, ...skus: string[]) => {
  const x = matchCardBySku(t, skus, real);
  return "id" in x ? x.id : x.miss;
};

test("SKU numbers: one number, never a foreign SKU", () => {
  assert.equal(skuCardNumber(["OP12-007-EN-NF-1", "OP12-007-EN-NF-2"]), "OP12-007");
  assert.equal(skuCardNumber(["op17-105-Normal-707116"]), "OP17-105");
  assert.equal(skuCardNumber(["OP15-EB04-OP15-039-AA-EN-FO-1"]), "OP15-039");
  assert.equal(skuCardNumber(["ST-21-ST21-001-EN-NF-1"]), "ST21-001");
  assert.equal(skuCardNumber(["OP12007-1234567"]), "OP12-007");
  assert.equal(skuCardNumber(["op12-66-Normal-643805"]), "OP12-066");
  assert.equal(skuCardNumber(["OP12-007-JP-NF-1"]), null);
  assert.equal(skuCardNumber(["OP12-007-EN-1", "OP12-008-EN-1"]), null);
  assert.equal(skuCardNumber(["8355828", ""]), null);
});

test("SKU numbers lend a number to a numberless title, strictly", () => {
  assert.equal(bySku("Shanks [Legacy of the Master]", "OP12-007-EN-NF-1"), 643731);
  assert.equal(bySku("Charlotte Chiffon", "op17-105-Normal-707116"), 707116);
  assert.equal(bySku("Rebecca (Alternate Art) [Adventure on Kami's Island]", "OP15-EB04-OP15-039-AA-EN-FO-1"), 685383);
  assert.equal(bySku("Sogeking (Alternate Art)", "SNG-OZC-OP03-122-SEC-NM-1"), 500116);
  // Not the Learn Together deck's ST21-001 (its "Luffy Deck" tag is in the title by accident).
  assert.equal(bySku("Monkey.D.Luffy [Starter Deck EX: Gear 5]", "ST-21-ST21-001-EN-NF-1"), 615564);
  // A set the catalogue doesn't know is a printing it doesn't list.
  assert.equal(bySku("Blast Breath [Best Selection Vol.1]", "OP-PR-ST04-016-EN-FO-1"), "unknown-set");
  assert.equal(bySku("Bartholomew Kuma [One Piece Film: Red]", "OP-PR-ST35-005-EN-FO-1"), "unknown-set");
  // A known set that isn't the matched printing's: the SKU's card, not this listing.
  assert.equal(bySku("Bartholomew Kuma [Starter Deck: Blue Buggy]", "ST35-005-EN-1"), "set-mismatch");
});

test("Alternative Art, Alt. Art and SP said as a set's special", () => {
  assert.equal(r("Brook (OP15-022) - Op15-022, Alternative Art"), 685363);
  assert.equal(r("Shanks (OP09-004) - Alternative Art"), 596926);
  assert.equal(r("Okiku (OP07 Special) - OP01-035 - Rare"), 545922);
  assert.equal(r("Roronoa Zoro (PRB02-006) - The Azure Sea's Seven (Special Rare) [OP14-PRB02-006]"), 670642);
  assert.equal(r("Edward.Newgate (OP04 Special) - OP02-004"), 516553);
  // OP13's Shanks SP is Gold or Silver; a title that says neither stays unmatched.
  assert.equal(typeof r("Shanks (OP09-004) - Carrying on his Will (Special Rare) [OP13-OP09-004]"), "string");
});

test("Full Art and Alternate Art share a key; the phrase decides between them", () => {
  assert.equal(r("Tony Tony.Chopper (ST01-006) (Full Art) (ST01-006) [Premium Booster -The Best-]"), 593574);
  assert.equal(r("Satori (Full Art) (OP05-105) [Premium Booster -The Best-]"), 593476);
  assert.equal(r("Satori (Alternate Art) (OP05-105) [Premium Booster -The Best-]"), 586804);
});

test("the Seven Warlords Binder Set is a promo, not a binder", () => {
  assert.equal(r("Crocodile (Seven Warlords of the Sea Binder Set) - OP07-040"), 648089);
  assert.equal(r("Crocodile OP07-040 in a 9-pocket binder"), "not-single");
});

test("a bracketed set in its older TCGplayer name still names the set", () => {
  assert.equal(r("Buggy (OP09-042) [Starter Deck: Blue Buggy]"), 633944);
  assert.equal(r("Monkey.D.Luffy (014) (ST21-014) [Starter Deck EX: Gear 5] Foil"), 615590);
});

test("numbers with a rarity suffix or written as the set's short number", () => {
  assert.deepEqual(cardNumbersIn("Kumacy - OP06-085UC - Wings of the Captain"), ["OP06-085"]);
  assert.equal(r("Kumacy - OP06-085UC - Wings of the Captain"), 541637);
  assert.equal(r("Charlotte Linlin (112) (Alternate Art) - The World's Strongest Warriors (OP17)"), 711324);
  assert.deepEqual(setCodesIn("Sai [OP15 Release Event]"), ["OP15 RE"]);
  assert.deepEqual(setCodesIn("OP-05 Pre-Release"), ["OP05 PRE"]);
  assert.deepEqual(setCodesIn("OP09 Anniversary"), ["OP09 ANN"]);
});

test("store words for printings TCGplayer doesn't list are never the plain card", () => {
  assert.equal(r("Robson (OP08-013) OP08P Uncommon Near Mint Englisch"), "no-printing");
  assert.equal(r("Izo (OP01-033) (Extended Art)"), "no-printing");
  assert.equal(r("Izo OP01-033 - OP-13 Carrying On His Will Box Topper"), "no-printing");
  assert.equal(r("Blast Breath (-Best Selection Vol. 1-) - ST04-016 - Common"), "no-printing");
  // BinderPOS's "OPRP" is the Revision Pack reprint, never ST04's own card (2026-11-19:
  // "Monkey.D.Luffy [OPRP - ST01-001]" priced ST01-001 at a third of market).
  assert.equal(r("Blast Breath [OPRP - ST04-016]"), 599780);
  assert.equal(r("Blast Breath [OP-RP - ST04-016]"), 599780);
});

test("canonical set names on the name path", () => {
  const n = buildNameIndex([
    { id: 288272, tcgName: "Dracule Mihawk", setNames: ["Starter Deck 3: The Seven Warlords of The Sea", "ST-03: Starter Deck 3 The Seven Warlords of The Sea"] },
    { id: 422377, tcgName: "Dracule Mihawk", setNames: ["Starter Deck 3: The Seven Warlords of The Sea (Super Pre-Release Edition)", "ST-03: Starter Deck 3 The Seven Warlords of The Sea (Super Pre-Release Edition)"] },
    { id: 454527, tcgName: "Sai", setNames: ["Romance Dawn", "Romance Dawn"] },
    { id: 454598, tcgName: "Dracule Mihawk", setNames: ["Romance Dawn", "Romance Dawn"] },
    { id: 454664, tcgName: "Shanks", setNames: ["Romance Dawn", "Romance Dawn"] },
    { id: 477316, tcgName: "Shanks", setNames: ["Starter Deck 5: Film Edition", "ST-05: Starter Deck 5 Film Edition"] },
    { id: 486394, tcgName: "Dracule Mihawk", setNames: ["Paramount War", "Paramount War"] },
    { id: 486644, tcgName: "Dracule Mihawk", setNames: ["Paramount War Pre-Release Cards", "Paramount War Pre-Release Cards"] },
    { id: 503224, tcgName: "Shanks", setNames: ["Starter Deck 8: Monkey.D.Luffy", "ST-08: Starter Deck 8 Monkey.D.Luffy"] },
    { id: 539282, tcgName: "Shanks", setNames: ["Wings of the Captain", "Wings of the Captain"] },
    { id: 541639, tcgName: "Sai", setNames: ["Wings of the Captain", "Wings of the Captain"] },
    { id: 541745, tcgName: "Sai", setNames: ["Wings of the Captain Pre-Release Cards", "Wings of the Captain Pre-Release Cards"] },
    { id: 542109, tcgName: "Dracule Mihawk", setNames: ["Starter Deck 12: Zoro and Sanji", "ST-12: Starter Deck 12 Zoro and Sanji"] },
    { id: 543611, tcgName: "Shanks", setNames: ["Ultra Deck: The Three Brothers", "ST-13: Ultra Deck The Three Brothers"] },
    { id: 545829, tcgName: "Dracule Mihawk", setNames: ["500 Years in the Future", "500 Years in the Future"] },
    { id: 552071, tcgName: "Dracule Mihawk", setNames: ["500 Years in the Future Pre-Release Cards", "500 Years in the Future Pre-Release Cards"] },
    { id: 581004, tcgName: "Shanks", setNames: ["Starter Deck 16: GREEN Uta", "ST-16: Starter Deck 16 GREEN Uta"] },
    { id: 596978, tcgName: "Dracule Mihawk", setNames: ["Emperors in the New World", "Emperors in the New World"] },
    { id: 597025, tcgName: "Catarina Devon", setNames: ["Emperors in the New World", "Emperors in the New World"] },
    { id: 600781, tcgName: "Catarina Devon", setNames: ["Emperors in the New World: 2nd Anniversary Tournament Cards", "Emperors in the New World: 2nd Anniversary Tournament Cards"] },
    { id: 602807, tcgName: "Sai", setNames: ["One Piece Demo Deck Cards", "One Piece Demo Deck Cards"] },
    { id: 617065, tcgName: "Dracule Mihawk", setNames: ["Royal Blood", "Royal Blood"] },
    { id: 617090, tcgName: "Sai", setNames: ["Royal Blood", "Royal Blood"] },
    { id: 620769, tcgName: "Sai", setNames: ["Royal Blood Release Event Cards", "Royal Blood Release Event Cards"] },
    { id: 633180, tcgName: "Catarina Devon", setNames: ["Starter Deck 27: BLACK Marshall.D.Teach", "ST-27: Starter Deck 27 BLACK Marshall.D.Teach"] },
    { id: 634282, tcgName: "Come On!! We'll Fight You!! (Reprint)", setNames: ["Starter Deck 23: RED Shanks", "ST-23: Starter Deck 23 RED Shanks"] },
    { id: 643758, tcgName: "Dracule Mihawk", setNames: ["Legacy of the Master", "Legacy of the Master"] },
    { id: 648094, tcgName: "Trafalgar Law (Seven Warlords of the Sea Binder Set)", setNames: ["One Piece Promotion Cards", "One Piece Promotion Cards"] },
    { id: 656042, tcgName: "Come On!! We'll Fight You!! (Reprint)", setNames: ["Premium Booster -The Best- Vol. 2", "Premium Booster -The Best- Vol. 2"] },
    { id: 671370, tcgName: "Shanks", setNames: ["The Azure Sea's Seven", "The Azure Sea's Seven"] },
    { id: 685369, tcgName: "Dracule Mihawk", setNames: ["Adventure on Kami's Island", "Adventure on Kami's Island"] },
    { id: 685389, tcgName: "Sai", setNames: ["Adventure on Kami's Island", "Adventure on Kami's Island"] },
    { id: 686365, tcgName: "Dracule Mihawk", setNames: ["Adventure on Kami's Island Release Event Cards", "Adventure on Kami's Island Release Event Cards"] },
    { id: 686433, tcgName: "Sai", setNames: ["Adventure on Kami's Island Release Event Cards", "Adventure on Kami's Island Release Event Cards"] },
    { id: 695990, tcgName: "Shanks", setNames: ["The Time of Battle", "The Time of Battle"] },
    { id: 696072, tcgName: "Dracule Mihawk", setNames: ["The Time of Battle", "The Time of Battle"] },
    { id: 696086, tcgName: "Catarina Devon", setNames: ["The Time of Battle", "The Time of Battle"] },
    { id: 696714, tcgName: "Shanks", setNames: ["The Time of Battle Release Event Cards", "The Time of Battle Release Event Cards"] },
    { id: 696758, tcgName: "Dracule Mihawk", setNames: ["The Time of Battle Release Event Cards", "The Time of Battle Release Event Cards"] },
    { id: 706325, tcgName: "Dracule Mihawk", setNames: ["Starter Deck 32: GREEN Roronoa Zoro", "ST-32: Starter Deck 32 GREEN Roronoa Zoro"] },
  ]);
  assert.equal(matchByName("Catarina Devon [Starter Deck: Black Marshall.D.Teach]", n), 633180);
  assert.equal(matchByName("Dracule Mihawk [Starter Deck: Zoro and Sanji]", n), 542109);
  assert.equal(matchByName("Sai [Adventure on Kami's Island Release Event]", n), 686433);
  assert.equal(matchByName("Shanks [Starter Deck: GREEN Uta]", n), 581004);
  assert.equal(matchByName("Come On!! We'll Fight You!! (Reprint) [Starter Deck: Red Shanks]", n), 634282);
  assert.equal(matchByName("Trafalgar Law (Seven Warlords of the Sea Binder Set) [One Piece Promotion Cards]", n), 648094);
  assert.equal(canonSet("ST-01: Starter Deck 1 Straw Hat Crew (Super Pre-Release Edition)"), canonSet("Super Pre-Release Starter Deck: Straw Hat Crew"));
  // A canonical key that names two products is no key at all.
  const two = buildNameIndex([
    { id: 1, tcgName: "Nami", setNames: ["Starter Deck 1: Straw Hat Crew"] },
    { id: 2, tcgName: "Nami", setNames: ["ST-01: Starter Deck Straw Hat Crew Cards"] },
  ]);
  assert.equal(matchByName("Nami [Starter Deck: Straw Hat Crew]", two), null);
});

const DONS = buildDonIndex([
  { id: 456059, tcgName: "DON!! Card (Manga) (Alternate Art)", setCode: "OP01", setName: "Romance Dawn" },
  { id: 456320, tcgName: "DON!! Card // One Piece Film RED Promo", setCode: "OP01", setName: "Romance Dawn" },
  { id: 482273, tcgName: "DON!! Card (Manga)", setCode: "OP02", setName: "Paramount War" },
  { id: 517476, tcgName: "DON!! Card (Alternate Art)", setCode: "OP04", setName: "Kingdoms of Intrigue" },
  { id: 517477, tcgName: "DON!! Card (Color) (Special DON!! Card Pack)", setCode: "OP04", setName: "Kingdoms of Intrigue" },
  { id: 517478, tcgName: "DON!! Card (Black & White) (Special DON!! Card Pack)", setCode: "OP04", setName: "Kingdoms of Intrigue" },
  { id: 549342, tcgName: "DON!! Card", setCode: "OP02", setName: "Paramount War" },
  { id: 586188, tcgName: "DON!! Card (Sakazuki) (Gold)", setCode: "PRB-01", setName: "Premium Booster -The Best-" },
  { id: 586886, tcgName: "DON!! Card (Perona) (Gold)", setCode: "PRB-01", setName: "Premium Booster -The Best-" },
  { id: 587706, tcgName: "DON!! Card (Luffy) (Gold)", setCode: "PRB-01", setName: "Premium Booster -The Best-" },
  { id: 593814, tcgName: "DON!! Card (Luffy)", setCode: "PRB-01", setName: "Premium Booster -The Best-" },
  { id: 593817, tcgName: "DON!! Card (Perona)", setCode: "PRB-01", setName: "Premium Booster -The Best-" },
  { id: 593824, tcgName: "DON!! Card (Sakazuki)", setCode: "PRB-01", setName: "Premium Booster -The Best-" },
  { id: 655118, tcgName: "DON!! Card (GEAR5 Luffy) (Gold)", setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2" },
  { id: 655119, tcgName: "DON!! Card (GEAR5 Luffy)", setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2" },
  { id: 655126, tcgName: "DON!! Card (Teach) (Gold)", setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2" },
  { id: 655128, tcgName: "DON!! Card (Teach)", setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2" },
  { id: 655895, tcgName: "DON!! Card (Gear 4 Luffy)", setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2" },
  { id: 655896, tcgName: "DON!! Card (Gear 4 Luffy) (Gold)", setCode: "PRB-02", setName: "Premium Booster -The Best- Vol. 2" },
]);
const don = (t: string) => {
  const x = matchDonTitle(t, DONS);
  return "id" in x ? x.id : x.miss;
};

test("DON!! cards: the set, every word of the printing, nothing it lacks, one fit", () => {
  assert.equal(don("DON!! Card (Teach) (Gold) [PRB-02]"), 655126);
  assert.equal(don("DON!! Card (Teach) [PRB-02]"), 655128);
  assert.equal(don("DON!! Card (Sakazuki) [Premium Booster -The Best-]"), 593824);
  assert.equal(don("DON!! Card (Perona) - Premium Booster -The Best-"), 593817);
  assert.equal(don("DON!! Card (Black & White) (Special DON!! Card Pack) [OP04]"), 517478);
  assert.equal(don("DON!! Card (Special DON!! Card Pack) (Color) [Kingdoms of Intrigue]"), 517477);
  // Romance Dawn has no plain alternate-art DON!!: not the Film RED promo.
  assert.equal(don("DON!! Card (Alternate Art) - Romance Dawn"), "no-printing");
  // "Vol. 2" names PRB-02, which has no plain Luffy: not PRB-01's.
  assert.equal(don("DON!! Card (Luffy) - Premium Booster -The Best- Vol. 2"), "no-printing");
  // A store's own version numbers are never readable; no set, no match.
  assert.equal(don("Don!! (PRB Perona) (V.2) PRB01 DON!! Near Mint Englisch"), "no-printing");
  assert.equal(don("DON!! Card (Teach) (Gold)"), "no-set");
});

test("a store product runs every path in order and says which one missed", () => {
  const ix: StoreMatchIndexes = {
    cards: real,
    names: buildNameIndex([{ id: 581004, tcgName: "Shanks", setNames: ["Starter Deck 16: GREEN Uta"] }]),
    dons: DONS,
    sealed: [
      ...sealed,
      { id: 106, name: "Adventure on Kami's Island Booster Pack", kind: "Booster Pack", setCode: "OP15-EB04", setName: "Adventure on Kami's Island" },
    ],
  };
  const m = (t: string, ...skus: string[]) => {
    const x = matchStoreProduct(t, skus, ix);
    return "id" in x ? `${x.path}:${x.id}` : x.miss;
  };
  assert.equal(m("Shanks (OP12-007) [Legacy of the Master]"), "number:643731");
  assert.equal(m("Shanks [Starter Deck: GREEN Uta]"), "name:581004");
  assert.equal(m("DON!! Card (Teach) [PRB-02]"), "don:655128");
  assert.equal(m("Shanks [Legacy of the Master]", "OP12-007-EN-NF-1"), "sku:643731");
  assert.equal(m("One Piece OP13 Display (24 Packs) EN"), "sealed:100");
  assert.equal(m("Nami (Dash Pack) [Adventure on Kami's Island]"), "name-unmatched");
  assert.equal(m("DON!! Card (Alternate Art) - Romance Dawn"), "don-no-printing");
  assert.equal(m("Blast Breath [Best Selection Vol.1]", "OP-PR-ST04-016-EN-FO-1"), "sku-unknown-set");
  assert.equal(m("One Piece Romance Dawn Booster Box"), "sealed-ambiguous");
  assert.equal(m("Shanks OP01-120 (Japanese)"), "foreign");
});

test("a bare \"Name [Set]\" title never takes a card whose SKUs name another number (wrong-price report: Rhystic Nostalgia Gaming, OP16-015 vs OP16-052)", () => {
  const luffy = (id: number, number: string) => ({ id, name: "Monkey.D.Luffy", number, variant: null, setCode: "OP16", setName: "The Time of Battle" });
  const ix: StoreMatchIndexes = {
    cards: buildCardIndex([luffy(693419, "OP16-015"), luffy(693420, "OP16-052"), luffy(693421, "OP16-095")]),
    // The plain name is the one unique key; the other printings carry "(052)" in TCGplayer's name.
    names: buildNameIndex([
      { id: 693419, tcgName: "Monkey.D.Luffy", setNames: ["The Time of Battle"] },
      { id: 693420, tcgName: "Monkey.D.Luffy (052)", setNames: ["The Time of Battle"] },
    ]),
    dons: [],
    sealed: [],
  };
  const m = (t: string, ...skus: string[]) => {
    const x = matchStoreProduct(t, skus, ix);
    return "id" in x ? `${x.path}:${x.id}` : x.miss;
  };
  // Five products at one store, one title (rhysticnostalgiagaming.com.au, handles -1 .. -4):
  assert.equal(m("Monkey.D.Luffy [The Time of Battle]", "OP16-015-EN-FO-1", "OP16-015-EN-FO-2"), "name:693419");
  assert.equal(m("Monkey.D.Luffy [The Time of Battle]", "OP16-052-EN-NF-1", "OP16-052-EN-NF-2"), "sku:693420");
  assert.equal(m("Monkey.D.Luffy [The Time of Battle]", "OP16-095-EN-FO-1"), "sku:693421");
  // A SKU number the catalogue doesn't list is a miss, never the card the name index knows.
  assert.notEqual(m("Monkey.D.Luffy [The Time of Battle]", "OP16-999-EN-NF-1"), "name:693419");
  // No SKU at all: the name path still answers (the import then refuses duplicated titles).
  assert.equal(m("Monkey.D.Luffy [The Time of Battle]"), "name:693419");
});

test("a store's own language tag marks a foreign card even when the title says nothing (wrong-price report: The Card Spot, OP16-118)", () => {
  // thecardspot.com.au/products/op16-118-portgas-d-ace-one-piece-tcg-1: tags ["Japanese"], body "Language: Japanese"
  assert.equal(foreignByTags(["Japanese"]), true);
  assert.equal(foreignByTags("Japanese, Singles"), true);
  assert.equal(foreignByTags(["English"]), false);
  assert.equal(foreignByTags(["English", "Japanese"]), true, "a mixed listing is not safe to price");
  assert.equal(foreignByTags([], "Japanese"), true);
  assert.equal(foreignByTags(undefined), false);
  assert.equal(foreignByTags(["Alternate Art", "OP16"]), false);
  const ix: StoreMatchIndexes = { cards: buildCardIndex([{ id: 694932, name: "Portgas.D.Ace", number: "OP16-118", variant: null, setCode: "OP16", setName: "The Time of Battle" }]), names: buildNameIndex([]), dons: [], sealed: [] };
  const title = "OP16-118 Portgas D.Ace - One Piece TCG";
  const hit = matchStoreProduct(title, [], ix);
  assert.ok("id" in hit && hit.id === 694932, "without the tag the title alone matches");
  assert.deepEqual(matchStoreProduct(title, [], ix, { tags: ["Japanese"] }), { miss: "foreign" });
  assert.ok("id" in matchStoreProduct(title, [], ix, { tags: ["English"] }));
});

test("the language a shop's page states in a label (European shops, 2026-12-22)", () => {
  // The words of real pages: tradingcardsxxx.fr and dracaugames.com ("Langue : Française", the English boxes "Langue : Anglaise"),
  // cartespokemon.com ("Langue : Japonais (JP)"), lorenzone.fr ("Langue : Français"), sunnystore.es ("IDIOMA: JAPONÉS").
  for (const body of [
    "<ul><li><strong>Langue :</strong> Française</li><li>24 boosters</li></ul>",
    "<p>Langue&nbsp;: Fran&ccedil;aise</p>",
    "<li>Langue : Japonais (JP)</li>",
    "<p>IDIOMA: JAPONÉS</p>",
    "<p>Sprache: Deutsch</p>",
    "<p>Lingua: Italiano</p>",
    "<p>Language: Traditional Chinese</p>",
  ])
    assert.equal(foreignByLabel(body), true, body);
  for (const body of [
    "<ul><li><strong>Langue :</strong> Anglaise</li></ul>",
    "<p>Language: English</p>",
    "<p>Language: English / French</p>",
    "<p>Langue : Français ou Anglais</p>",
    // A word in a sentence is no label: "Sprache: ist ein ..." names no language, and a French shop writes French.
    "<p>Die Sprache: ist ein spannendes Thema. Deutsch und Englisch.</p>",
    "<p>Le display français arrive plus tard ; celui-ci contient 24 boosters.</p>",
    "",
    null,
    undefined,
  ])
    assert.equal(foreignByLabel(body), false, String(body));

  const sealed: SealedRef[] = [
    { id: 300, name: "Carrying On His Will Booster Box", kind: "Booster Box", setCode: "OP13", setName: "Carrying On His Will" },
    { id: 301, name: "Starter Deck 35: RED/BLACK Sabo", kind: "Starter Deck", setCode: "ST35", setName: "Starter Deck 35: RED/BLACK Sabo" },
  ];
  const ix: StoreMatchIndexes = { cards: buildCardIndex([]), names: buildNameIndex([]), dons: [], sealed };
  const box = "One Piece - Display 24 boosters OP-13 : Successeurs";
  const french = "<li><strong>Langue :</strong> Française</li>";
  assert.deepEqual(matchStoreProduct(box, ["OP-2025-09 / DIS-OP13-FR"], ix), { id: 300, path: "sealed" }, "the title alone reads as the English box");
  assert.deepEqual(matchStoreProduct(box, ["OP-2025-09 / DIS-OP13-FR"], ix, { body: french }), { miss: "foreign" });
  assert.deepEqual(matchStoreProduct("Starter Deck Rouge & Noir Sabo ST-35 – ONE PIECE Card Game", ["TD-OPST35"], ix, { body: "<li>Langue : Japonais (JP)</li>" }), { miss: "foreign" });
  // The same shop's English box, and a title that says English over a label copied from the French listing.
  assert.deepEqual(matchStoreProduct(box, [], ix, { body: "<li><strong>Langue :</strong> Anglaise</li>" }), { id: 300, path: "sealed" });
  assert.deepEqual(matchStoreProduct("One Piece Display OP-13 Booster Box (Englisch)", [], ix, { body: "<p>Sprache: Deutsch</p>" }), { id: 300, path: "sealed" });
});

test("the language in a sentence of the shop's page, where the page names English nowhere (2026-12-22)", () => {
  // cartespokemon.com says it on 73 of its 79 sealed One Piece pages and nowhere in a title; the other shops as named.
  for (const body of [
    "<p>Display Box One Piece OP-13.</p><ul><li>Cartes Officielles Japonaises</li></ul>",
    "<p>10 boosters scellés. <strong>Version :</strong> Japonais (JP)</p>",
    "<p>Chaque booster contient 6 cartes en japonais.</p>",
    "<p>La display contient 24 boosters japonais scellés.</p>", // tradehunter.fr
    "<ul><li>Produit original japonais</li></ul>", // hikarudistribution.com
    "<p>Each sealed Japanese booster box includes 24 packs.</p>", // commonlands.com
    "<p>Carte in Lingua Giapponese</p>", // pokecardsstore.it
    "<p>1 deck de 51 cartes en Fran&ccedil;ais</p>", // manamecha.com
    "<p>Carte promotionnelle One Piece card game japonaise neuve, garantie sans défauts en provenance du Japon.</p>", // baroncollections.fr
    "<p>One Piece Card Game en édition japonaise.</p>",
    "<p>Carte provenant du set OP12 en japonais.</p>",
  ])
    assert.equal(foreignBySentence(body), true, body);
  for (const body of [
    // Both editions on one page: it weighs them against each other, or answers a question about them.
    "<p>Cartes en Anglais ou en Français.</p>",
    "<p>Les cartes sont-elles en français ? Non, elles sont en anglais.</p>",
    "<p>ATTENTION: Image is of the Japanese booster, this product will be the English one.</p>",
    // The country, the maker, the picture and the other edition are not the print.
    "<p>English version, made in Japan.</p>",
    "<p>The illustration is of the Japanese version.</p>",
    "<p>Expédié du Japon en 2 à 5 jours ouvrés.</p>",
    "<p>Fabricant : Bandai Co., Ltd., Tokyo, Japan</p>",
    "<p>12 cartes par booster, alors que l'édition japonaise en contient 6.</p>",
    "<p>…with art by Some of Japan's Most Skilled Animators!</p>",
    "",
    null,
    undefined,
  ])
    assert.equal(foreignBySentence(body), false, String(body));

  const sealed: SealedRef[] = [{ id: 300, name: "Carrying On His Will Booster Box", kind: "Booster Box", setCode: "OP13", setName: "Carrying On His Will" }];
  const ix: StoreMatchIndexes = {
    cards: buildCardIndex([{ id: 2, name: "Shanks", number: "OP01-120", variant: null, setCode: "OP01", setName: "Romance Dawn" }]),
    names: buildNameIndex([]),
    dons: [],
    sealed,
  };
  const says = "<li>Cartes Officielles Japonaises</li>";
  assert.deepEqual(matchStoreProduct("Display Box One Piece Inherited Will OP-13", [], ix), { id: 300, path: "sealed" }, "the title alone reads as the English box");
  assert.deepEqual(matchStoreProduct("Display Box One Piece Inherited Will OP-13", [], ix, { body: says }), { miss: "foreign" });
  assert.deepEqual(matchStoreProduct("Carte One Piece Romance Dawn OP01-120 : Shanks", [], ix, { body: says }), { miss: "foreign" }, "a card's page too");
  // A title that says English, in any of the ways shops do, outranks a sentence.
  for (const t of ["One Piece OP-13 Booster Box ENG", "One Piece Card Game - Display OP13 - Version Anglaise !", "One Piece Card Game Booster Display OP13 (24 Packs) - EN"])
    assert.deepEqual(matchStoreProduct(t, [], ix, { body: says }), { id: 300, path: "sealed" }, t);
});

test("another language's name bent by German, Dutch and French, and in brackets (European shops, 2026-12-22)", () => {
  for (const t of [
    "Bandai One Piece OP-08 Two Legends Booster Display | Koreanische Version | 24 Booster | 6 Karten pro Pack",
    "OP-12 Legacy of the Master – One Piece Card Game Display (24 Booster Packs, Japanische Version)",
    "One Piece Card Game – The Azure Sea’s Seven OP14 Japanisches Booster-Display (24 Boosterpacks)",
    "One Piece OP08 Koreaans Booster Box",
    "One Piece – Royal Blood Booster Box OP-10 (JAPAN)",
  ])
    assert.equal(isForeign(t), true, t);
  for (const t of [
    // Where an English card was printed is not its language: seven US shops write TCGplayer's own name for this one.
    "Come On!! We'll Fight You!! (OP09-020 — MADE IN JAPAN) [Emperors in the New World]",
    "One Piece OP-18 – The Dominance of God – Display & Booster (Englisch)",
    "One Piece Card Game ! Display 24 boosters OP11 \"A Fist of Divine Speed\" Version Anglaise !",
    "One Piece Card Game OP-15 Adventure on Kami's Island Booster Box",
  ])
    assert.equal(isForeign(t), false, t);
});

test("a shop whose own cards are the Japanese or French print: only what says English there is the English card (2026-12-22)", () => {
  const ix: StoreMatchIndexes = {
    cards: buildCardIndex([
      { id: 1, name: "Roronoa Zoro", number: "OP06-118", variant: null, setCode: "OP06", setName: "Wings of the Captain" },
      { id: 2, name: "Nefertari Vivi", number: "EB03-001", variant: null, setCode: "EB03", setName: "Extra Booster: One Piece Heroines Edition" },
    ]),
    names: buildNameIndex([]),
    dons: [],
    sealed: [],
  };
  // cartespokemon.com ships from Japan and says so of its boxes; its 3,490 single cards name no language at all.
  const zoro = "Carte One Piece  Wings Of Captain OP06-118 : Roronoa Zoro";
  const sleeves = ["Sleeve", "⭐ Protection Top-Loader ⭐", "🔒 Protection Magnetic Loader 🔒"];
  assert.deepEqual(matchStoreProduct(zoro, ["OPC-OP06-118"], ix, { options: sleeves }), { id: 1, path: "number" }, "anywhere else it is the English card");
  assert.deepEqual(matchStoreProduct(zoro, ["OPC-OP06-118"], ix, { options: sleeves, defaultPrint: "Japanese" }), { miss: "foreign" });
  // lorenzone.fr's own cards are French; what is not says so in the title, an option or the label.
  assert.deepEqual(matchStoreProduct("EB03-001 - Nefertari Vivi V1", ["OPC-EB03-001"], ix, { defaultPrint: "French", body: "<p>Extension EB03 Heroines Edition</p>" }), { miss: "foreign" });
  for (const [t, defaultPrint] of [
    ["Booster - The Dominance of God / OP-18 (Anglais)", "French"],
    ["Carte One Piece  CARD GAME English 2nd ANNIVERSARY SET OP09-051 (Parallèle 4): Buggy", "Japanese"],
  ])
    assert.notDeepEqual(matchStoreProduct(t, [], ix, { defaultPrint }), { miss: "foreign" }, t);
  assert.deepEqual(matchStoreProduct("EB03-001 - Nefertari Vivi V1", [], ix, { defaultPrint: "French", options: ["EN", "JP"] }), { id: 2, path: "number" });
  assert.deepEqual(matchStoreProduct("EB03-001 - Nefertari Vivi V1", [], ix, { defaultPrint: "French", body: "<p>Langue : Anglais | État : Neuf</p>" }), { id: 2, path: "number" });
  assert.equal(bestVariant([{ title: "JP", price: "1.00", available: true }, { title: "EN", price: "2.00", available: true }])?.priceCents, 200, "and the English option is the one priced");
  assert.deepEqual(STORES.filter((s) => s.defaultPrint).map((s) => [s.key, s.defaultPrint]), [["cartespokemon", "Japanese"], ["lorenzone", "French"]], "a shop is added with its own DECISIONS entry");
});

test("a slab titled like the raw card is refused by its handle, tag or type (2026-11-19 snapshot)", () => {
  // Real handles from the 19 Nov snapshot, each published as the raw card's price.
  for (const h of [
    "boa-hancock-op15-release-event-winner-one-piece-promotion-cards-686458-grade-10-foil-en-psa-6acaa70112dff78c56cfc9b0",
    "monkey-d-luffy-one-piece-card-game-st29-001-psa-10",
    "monkey-d-luffy-119-alternate-art-op05-op05-119-grade-9-5-foil-en-bgs-0020846423",
    "one-piece-promotion-cards-psa10-176040558-don-card-la-dodgers-2026-promo-foil-don",
    "awakening-of-the-new-era-op05-119-psa10-88396308-monkey-d-luffy-119-alternate-art-op05-119-foil-secret-rare",
    "monkey-d-luffy-event-pack-vol-2-p-033-eng-psa10",
    "shanks-op09-004-cgc-9-5",
  ]) assert.ok(gradedByListing(h), h);
  // Raw cards keep their handles, including a random one with "psa" inside a word.
  for (const h of [
    "product_26qjfzjs75bjpsa41nfm56v345",
    "roronoa-zoro-prb02-006-sp-the-azure-seas-seven-op14",
    "nami-op15-086-op15-eb04-op15-086",
    "trafalgar-law-010-tr-op07-st10-010",
    "upgrade-pack-op16",
  ]) assert.ok(!gradedByListing(h), h);
  assert.ok(gradedByListing("x", ["Graded"]));
  assert.ok(gradedByListing("x", "One Piece, PSA", null));
  assert.ok(gradedByListing("x", [], "Graded Cards"));
  assert.ok(!gradedByListing("x", ["One Piece", "Singles", "Near Mint"], "Single"));
  assert.ok(!gradedByListing("x", ["Grading Supplies? no", "Upgrade"]));
  const ix: StoreMatchIndexes = { cards: buildCardIndex([{ id: 530122, name: "Monkey.D.Luffy", number: "OP05-119", variant: null, setCode: "OP05", setName: "Awakening of the New Era" }]), names: buildNameIndex([]), dons: [], sealed: [] };
  const title = "OP05-119 Monkey.D.Luffy - One Piece TCG";
  assert.ok("id" in matchStoreProduct(title, [], ix, { handle: "monkey-d-luffy-op05-119-alternate-art" }));
  assert.deepEqual(matchStoreProduct(title, [], ix, { handle: "monkey-d-luffy-119-alternate-art-op05-op05-119-grade-9-5-foil-en-bgs-0020846423" }), { miss: "graded" });
});

test("every path answers to the SKU number: a title number and a SKU number that disagree is no match", () => {
  const luffy = (id: number, number: string) => ({ id, name: "Monkey.D.Luffy", number, variant: null, setCode: "OP16", setName: "The Time of Battle" });
  const ix: StoreMatchIndexes = { cards: buildCardIndex([luffy(1, "OP16-015"), luffy(2, "OP16-052")]), names: buildNameIndex([]), dons: [], sealed: [] };
  const r = (t: string, ...skus: string[]) => { const x = matchStoreProduct(t, skus, ix); return "id" in x ? x.id : x.miss; };
  assert.equal(r("Monkey.D.Luffy (OP16-015) [The Time of Battle]", "OP16-015-EN-NF-1"), 1);
  assert.equal(r("Monkey.D.Luffy (OP16-015) [The Time of Battle]", "OP16-052-EN-NF-1"), "sku-number-mismatch");
  assert.equal(r("Monkey.D.Luffy (OP16-015) [The Time of Battle]", "OP16-015-EN-NF-1", "OP16-052-EN-NF-2"), 1, "SKUs that disagree among themselves give no number to compare");
});

test("the import skips a bare title that a store shares between products, whatever path matched the twin", () => {
  const src = fs.readFileSync(path.resolve(__dirname, "../src/lib/import.ts"), "utf8");
  assert.match(src, /for \(const \{ p \} of matched\) sameTitle\.set\(/);
  assert.match(src, /name-duplicate-title/);
  assert.match(src, /tags: p\.tags, productType: p\.product_type/);
});

test("Extra Booster boxes: EB-05 is the catalogue's EB05, and Vol. 2 is never the first Heroines box (no eBay prices on /eb05-preorders)", () => {
  const refs: SealedRef[] = [
    { id: 666891, name: "Extra Booster: One Piece Heroines Edition Box", kind: "Booster Box", setCode: "EB03", setName: "Extra Booster: One Piece Heroines Edition" },
    { id: 666892, name: "Extra Booster: One Piece Heroines Edition Box Case", kind: "Booster Case", setCode: "EB03", setName: "Extra Booster: One Piece Heroines Edition" },
    { id: 711385, name: "Extra Booster: One Piece Heroines Edition Vol.2 - Booster Box", kind: "Booster Box", setCode: "EB05", setName: "Extra Booster: One Piece Heroines Edition Vol. 2" },
    { id: 711386, name: "Extra Booster: One Piece Heroines Edition Vol.2 - Booster Box Case", kind: "Booster Case", setCode: "EB05", setName: "Extra Booster: One Piece Heroines Edition Vol. 2" },
  ];
  const id = (t: string) => {
    const r = matchSealedTitle(t, refs);
    return "id" in r ? r.id : r.miss;
  };
  assert.equal(id("One Piece Card Game EB-05 Extra Booster Heroines Edition Vol. 2 Booster Box Sealed"), 711385);
  assert.equal(id("One Piece TCG Extra Booster Heroines Edition Vol.2 EB05 Booster Box English"), 711385);
  assert.equal(id("One Piece Card Game Extra Booster: One Piece Heroines Edition Vol.2 Booster Box"), 711385);
  assert.equal(id("One Piece Card Game Extra Booster - One Piece Heroines Edition Vol 2 Booster Box Case"), 711386);
  // The first Heroines box, with or without its code, stays the first box.
  assert.equal(id("One Piece Card Game Extra Booster: One Piece Heroines Edition Booster Box"), 666891);
  assert.equal(id("One Piece Card Game EB-03 Heroines Edition Booster Box"), 666891);
});

// ── BeachesTCG (AU), 2026-10-19: a sealed-only store ─────────────────────────
// Its whole One Piece collection as read that day (tests/fixtures/stores/
// beaches-one-piece-products.json), against the real sealed catalogue of the
// sets it names (the 2026-10-18 snapshot), with the decoys of each set: the
// display, the case, the sleeved pack. The import then refuses three of the
// matches as implausible at that day's prices (ST-23, ST-28 and the OP-09 pack,
// all sold out, under half of TCGplayer's market); that is the price check's
// call, not the matcher's.
const BEACHES_SEALED: SealedRef[] = (
  [
    [694893, "Set Sail Deck Set", "Starter Deck", "SD01", "Set Sail Deck Set"],
    [694894, "Set Sail Deck Set Display", "Display", "SD01", "Set Sail Deck Set"],
    [288221, "Starter Deck 1: Straw Hat Crew", "Starter Deck", "ST-01", "Starter Deck 1: Straw Hat Crew"],
    [409506, "Super Pre-Release Starter Deck 1: Straw Hat Crew", "Starter Deck", "ST-01 PRE", "Starter Deck 1: Straw Hat Crew (Super Pre-Release Edition)"],
    [455868, "Starter Deck 6: Absolute Justice", "Starter Deck", "ST-06", "Starter Deck 6: Absolute Justice"],
    [455869, "Starter Deck 6: Absolute Justice Display", "Display", "ST-06", "Starter Deck 6: Absolute Justice"],
    [502975, "Starter Deck 8: Monkey.D.Luffy", "Starter Deck", "ST-08", "Starter Deck 8: Monkey.D.Luffy"],
    [502976, "Starter Deck 8: Monkey.D.Luffy Display", "Display", "ST-08", "Starter Deck 8: Monkey.D.Luffy"],
    [502982, "Ultra Deck: The Three Captains", "Starter Deck", "ST-10", "Ultra Deck: The Three Captains"],
    [606575, "Starter Deck EX: Gear 5", "Starter Deck", "ST-21", "Starter Deck 21: EX Gear 5"],
    [628448, "Starter Deck 22: Ace & Newgate", "Starter Deck", "ST-22", "Starter Deck 22: Ace & Newgate"],
    [628449, "Starter Deck 22: Ace & Newgate Display", "Display", "ST-22", "Starter Deck 22: Ace & Newgate"],
    [627669, "Starter Deck 23: RED Shanks", "Starter Deck", "ST-23", "Starter Deck 23: RED Shanks"],
    [627671, "Starter Deck 24: GREEN Jewelry Bonney Display", "Display", "ST-24", "Starter Deck 24: GREEN Jewelry Bonney"],
    [627672, "Starter Deck 24: GREEN Jewelry Bonney", "Starter Deck", "ST-24", "Starter Deck 24: GREEN Jewelry Bonney"],
    [627674, "Starter Deck 25: BLUE Buggy", "Starter Deck", "ST-25", "Starter Deck 25: BLUE Buggy"],
    [627678, "Starter Deck 27: BLACK Marshall.D.Teach", "Starter Deck", "ST-27", "Starter Deck 27: BLACK Marshall.D.Teach"],
    [627681, "Starter Deck 28: GREEN/YELLOW Yamato", "Starter Deck", "ST-28", "Starter Deck 28: GREEN/YELLOW Yamato"],
    [532104, "500 Years in the Future - Booster Pack", "Booster Pack", "OP07", "500 Years in the Future"],
    [532105, "500 Years in the Future - Sleeved Booster Pack", "Sleeved Booster Pack", "OP07", "500 Years in the Future"],
    [532106, "500 Years in the Future - Booster Box", "Booster Box", "OP07", "500 Years in the Future"],
    [542502, "Two Legends - Booster Pack", "Booster Pack", "OP08", "Two Legends"],
    [542504, "Two Legends - Booster Box", "Booster Box", "OP08", "Two Legends"],
    [563833, "Emperors in the New World - Booster Pack", "Booster Pack", "OP09", "Emperors in the New World"],
    [563834, "Emperors in the New World - Booster Box", "Booster Box", "OP09", "Emperors in the New World"],
    [586670, "Royal Blood Booster Pack", "Booster Pack", "OP10", "Royal Blood"],
    [586671, "Royal Blood Booster Box", "Booster Box", "OP10", "Royal Blood"],
    [586673, "Royal Blood Booster Box Case", "Booster Case", "OP10", "Royal Blood"],
    [628345, "Legacy of the Master Booster Pack", "Booster Pack", "OP12", "Legacy of the Master"],
    [628346, "Legacy of the Master Booster Box", "Booster Box", "OP12", "Legacy of the Master"],
    [628351, "Carrying On His Will Booster Pack", "Booster Pack", "OP13", "Carrying On His Will"],
    [628352, "Carrying On His Will Booster Box", "Booster Box", "OP13", "Carrying On His Will"],
    [628353, "Carrying On His Will Booster Box Case", "Booster Case", "OP13", "Carrying On His Will"],
    [682056, "Adventure on Kami's Island Booster Pack", "Booster Pack", "OP15-EB04", "Adventure on Kami's Island"],
    [704752, "The World's Strongest Warriors Booster Box", "Booster Box", "OP17", "The World's Strongest Warriors"],
    [704754, "The World's Strongest Warriors Booster Box Case", "Booster Case", "OP17", "The World's Strongest Warriors"],
    [704756, "The World's Strongest Warriors Booster Pack", "Booster Pack", "OP17", "The World's Strongest Warriors"],
    [545399, "Premium Booster - Booster Box", "Booster Box", "PRB-01", "Premium Booster -The Best-"],
    [628452, "Premium Booster Vol. 2 - Booster Box", "Booster Box", "PRB-02", "Premium Booster -The Best- Vol. 2"],
    [666727, "Extra Booster: One Piece Heroines Edition Pack", "Booster Pack", "EB03", "Extra Booster: One Piece Heroines Edition"],
  ] as const
).map(([id, name, kind, setCode, setName]) => ({ id, name, kind, setCode, setName }));

test("a deck's number alone names the set TCGplayer calls \"Starter Deck NN: …\" (BeachesTCG: \"starter deck 24\")", () => {
  const r = (t: string) => {
    const x = matchSealedTitle(t, BEACHES_SEALED);
    return "id" in x ? x.id : x.miss;
  };
  // beachestcg.com.au/products/starter-deck-24 (A$29.99, 2026-10-19): no code, no set name.
  assert.equal(r("starter deck 24"), 627672);
  // The edges of the rule, around that real title:
  assert.equal(r("One Piece Starter Deck 24 Display"), 627671);
  // TCGplayer's ST-21 is "Starter Deck 21: EX Gear 5", the deck "Starter Deck EX: Gear 5".
  assert.equal(r("One Piece Starter Deck 21"), 606575);
  // ST-10 is an Ultra Deck: no set is called "Starter Deck 10".
  assert.equal(r("starter deck 10"), "no-product");
  // ST-01 and its Super Pre-Release edition both carry the number: only a title that says which.
  assert.equal(r("starter deck 1"), "ambiguous");
  assert.equal(r("Starter Deck 1 Super Pre-Release"), 409506);
  // A count, not a deck number.
  assert.equal(r("One Piece Starter Deck 2-Pack"), "no-product");
  assert.equal(r("Starter Deck 24 x2"), "not-sealed");
  // A code or a set name in the title still decides, as before.
  assert.equal(r("ST22 - starter deck"), 628448);
  assert.equal(r("Starter Deck 24 [ST-25]"), 627674);
});

test("an event entry is never a product, on any path (BeachesTCG lists one in its One Piece collection)", () => {
  const ix: StoreMatchIndexes = {
    cards: buildCardIndex([{ id: 643731, name: "Shanks", number: "OP12-007", variant: null, setCode: "OP12", setName: "Legacy of the Master" }]),
    names: buildNameIndex([]),
    dons: [],
    sealed: BEACHES_SEALED,
  };
  // beachestcg.com.au/products/one-piece-pirates-party-… : product type "Event Entry", tags OPTCG + SEALED, A$10, in stock.
  const party = "One Piece - Pirates Party 2026 Vol.3 2-on-2 Battle format - Sat. September 12, 2026 01:00 PM";
  assert.deepEqual(matchStoreProduct(party, [null], ix, { tags: ["OPTCG", "SEALED"], productType: "Event Entry" }), { miss: "event" });
  assert.deepEqual(matchStoreProduct(party, [null], ix), { miss: "event" }, "the time of day alone says so");
  // Its events collection (2026-10-19), type "Event Entry": a time, or the type, is enough.
  assert.equal(isEventListing("One Piece Store Tournaments Sundays @ 1:00pm"), true);
  assert.equal(isEventListing("Beaches TCG League Challenge - 10am Start - Rego Open 9am - 1 November"), true);
  assert.equal(isEventListing("Riftbound 1v1 Nexus Nights", "Event Entry"), true);
  // gamesavenue.fr (2026-12-04), its handle "tournoi-one-piece-card-game-st37-38-event-samedi-19-decembre-a-16h", was
  // priced on the ST-37 starter deck at EUR 20: a French day or time says event too.
  assert.equal(isEventListing("Tournoi One Piece Card Game ST37/38 Event - Samedi 19 décembre à 16h"), true);
  assert.equal(isEventListing("Tournoi One Piece - samedi 19 décembre"), true);
  assert.equal(isEventListing("Tournoi OP-14 14h30"), true);
  assert.deepEqual(
    matchStoreProduct("Tournoi One Piece Card Game ST37/38", [], ix, { handle: "tournoi-one-piece-card-game-st37-38-event-samedi-19-decembre-a-16h" }),
    { miss: "event" },
    "the day in the handle alone says so",
  );
  assert.deepEqual(matchStoreProduct("Tournoi One Piece OP-14", [], ix, { handle: "tournoi-one-piece-op14-a-16h" }), { miss: "event" }, "a time in the handle");
  assert.equal(isEventListing("Tournoi One Piece ST-37 (à 16h)"), true);
  assert.equal(isEventListing("Tournoi OP14 -à 16h30"), true);
  // Not an event: an English "pm" in a handle, and words that only contain the letters.
  assert.equal(isFrenchEventWords("one piece op 09 4 pm promo"), false);
  assert.equal(isFrenchEventWords("one piece display op 14 fr"), false);
  assert.equal(isEventListing("Gamma 16h Booster"), false);
  // A booster box named in an entry's title stays an entry.
  assert.deepEqual(matchStoreProduct("OP-13 Booster Box Battle - Sat 1:00 PM", [], ix), { miss: "event" });
  assert.deepEqual(matchStoreProduct("OP-13 Booster Box Draft", [], ix, { productType: "Tournament Entry" }), { miss: "event" });
  // Not an event: product types and titles stores really use, and release-event PRINTINGS.
  assert.equal(isEventListing("Royal Blood OP-10 - Booster Box", "One Piece"), false);
  assert.equal(isEventListing("Op13 booster box English", ""), false);
  assert.equal(isEventListing("One Piece Card Game - Display 24 boosters OP-14 - FR"), false);
  assert.equal(isEventListing("Starter Deck ST-21 Gear 5 - Deck de démarrage"), false);
  assert.equal(isEventListing("Monet - Legacy of the Master Release Event Cards Foil", "Event Pack"), false);
  assert.ok("id" in matchStoreProduct("Shanks (OP12-007) [Legacy of the Master]", [], ix));
});

test("a sealed-only store prices nothing as a single, and every title of BeachesTCG's One Piece collection goes where it should", () => {
  const fixture = JSON.parse(fs.readFileSync(path.resolve(__dirname, "fixtures/stores/beaches-one-piece-products.json"), "utf8")) as {
    products: { title: string; product_type: string; tags: string[]; variants: { sku: string | null }[] }[];
  };
  const ix: StoreMatchIndexes = {
    cards: buildCardIndex([{ id: 643731, name: "Shanks", number: "OP12-007", variant: null, setCode: "OP12", setName: "Legacy of the Master" }]),
    names: buildNameIndex([{ id: 643731, tcgName: "Shanks", setNames: ["Legacy of the Master"] }]),
    dons: [],
    sealed: BEACHES_SEALED,
  };
  const m = (p: (typeof fixture.products)[number]) => {
    const x = matchStoreProduct(p.title, p.variants.map((v) => v.sku), ix, { tags: p.tags, productType: p.product_type, sealedOnly: true });
    return "id" in x ? `${x.path}:${x.id}` : x.miss;
  };
  const got = Object.fromEntries(fixture.products.map((p) => [p.title, m(p)]));
  assert.deepEqual(got, {
    "ONE PIECE CARD GAME SET SAIL DECK SD-01 STARTER DECK": "sealed:694893",
    "One Piece - Pirates Party 2026 Vol.3 2-on-2 Battle format - Sat. September 12, 2026 01:00 PM": "event",
    "ST22 - starter deck": "sealed:628448",
    "Op13 booster box English": "sealed:628352",
    "One piece op17 booster box -the worlds strongest": "sealed:704752",
    // Japanese product is never the English one (the catalogue is TCGplayer's English list).
    "OP0Y7 JAPANESE BOOSTER PACK": "foreign",
    "OP12 JAPANESE BOOSTER PACK": "foreign",
    "OP15 JAPANESE Booster Pack": "foreign",
    "OP14 JPN Booster Pack": "foreign",
    "EB04 JPN booster pack": "foreign",
    "starter deck 24": "sealed:627672",
    "ST06 - starter deck": "sealed:455868",
    "ST08 - starter deck": "sealed:502975",
    "ST23 - starter deck": "sealed:627669",
    "ST25 - starter deck": "sealed:627674",
    "ST27 - starter deck": "sealed:627678",
    "ST28 - starter deck": "sealed:627681",
    "500 Years in the Future OP-07 - Booster Pack": "sealed:532104",
    "Two Legends OP-08 - Booster Pack": "sealed:542502",
    "Emperors in the New World OP-09 - Booster Pack": "sealed:563833",
    "Royal Blood OP-10 - Booster Box": "sealed:586671",
    "Royal Blood OP-10 - Booster Pack": "sealed:586670",
    "Legacy Of The Master OP-12 - Booster Pack": "sealed:628345",
    "Carrying On His Will OP-13 - Booster Pack": "sealed:628351",
    "The Best PRB-01 JPN - Booster Box": "foreign",
    "The Best PRB-02 JPN - Booster Box": "foreign",
    "EB-03 JPN - Booster Pack": "foreign",
  });
  // A single at a sealed-only store is a miss, never a card; the same title elsewhere is the card.
  assert.deepEqual(matchStoreProduct("Shanks (OP12-007) [Legacy of the Master]", [], ix, { sealedOnly: true }), { miss: "sealed-only-single" });
  assert.deepEqual(matchStoreProduct("Shanks [Legacy of the Master]", ["OP12-007-EN-NF-1"], ix, { sealedOnly: true }), { miss: "not-sealed" });
  assert.equal(m({ title: "Shanks (OP12-007) [Legacy of the Master]", product_type: "", tags: [], variants: [] }), "sealed-only-single");
  assert.ok("id" in matchStoreProduct("Shanks (OP12-007) [Legacy of the Master]", [], ix));
});

test("the import and the probe hand the store's flags, the handle, the page's text and the options to the matcher", () => {
  for (const f of ["../src/lib/import.ts", "../scripts/probe-stores.ts"]) {
    const src = fs.readFileSync(path.resolve(__dirname, f), "utf8");
    assert.match(src, /tags: p\.tags, productType: p\.product_type, sealedOnly: store\.sealedOnly, handle: p\.handle, body: p\.body_html, options: .+, defaultPrint: store\.defaultPrint \}/, f);
  }
});

test("an unpriced Display, box or case cannot cost less than what it holds (Ninpo Store ST37 'Starter Deck Display', 2026-11-28)", () => {
  const ST37 = "ST-37|Starter Deck 37: The Desert Princess and the Pirates";
  const floors = sealedPriceFloors([
    { id: 735362, kind: "Starter Deck", marketUsd: 3999, setKey: ST37 },
    { id: 735363, kind: "Display", marketUsd: null, setKey: ST37 },
    { id: 1, kind: "Booster Pack", marketUsd: 1000, setKey: "EB06|East Blue" },
    { id: 2, kind: "Booster Box", marketUsd: null, setKey: "EB06|East Blue" },
    { id: 3, kind: "Booster Case", marketUsd: null, setKey: "EB06|East Blue" },
    { id: 4, kind: "Booster Box", marketUsd: 88700, setKey: "PRB01|Premium Booster" },
    { id: 5, kind: "Booster Case", marketUsd: null, setKey: "PRB01|Premium Booster" },
    { id: 6, kind: "Display", marketUsd: 30000, setKey: "ST-15|Starter Deck 15" },
    { id: 7, kind: "Display", marketUsd: null, setKey: null },
  ]);
  assert.equal(floors.get(735363), 2999); // three quarters of one deck
  assert.equal(floors.get(2), 3000); // three packs
  assert.equal(floors.get(3), 2250); // its box has no market: the box's own floor
  assert.equal(floors.get(5), 66525);
  assert.equal(floors.has(6), false); // priced: the market band decides
  assert.equal(floors.has(7), false);
  // ninpostore.com/products/starter-deck-display-st37-ingles-one-piece: EUR 19.95 (about US$21.68), one deck.
  assert.equal(plausibleSealedPrice(2168, null, floors.get(735363) ?? null), false);
  // A real six-deck display stays, even under a pre-release deck market of US$39.99.
  assert.equal(plausibleSealedPrice(9000, null, floors.get(735363) ?? null), true);
  // knightandday.com PRB-01 case of 10 boxes, US$1,377: kept; universetcg.com "box case 12 boxes" at EUR 44.90: refused.
  assert.equal(plausibleSealedPrice(137700, null, floors.get(5) ?? null), true);
  assert.equal(plausibleSealedPrice(4880, null, floors.get(5) ?? null), false);
  // No floor, no market: unchanged; a market of 0 is no market.
  assert.equal(plausibleSealedPrice(100, null), true);
  assert.equal(plausibleSealedPrice(9000, 0), true);
  // The promo set: several Displays, so its Display Case gets no floor.
  const promo = sealedPriceFloors([
    { id: 10, kind: "Display", marketUsd: 45655, setKey: "P|Promo" },
    { id: 11, kind: "Display", marketUsd: 74998, setKey: "P|Promo" },
    { id: 12, kind: "Display Case", marketUsd: null, setKey: "P|Promo" },
  ]);
  assert.equal(promo.size, 0);
});

test("wrong cheapest OP-18 / OP-16 boxes (Reddit batch, 2026-12-17): Japanese, other set, loyalty box, peers", async () => {
    const op: SealedRef[] = [
    { id: 200, name: "The Dominance of God Booster Box", kind: "Booster Box", setCode: "OP18", setName: "The Dominance of God" },
    { id: 201, name: "The World's Strongest Warriors Booster Box", kind: "Booster Box", setCode: "OP17", setName: "The World's Strongest Warriors" },
    { id: 202, name: "The Time of Battle Booster Box", kind: "Booster Box", setCode: "OP16", setName: "The Time of Battle" },
  ];
  const s = (t: string) => {
    const r = matchSealedTitle(t, op);
    return "id" in r ? r.id : r.miss;
  };
  // Smoke and Mirrors: OP-17's name, OP-18's code, Bandai's "J" for Japanese.
  assert.equal(s("One Piece TCG: The World's Strongest Warriors [OP-18 J] Booster Box"), "foreign");
  assert.equal(s("One Piece TCG: The World's Strongest Warriors OP-18 Booster Box"), "set-conflict");
  assert.equal(s("One Piece OP18J Booster Box"), "foreign");
  assert.equal(s("One Piece The Dominance of God Display japanisch"), "foreign");
  assert.equal(s("OP-16 Booster Box One Piece The Time of Battle Japones"), "foreign");
  assert.equal(s("OP16 The Time of Battle Booster Box Japans"), "foreign");
  assert.equal(s("Display La Domination de Dieu OP18 JP"), "foreign");
  assert.equal(s("OP16 Loyalty Box"), "not-sealed");
  // Still matched: the English box, and a box "Case Fresh".
  assert.equal(s("One Piece Card Game OP-18 The Dominance of God Booster Box"), 200);
  assert.equal(s("One Piece OP-18 Booster Box"), 200);
  assert.equal(s("One Piece Card Game: The Time of Battle (OP-16) Booster Box"), 202);
  // The handle keeps the language a title dropped.
  assert.equal(isForeignHandle("one-piece-tcg-the-worlds-strongest-warriors-op-18-j-booster-box"), true);
  assert.equal(isForeignHandle("one-piece-the-dominance-of-god-display-japanisch"), true);
  assert.equal(isForeignHandle("deck-one-piece-st34-fr"), true);
  assert.equal(isForeignHandle("one-piece-card-game-op-18-the-dominance-of-god-booster-box-24-packs"), false);
  assert.equal(isForeignHandle("st-32-starter-deck-roronoa-zoro-deck-de-demarrage-vert-eng"), false);
  assert.equal(isForeignHandle("free-shipping-op-18-booster-box"), false);
  assert.deepEqual(
    matchStoreProduct("One Piece TCG OP-18 Booster Box", [], { cards: real, names: buildNameIndex([]), dons: DONS, sealed: op }, { handle: "one-piece-op-18-booster-box-japanisch" }),
    { miss: "foreign" },
  );
  // A title that says English outranks a handle copied from the shop's German listing.
  assert.deepEqual(
    matchStoreProduct("One Piece OP-18 Booster Box (Englisch)", [], { cards: real, names: buildNameIndex([]), dons: DONS, sealed: op }, { handle: "one-piece-op-18-booster-box-japanisch" }),
    { id: 200, path: "sealed" },
  );

  // Peers: a box under 65% of the other sellers' median is dropped; a fair price and eBay are not touched.
  const o = (id: string, source: string, priceCents: number, market = "US") => ({ id, productId: 200, market, source, priceCents, inStock: true });
  const rows = [
    o("smoke", "store:smoke", 9499), o("ce", "store:ce", 11499), o("wulf", "store:wulf", 16499),
    o("a", "store:a", 17499), o("b", "store:b", 18499), o("c", "store:c", 19999), o("tcg", "tcgplayer", 17994), o("eb", "ebay", 9000),
    o("eu1", "store:eu1", 9999, "EU"), o("eu2", "store:eu2", 16990, "EU"), o("eu3", "store:eu3", 17000, "EU"),
  ];
  assert.deepEqual([...underpricedSealed(rows, () => "Booster Box")].sort(), ["ce", "smoke"]);
  // With TCGplayer's market: the two wrong boxes still go (under 75% of US$179.94); a box near the market stays.
  const mkt = { marketUsdCents: () => 17994, usd: (x: { priceCents: number }) => x.priceCents };
  assert.deepEqual([...underpricedSealed(rows, () => "Booster Box", mkt)].sort(), ["ce", "smoke"]);
  const old = [o("old", "store:old", 4995), o("q", "store:q", 9999), o("r", "store:r", 9999), o("t", "store:t", 9999)];
  assert.equal(underpricedSealed(old, () => "Booster Box", { marketUsdCents: () => 4104, usd: (x) => x.priceCents }).size, 0);
  // Fewer than three others to judge by: nothing dropped.
  assert.equal(underpricedSealed(rows.filter((r) => r.market === "EU"), () => "Booster Box").size, 0);
  // A pack is judged at half the median: 60% stays.
  assert.equal(underpricedSealed([o("p", "store:p", 600), o("q", "store:q", 1000), o("r", "store:r", 1000), o("t", "store:t", 1000)], () => "Booster Pack").size, 0);
});
