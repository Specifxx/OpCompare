import { test } from "node:test";
import assert from "node:assert/strict";
import { cardNames, listingBySetName, ownOptions, strayListing } from "../src/lib/stray";
import { anyVariant, bestVariant, buildCardIndex, buildNameIndex, matchStoreProduct, type SealedRef, type StoreMatchIndexes } from "../src/lib/match";

// Every title, option and product below is a real one, read from the shops on 2026-12-22 with the product the matcher
// took it for.
const cards = cardNames([
  "Monkey.D.Luffy", "Charlotte Chiffon", "Overheat", "Portgas.D.Ace", "Yamato", "Sanji", "Kouzuki Oden (012)", "Kaido", "Law & Bepo", "Nami",
  "Dracule Mihawk", "Uta", "Donquixote Rosinante", "Roronoa Zoro", "Kuzan", "Jewelry Bonney", "Shanks", "Sabo",
]);
const what = (title: string, product: string, options: string[] = ["Default Title"]) => strayListing(title, options, product, cards);
const NM = ["Near Mint", "Lightly Played", "Moderately Played", "Heavily Played"];

test("a single card that names its deck or its set is not the deck or the box", () => {
  // By the options: a listing that only comes in card conditions is a card.
  for (const [title, product, options] of [
    ["Monkey.D.Luffy (3rd Anniversary Tournament 3 Brothers Pack) [Carrying On His Will: 3rd Anniversary Tournament Cards]", "Carrying On His Will Booster Pack", NM],
    ["Charlotte Chiffon (Nami Deck) [Learn Together Deck Set]", "Learn Together Deck Set", NM],
    ["Overheat [Starter Deck 17: BLUE Donquixote Doflamingo]", "Starter Deck 17: BLUE Donquixote Doflamingo", ["Normal - Near Mint - EN", "Normal - Lightly Played - EN"]],
    ["Portgas.D.Ace - EX Luffy & Ace [ST30-24]", "Starter Deck EX: Luffy & Ace", ["English / Near Mint / Normal"]],
    ["Monkey.D.Luffy (Starter Deck 11: Uta Deck Battle) [Winner]", "Starter Deck 11: Uta", ["Near Mint Foil", "Lightly Played Foil"]],
  ] as const)
    assert.equal(what(title, product, [...options]), "a single card", title);
  // By the title: a condition, a slab, a card's number, or a card's whole name before the set's.
  for (const [title, product] of [
    ["Yamato - ST-28: Starter Deck 28 GREEN/YELLOW Yamato (ST-28) NM *FOIL*", "Starter Deck 28: GREEN/YELLOW Yamato"],
    ["Sanji - ST-31: Starter Deck 31 RED Monkey.D.Luffy (ST-31) LP *FOIL*", "Starter Deck 31: RED Monkey.D.Luffy"],
    ["Sanji - ST-31: Starter Deck 31", "Starter Deck 31: RED Monkey.D.Luffy"],
    ["One Piece Kouzuki Oden - ST-32: Starter Deck 32 GREEN Roronoa Zoro ST-32", "Starter Deck 32: GREEN Roronoa Zoro"],
    ["One Piece Kaido 003 - Revision Pack Cards OP-RP ST04 003", "Starter Deck 4: Animal Kingdom Pirates"],
    ["Law & Bepo - ST24 - 004 (ST24) - Near Mint (SR)", "Starter Deck 24: GREEN Jewelry Bonney"],
    ["Law & Bepo - Starter Deck 24: GREEN Jewelry Bonney (ST-24)", "Starter Deck 24: GREEN Jewelry Bonney"],
    ["Nami - ST01 -007 - Tournament Pack Vol. 3 Participant Promo", "Starter Deck 1: Straw Hat Crew"],
    ["Dracule Mihawk - Starter Deck 12 Zoro and Sanji (ST12 -003)", "Starter Deck 12: Zoro and Sanji"],
    ["Treasure Pack Promo Monkey D Luffy ST10/006", "Ultra Deck: The Three Captains"],
    ["PSA 10 One Piece TCG: 2025 ONE PIECE LEARN TOGETHER DECK SET #041 NAMI", "Learn Together Deck Set"],
    ["Kaido (001) - Super Pre-Release Starter Deck 4 (BGS 9,5)", "Super Pre-Release Starter Deck 4: Animal Kingdom Pirates"],
    ["One Piece TCG: Uta - Starter Deck 23: RED Shanks (ST-23)", "Starter Deck 23: RED Shanks"],
  ])
    assert.equal(what(title, product), "a single card", title);
  assert.equal(what("Donquixote Rosinante (Box Topper) - Paramount War (OP02)", "Paramount War - Booster Box"), "another product");
});

test("the deck, the box and the pack themselves stay, however the shop writes them", () => {
  for (const [title, product, options] of [
    // Named after its card, and a shop's own code in the place of a card number.
    ["Starter Deck 32: GREEN Roronoa Zoro-ST-32: Starter Deck 32 GREEN Roronoa Zoro--Normal", "Starter Deck 32: GREEN Roronoa Zoro", ["Unopened"]],
    ["Starter Deck 29: Egghead [ST-29 - 29]", "Starter Deck 29: Egghead", ["Unopened / English / New"]],
    ["Starter Deck 33: BLUE Kuzan [ST-33 - 33]", "Starter Deck 33: BLUE Kuzan", ["Unopened / English / New"]],
    ["Starter Deck 24: GREEN Jewelry Bonney [ST-24 - 000]", "Starter Deck 24: GREEN Jewelry Bonney", ["Unopened / English / New"]],
    ["Carrying On His Will Booster Pack [OP13 - 000]", "Carrying On His Will Booster Pack", ["Unopened / English / New"]],
    ["Double Pack Set Volume 5 [OP08 - 000]", "Double Pack Set Volume 5", ["Unopened / English / New"]],
    // One of two options is a sealed pack in "Near Mint".
    ["Carrying On His Will Booster Pack [OP13 - 0]", "Carrying On His Will Booster Pack", ["Near Mint / English / New", "Unopened / English / New"]],
    // A set whose name begins with a number.
    ["One Piece Card Game 500 Years in the Future OP-07 Booster Pack Box ENG 24 bustine", "500 Years in the Future - Booster Box"],
    ["OP-07 500 Years in the Future – One Piece Card Game Booster Box", "500 Years in the Future - Booster Box"],
    // Words of the other rules inside a real product.
    ["One Piece Card Game - OP17 World's Strongest Warriors - 4th Anniversary - Display booster box OP-17 | ENG", "The World's Strongest Warriors Booster Box"],
    ["One Piece TCG: Anime 25th Anniversary Collection Extra Booster Box (EB-02)", "Extra Booster: Anime 25th Collection Box"],
    ["EB03 Heroines Edition – Extra Box da 24 Bustine – One Piece Card Game (ENG) - Promo Inclusa", "Extra Booster: One Piece Heroines Edition Box"],
    ["One Piece TCG - OP14 - The Azure Sea's Seven Loose Booster Pack", "The Azure Sea's Seven Booster Pack"],
    ["One Piece: The Three Brothers Starter Deck (ST-13) - ONLINE ONLY [cheaper in store]", "Ultra Deck: The Three Brothers"],
    ["One Piece Card Game - Starter Deck - ST30 Ace and Luffy (Sealed Deck ONLY)", "Starter Deck EX: Luffy & Ace"],
    ["Bandai One Piece Card Game OP - 17 The World’s Strongest Warriors Box  ENG + TECA TCGLAB", "The World's Strongest Warriors Booster Box"],
    ["One Piece Card Game OP-18 Booster Box Case (12 Boxes)", "The Dominance of God Booster Box Case", ["English"]],
    ["One Piece Starter Deck ST-24 – Jewelry Bonney | Combo-Strategien", "Starter Deck 24: GREEN Jewelry Bonney"],
    ["One Piece Card Game – Set Sail Deck Set [SD-01] | 2 Mazzi Rufy e Ace + Booster OP-17 – ENG", "Set Sail Deck Set"],
    ["Coffret d’initiation 3 decks - Learn Together Deck Set LD-01 – One Piece TCG (EN)", "Learn Together Deck Set"],
    ["One Piece Card Game ST-31 Starter Deck Englisch – 51 Karten + OP-16 Booster Pack", "Starter Deck 31: RED Monkey.D.Luffy"],
    ["One Piece TCG: Awakening of the New Era [OP-05] Booster Box (Free Gift)", "Awakening of the New Era - Booster Box", [""]],
    // One pack is what a pack's page sells.
    ["[Single Pack] One Piece｜OP-14 The Azure Sea's Seven - English", "The Azure Sea's Seven Booster Pack"],
    ["One Piece Card Game: The World's Strongest Warriors Booster Pack [OP-17] – Single Pack", "The World's Strongest Warriors Booster Pack"],
  ] as [string, string, string[]?][])
    assert.equal(what(title, product, options), null, title);
});

test("what a title says the listing is: opened, an event, not posted, damaged, a cover, several, another game", () => {
  for (const [title, product, says] of [
    ["*BREAK* One Piece TCG: The Time of Battle Booster Pack [OP-16]", "The Time of Battle Booster Pack", "opened on a stream"],
    ["LIVE STREAM - Kingdoms of Intrigue - Booster Pack", "Kingdoms of Intrigue - Booster Pack", "opened on a stream"],
    ["LIVE OPENING - One Piece Awakening of the New Era - OP-05 - Booster Pack", "Awakening of the New Era - Booster Pack", "opened on a stream"],
    ["One Piece The Time of Battle: Release Event Pack", "The Time of Battle Booster Pack", "an event or its pack"],
    ["One Piece ST15-ST20 Release Event Winner Pack", "Starter Deck 15: RED Edward.Newgate", "an event or its pack"],
    ["The World's Strongest Warriors - 4th Anniversary Tournament Pack", "The World's Strongest Warriors Booster Pack", "an event or its pack"],
    ["One Piece Card Game - Awakening of the New Era - Sealed Battle Kit Vol.1 Pack", "Awakening of the New Era - Booster Pack", "an event or its pack"],
    ["[OPCE] - ST-37 & ST-38 Release Event", "Starter Deck 37: The Desert Princess and the Pirates", "an event or its pack"],
    ["One Piece  - One Piece Heroines Vol. 2 Booster Pack (EB05) (In-Store Only)", "Extra Booster: One Piece Heroines Edition Vol.2 - Booster Pack", "not posted"],
    ["One Piece TCG: Awakening of the New Era OP-05 Booster Pack - Local Pickup Only", "Awakening of the New Era - Booster Pack", "not posted"],
    ["One Piece Card Game: Starter Deck – Luffy & Ace [ST-30] (Pick-up Only)", "Starter Deck EX: Luffy & Ace", "not posted"],
    ["One Piece Card Game: OP-12 - Legacy of The Master Booster Pack - English (DO NOT BUY IT INDIVIDUALLY, ONLY FOR EVENTS)", "Legacy of the Master Booster Pack", "not posted"],
    ["One Piece Card Game: Wings of the Captain Booster Box [OP06] IN STORE", "Wings of the Captain - Booster Box", "not posted"],
    ["Starter Deck 35: RED/BLACK Sabo (ST-35) (Deck Only)", "Starter Deck 35: RED/BLACK Sabo", "a deck without its box"],
    ["OPTCG: ST17 Donquixote Doflamingo Deck Brick", "Starter Deck 17: BLUE Donquixote Doflamingo", "a deck without its box"],
    ["One Piece ST29: Egg Head Deck BRICKS (Deck Only NO PROMO) (w)", "Starter Deck 29: Egghead", "a deck without its box"],
    ["OP-11 A Fist of Divine Speed Booster Box (ENG) (Copy)/Seconda Scelta (Confezione Leggermente Ammaccata)", "A Fist of Divine Speed Booster Box", "damaged"],
    ["One Piece CG OP-01 Romance Dawn Booster Box - small box dent - white bottom", "Romance Dawn - Booster Box (Wave 2 - White)", "damaged"],
    ["One Piece - OP-03 - Pillars Of Strength - Booster Box (Imperfect Box)", "Pillars of Strength - Booster Box", "damaged"],
    ["One Piece Card Game OP-06 Wings Of The Captain Booster Box (No Shrink)", "Wings of the Captain - Booster Box", "damaged"],
    ["One Piece Romance Dawn (OP-01): Sleeved Booster Pack (schade)", "Romance Dawn - Sleeved Booster Pack", "damaged"],
    ["One Piece Paramount War OP02 Booster Box (Slight Tear)", "Paramount War - Booster Box", "damaged"],
    ["One Piece - Protection en plexiglass pour display anglaise OP03", "Pillars of Strength - Booster Box", "a cover for it"],
    ["Bundle ST31-36 – Starter Decks – One Piece Card Game (ENG)", "Starter Deck 31: RED Monkey.D.Luffy", "several of them"],
    ["Lot des 6 starter decks ST-15 à 20", "Starter Deck 15: RED Edward.Newgate", "several of them"],
    ["One Piece Card Game - Bundle Starter Deck ST-23 24 25 26 27 28 ENG OP", "Starter Deck 23: RED Shanks", "several of them"],
    ["10-Pack Bundle - One Piece Card Game - OP-18 Booster Pack - The Dominance of God", "The Dominance of God Booster Pack", "several of them"],
    ["One Piece Card Game The World's Strongest Warrior (OP-17) Sleeved Booster Pack Lot - 3 Packs - 36 Cards", "The World's Strongest Warriors Sleeved Booster Pack", "several of them"],
    ["One Piece: The World's Strongest Warriors Sleeved Booster Pack Art Bundle [Set of 4]", "The World's Strongest Warriors Sleeved Booster Pack", "several of them"],
    ["One Piece Starter Deck Egghead Island ST29 ENG - Box Sealed da 6 Mazzi", "Starter Deck 29: Egghead", "several of them"],
    ["One Piece TCG - Starter Deck ST23-28", "Starter Deck 23: RED Shanks", "several of them"],
    ["ONE PIECE TCG ST31-36 STARTER DECK (CHOOSE YOUR STYLE!)", "Starter Deck 31: RED Monkey.D.Luffy", "several of them"],
    ["One Piece Card Game Tin Set Pack vol.3 TS-03 OP17 Packs (Random Assorti)", "The World's Strongest Warriors Booster Pack", "another product"],
    ["Heroines Edition Gift box [EB-05]", "Extra Booster: One Piece Heroines Edition Vol.2 - Booster Box", "another product"],
    ["OP-11 One Piece A Fist of Divine Booster Box Single Packs", "A Fist of Divine Speed Booster Box", "one pack of it"],
    ["Gundam Card Game: Destiny Ignition Ultimate Deck [ST09]", "Starter Deck 9: Yamato", "another game"],
    ["Digimon Amethyst Mandala Advanced Starter Deck [ST-22]", "Starter Deck 22: Ace & Newgate", "another game"],
    ["Dragon Ball Super Card Game Fusion World Story Booster 02 [ST02] Booster Pack (Assorted) (Expected Jan 2027)", "Starter Deck 2: Worst Generation", "another game"],
    ["Gundam CG EB-01 G Generation Eternal Eternal Nexus Booster Box", "Memorial Collection - Booster Box", "another game"],
  ])
    assert.equal(what(title, product), says, title);
});

test("the import refuses them, and prices nothing by them", () => {
  const sealed: SealedRef[] = [
    { id: 678001, name: "Starter Deck 32: GREEN Roronoa Zoro", kind: "Starter Deck", setCode: "ST32", setName: "Starter Deck 32: GREEN Roronoa Zoro" },
    { id: 689337, name: "The Time of Battle Booster Pack", kind: "Booster Pack", setCode: "OP16", setName: "The Time of Battle" },
  ];
  const ix: StoreMatchIndexes = {
    cards: buildCardIndex([{ id: 1, name: "Kouzuki Oden", number: "OP01-031", variant: null, setCode: "OP01", setName: "Romance Dawn" }]),
    names: buildNameIndex([]),
    dons: [],
    sealed,
  };
  const oden = "One Piece Kouzuki Oden - ST-32: Starter Deck 32 GREEN Roronoa Zoro ST-32";
  assert.deepEqual(matchStoreProduct(oden, [], ix), { miss: "sealed-stray" });
  assert.deepEqual(matchStoreProduct(oden, [], ix, { sealedOnly: true }), { miss: "sealed-stray" }, "a sealed-only shop too");
  const deck = "One Piece Card Game - Starter Deck - Roronoa Zoro ST-32 EN";
  assert.deepEqual(matchStoreProduct(deck, [], ix, { options: ["Default Title"] }), { id: 678001, path: "sealed" });
  assert.deepEqual(matchStoreProduct(deck, [], ix, { options: NM }), { miss: "sealed-stray" }, "options that are all card conditions");
  assert.deepEqual(matchStoreProduct("One Piece The Time of Battle: Release Event Pack", [], ix), { miss: "sealed-stray" });
});

const v = (title: string, price: number, available = true) => ({ title, price: price.toFixed(2), available });
/** The price the import takes for a listing of `kind`, in cents, and whether it is in stock. */
const priced = (kind: string, options: ReturnType<typeof v>[]) => {
  const own = ownOptions(kind, options);
  const best = bestVariant(own);
  return [best?.priceCents ?? anyVariant(own), best != null];
};

test("a listing that sells the box, its packs and the case is priced by the product's own option", () => {
  // remicardtrader.ca, OP-15: the pack's C$10.95 stood for the C$249.95 box, so the price band dropped the shop.
  const remi = [v("Boîte de 24 paquets", 249.95), v("Paquet de 12 cartes", 10.95), v("Caisse de 12 boîtes", 2999.95, false)];
  assert.deepEqual(priced("Booster Box", remi), [24995, true]);
  assert.deepEqual(priced("Booster Pack", remi), [1095, true]);
  assert.deepEqual(priced("Booster Case", remi), [299995, false]);
  // cartessportivesrivesud.com, OP-18; lakecards.de, OP-18, whose box is sold out while the packs are not.
  assert.deepEqual(priced("Booster Box", [v("Box", 249.95), v("Pack", 11.95), v("Case", 2799.95)]), [24995, true]);
  assert.deepEqual(priced("Booster Box", [v("Display", 199.99, false), v("Booster", 8.99)]), [19999, false]);
  assert.deepEqual(priced("Booster Box", [v("Full Booster Box", 299.99), v("Individual Booster Pack", 12.99)]), [29999, true]);
  // holohorsegames: "Single Booster Box Pack" is a pack out of the box.
  assert.deepEqual(priced("Booster Box", [v("Booster Box", 215), v("Single Booster Box Pack", 9)]), [21500, true]);
  // "Display Box of 6" is a box of decks, and "Single Starter Deck" the deck.
  assert.deepEqual(priced("Starter Deck", [v("Single Starter Deck", 19.99), v("Display Box of 6", 109.99)]), [1999, true]);
});

test("an option that is not the new, posted, single product never sets the price", () => {
  // pvpshoppe.ca: the cheaper option is for people who come to the counter.
  assert.deepEqual(priced("Booster Box", [v("In-Store Pick Up", 244.99), v("Home Delivery", 249.99)]), [24999, true]);
  assert.deepEqual(priced("Booster Box", [v("Cut Seal", 120), v("Sealed", 250)]), [25000, true]);
  assert.deepEqual(priced("Booster Box", [v("Booster Box", 350), v("Case (12 Booster Boxes)", 3900), v("Damaged Booster Box (Sealed)", 320)]), [35000, true]);
  assert.deepEqual(priced("Starter Deck", [v("Inglés", 14.95), v("Inglés - Solo Mazo", 9.95), v("Japonés", 11.95), v("Inglés - Dañado", 10.95)]), [1495, true]);
  assert.deepEqual(priced("Booster Pack", [v("SIMPLE", 5.95), v("PACK X2", 11)]), [595, true]);
  // freakcorp.es, EB-03: the EUR 30 is a deposit.
  assert.deepEqual(priced("Booster Box", [v("AHORA", 200, false), v("A LA SALIDA (150 €)", 30, false)]), [20000, false]);
});

test("a listing whose options name no unit, or only another one, is priced as before", () => {
  assert.deepEqual(priced("Booster Box", [v("Default Title", 219.99)]), [21999, true]);
  assert.deepEqual(priced("Starter Deck", [v("Unit", 19.99), v("Case", 220)]), [1999, true]);
  // mypops.ca calls the box "1 booster" beside its case.
  assert.deepEqual(priced("Booster Box", [v("1 booster", 259.99), v("1 sealed case of 12 booster", 2999.99)]), [25999, true]);
  // The languages and the shop's branches are not units.
  assert.deepEqual(priced("Booster Box", [v("ENGLISH", 199), v("JAPANESE", 79)]), [19900, true]);
  assert.deepEqual(ownOptions("Booster Box", []), []);
});

test("one shop, one product, two listings far apart: the one with the set's own name is the product", () => {
  const l = (title: string, price: number) => ({ title, priceCents: Math.round(price * 100) });
  const box = l("One Piece TCG: The Dominance of God Booster Box (OP-18) - 24 Packs", 214.99);
  const japanese = l("Bandai One Piece Card Game Booster Pack, God Rule OP-18 (Box), 24 Packs", 114.99);
  assert.equal(listingBySetName(box, japanese, "The Dominance of God"), box);
  assert.equal(listingBySetName(japanese, box, "The Dominance of God"), box, "in either order");
  // Nothing to settle: prices close together, both named, neither named, or a product without a set.
  assert.equal(listingBySetName(box, l(japanese.title, 189.99), "The Dominance of God"), null);
  assert.equal(listingBySetName(l("One Piece Card Game: The Dominance of God Booster Box Case", 4274.99), l("One Piece Card Game: Dominance of God Booster Box Case (OP18) (Wave 2)", 2399.88), "The Dominance of God"), null);
  assert.equal(listingBySetName(l("One Piece TCG: EX Gear 5 Starter Deck (ST-21)", 59.99), l("One Piece TCG: STARTER DECK EX GEAR5 (ST-21)", 34.99), "Starter Deck EX: Gear 5"), null);
  assert.equal(listingBySetName(l("OP-18 Booster Box", 200), l("OP-18 Booster Box (24)", 100), "The Dominance of God"), null);
  assert.equal(listingBySetName(box, japanese, null), null);
});
