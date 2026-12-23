// The first sentence of the lists of cards, the graded guide, the sets and the posts (DECISIONS.md "The lists open with a price",
// 2026-12-23): a price, its store and the day inside about 200 characters from the h1, and never a price a reader can't trust.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { setAnswer, setPageAnswer, worthNaming } from "../src/lib/answer-lines";
import { setByCode } from "../src/lib/blog/posts/set-reveal-shared";
import type { Country } from "../src/lib/country";
import type { Catalog, OfferRow } from "../src/lib/data";
import { GRADED_GUIDE_MAX, gradedAnswer, gradedGuideRows, type GradedGuideRow } from "../src/lib/graded-guide";
import { indexSentence } from "../src/lib/market-stats";
import { MIN_FOR_HALF, halfAtMost, pickWantedCard, wantedCardLine } from "../src/lib/wanted-card";

const row = (source: string, priceCents: number, over: Partial<OfferRow> = {}): OfferRow => ({
  source, market: "US", priceCents, currency: "USD", url: "https://x.example", inStock: true, condition: null, shippingCents: null,
  updatedAt: "2026-12-22T01:26:04.000Z", ...over,
});
const card = (name: string, offers: OfferRow[], number: string | null = "OP17-118", variant: string | null = null) => ({ name, number, variant, offers });
const ukRow = (source: string, priceCents: number) => row(source, priceCents, { market: "UK", currency: "GBP" });
/** 25 cards from 1 to 25 cents: half of them cost 13 cents or less. */
const PRICES = Array.from({ length: 25 }, (_, i) => i + 1);

test("a list of cards opens with a card people search for, its price, the store and the day", () => {
  const xebec = card("Rocks.D.Xebec", [row("tcgplayer", 800), row("store:a", 899), row("store:b", 1500)]);
  const w = pickWantedCard([xebec], "US");
  const line = wantedCardLine(w, "US", PRICES);
  assert.equal(
    line,
    "Rocks.D.Xebec OP17-118, one of OP Compare's most searched cards, is US$8.00 at TCGplayer, the lowest of 3 US stores on 22 Dec 2026. " +
      "Half of the 25 cards in stock cost US$0.13 or less.",
  );
  const read = `Compare One Piece Card Prices Across Stores ${line}`;
  assert.ok(read.indexOf("22 Dec 2026.") > 0 && read.indexOf("22 Dec 2026.") < 200, "the price and the day are inside what a free answer reads");
  assert.doesNotMatch(wantedCardLine(w, "US") ?? "", /Half of/, "the price guide's own tiles give the middle price");
  assert.equal(wantedCardLine(null, "US", PRICES), null);
  assert.equal(pickWantedCard([card("Rocks.D.Xebec", [row("store:a", 800), row("store:b", 810)], "OP17-039", "Alternate Art")], "US")?.name, "Rocks.D.Xebec (Alternate Art) OP17-039");
});

test("a card whose lowest price cannot be trusted is passed over", () => {
  const lone = card("Lone Low", [row("store:a", 500), row("store:b", 1000)]);
  const ebayLed = card("Ebay Led", [row("ebay", 700), row("store:a", 1000), row("store:b", 1050)]);
  const good = card("Backed", [row("store:a", 1000), row("store:b", 1200)]);
  assert.equal(pickWantedCard([lone, ebayLed, good], "US")?.name, "Backed OP17-118");
  assert.equal(pickWantedCard([lone, ebayLed], "US"), null, "no line rather than a doubtful one");
  const gone = card("Gone", [row("store:a", 900, { inStock: false }), row("store:b", 910, { stale: true }), row("store:c", 920, { market: "CA", currency: "CAD" })]);
  assert.equal(pickWantedCard([gone], "US"), null, "sold out, stale, another country");
  assert.equal(pickWantedCard([card("One Shop Twice", [row("store:a", 900), row("store:a", 910)])], "US"), null, "a store does not back itself up");
  // eBay and Amazon are never counted as stores, and a price in another currency is never a market's own.
  const uk = pickWantedCard([card("Pounds", [ukRow("store:a", 780), ukRow("store:b", 800), ukRow("ebay", 900), row("tcgplayer", 100, { market: "UK" })])], "UK");
  assert.match(wantedCardLine(uk, "UK") ?? "", / is £7\.80 at a, the lowest of 2 UK stores on 22 Dec 2026\.$/);
});

test("'half of the cards' needs enough prices to mean something", () => {
  assert.equal(halfAtMost(PRICES.slice(0, MIN_FOR_HALF - 1)), null);
  assert.equal(halfAtMost([...PRICES].reverse()), 13);
  assert.equal(halfAtMost(PRICES.slice(0, MIN_FOR_HALF)), 10, "ten of twenty cost it or less");
});

const CHECKED = Date.parse("2026-12-21T12:00:00Z");
const slab = (slug: string, psa10: number | null, marketUsd: number | null, over: Partial<GradedGuideRow> = {}): GradedGuideRow => ({
  slug, name: slug, number: "OP15-078", variant: null, marketUsd, currency: "USD",
  prices: psa10 == null ? { "PSA 9": 5000 } : { "PSA 10": psa10 }, top: { grade: psa10 == null ? "PSA 9" : "PSA 10", cents: psa10 ?? 5000 }, tenAt: psa10 == null ? null : CHECKED, ...over,
});

test("/graded opens with the PSA 10 people look for, not the US$30,000 one", () => {
  const rows = [slab("Luffy", 3_000_000, 90_000), slab("Mamaragan", 3999, 3139), slab("Misread", 500, 900), slab("Hope", 99_900, 900), slab("Nine", null, 900)];
  const line = gradedAnswer(rows, ["Nine", "Misread", "Hope", "Not listed", "Mamaragan", "Luffy"], "US");
  assert.equal(line, "The cheapest PSA 10 of Mamaragan OP15-078, one of OP Compare's most searched cards, is US$39.99 on eBay, checked 21 Dec 2026; its ungraded market price is US$31.39.");
  assert.ok(`One Piece PSA 10 & Graded Card Prices ${line}`.indexOf("21 Dec 2026") < 200);
  assert.equal(gradedAnswer(rows, [], "US"), null, "nobody searched and too few for a half: the page says what it is");
  assert.equal(gradedAnswer([slab("Mamaragan", 3999, 3139, { tenAt: null })], ["Mamaragan"], "US"), null, "no day, no price");
});

test("/graded says what half of the PSA 10s start at only when the list is whole", () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => slab(`c${i}`, (i + 1) * 100, null, { currency: "GBP" }));
  assert.equal(gradedAnswer(many(25), [], "UK"), "As of 21 Dec 2026, half of the 25 cards we found a PSA 10 of in the United Kingdom start at £13.00 or less.");
  assert.equal(gradedAnswer(many(GRADED_GUIDE_MAX), [], "UK"), null, "a list cut at its cap has lost its cheapest cards");
});

test("/graded keeps its cheap cards: 434 had a slab in the US when the list stopped at 250", () => {
  const ids = Array.from({ length: 434 }, (_, i) => i + 1);
  const cards = new Map(ids.map((id) => [id, { id, slug: `c${id}`, name: `C${id}`, number: null, variant: null, marketUsd: 100 }]));
  const one = (id: number) => [{ market: "US", itemId: "1", priceCents: id * 100, shippingCents: null, currency: "USD", url: "", title: "", imageUrl: null, grader: "PSA", grade: "10", u: CHECKED }];
  const rows = gradedGuideRows(Object.fromEntries(ids.map((id) => [String(id), one(id)])) as never, cards, "US", CHECKED);
  assert.equal(rows.length, 434);
  assert.deepEqual([rows.at(-1)?.slug, rows.at(-1)?.tenAt], ["c1", CHECKED]);
});

const OP18 = { name: "The Dominance of God", code: "OP18", releasedOn: "2026-11-20" };

test("/sets and /preorders open with a set, its day and its box", () => {
  const box = [row("store:a", 14999), row("store:b", 15499), row("store:c", 20000), row("ebay", 13000), row("tcgplayer", 15487)];
  assert.equal(
    setAnswer("newest", OP18, box, "US"),
    "The newest One Piece set is The Dominance of God (OP18), out 20 November 2026. Its booster box is US$149.99 at a, the lowest of 3 US stores on 22 Dec 2026.",
  );
  assert.match(setAnswer("next", OP18, box, "US"), /^The next One Piece set is .* Its booster box is US\$149\.99 to pre-order at a, /);
  assert.match(setAnswer("newest", OP18, [...box, row("tcgplayer", 14000)], "US"), / on 22 Dec 2026 \(US\$140\.00 on TCGplayer\)\.$/, "one page never says two prices");
  const day = "The newest One Piece set is The Dominance of God (OP18), out 20 November 2026.";
  assert.equal(setAnswer("newest", OP18, [row("store:a", 9000), row("store:b", 15499)], "US"), day, "a price no second store backs up is left out");
  assert.equal(setAnswer("newest", OP18, [], "SG" as Country), day);
});

const SABO = { name: "Sabo", variant: "Red Super Alternate Art", number: "OP13-120", marketUsd: 480_000 };
const READ = "2026-12-22T15:17:39.937Z";
const TODAY = "2026-12-23";

test("a set's own page opens with its most valuable card and its box", () => {
  const OP13 = { name: "Carrying On His Will", kind: "booster", releasedOn: "2025-11-07" };
  const box = [row("store:a", 38975), row("store:b", 38999), row("ebay", 37500)];
  const card = "As of 22 Dec 2026, its most valuable card is Sabo (Red Super Alternate Art) OP13-120, US$4,800 at TCGplayer's market price.";
  assert.equal(setPageAnswer(OP13, SABO, box, "US", READ, TODAY), `${card} Its booster box is US$389.75 at a, the lowest of 2 US stores.`);
  assert.equal(setPageAnswer(OP13, SABO, [...box, row("tcgplayer", 38000)], "US", READ, TODAY), `${card} Its booster box is US$380.00 on TCGplayer and US$389.75 at a, the lowest of 2 US stores.`);
  assert.equal(setPageAnswer(OP13, SABO, [row("store:a", 20000), row("store:b", 38999), row("tcgplayer", 38000)], "US", READ, TODAY), card, "a price nobody backs up is left out, and so is a dearer one beside it");
  assert.match(setPageAnswer(OP13, SABO, [ukRow("store:a", 29900), ukRow("store:b", 31000)], "UK", READ, TODAY) ?? "", /Its booster box is £299\.00 at a, the lowest of 2 UK stores\.$/);
  // The longest headings of the catalogue are about 90 characters: the day and the price still stand in the first 200.
  const long = `Carrying On His Will Release Event Cards (3rd Anniversary Tournament) card list & prices ${setPageAnswer({ ...OP13, kind: "event" }, { name: "Tony Tony.Chopper", variant: "3rd Anniversary Tournament", number: "OP13-030", marketUsd: 3274 }, [], "US", READ, TODAY)}`;
  assert.match(long.slice(0, 200), /22 Dec 2026.*US\$32\.74/);
});

test("a starter set says its deck first, an unreleased set its pre-order, and a day is the older of the two", () => {
  const deck = { name: "Starter Deck 22: Ace & Newgate", kind: "starter", releasedOn: "2025-09-05" };
  const ace = { name: "Ace & Newgate", variant: "Parallel", number: "ST22-001", marketUsd: 1275 };
  assert.equal(
    setPageAnswer(deck, ace, [row("tcgplayer", 1297), row("store:a", 1799), row("store:b", 1899)], "US", READ, TODAY),
    "As of 22 Dec 2026, its deck is US$12.97 on TCGplayer and US$17.99 at a, the lowest of 2 US stores. Its most valuable card is Ace & Newgate (Parallel) ST22-001, US$12.75 at TCGplayer's market price.",
  );
  assert.match(setPageAnswer({ ...deck, name: "Set Sail Deck Set" }, undefined, [row("tcgplayer", 1200)], "US", READ, TODAY) ?? "", /, its deck set is US\$12\.00 on TCGplayer\.$/);
  const next = { name: "Come In, World", kind: "booster", releasedOn: "2027-03-05" };
  assert.equal(setPageAnswer(next, SABO, [row("store:a", 20895), row("store:b", 21000)], "US", READ, TODAY), "As of 22 Dec 2026, its booster box is US$208.95 to pre-order at a, the lowest of 2 US stores.", "its cards have no sales yet");
  assert.equal(setPageAnswer(next, SABO, [], "US", READ, TODAY), null);
  assert.equal(setPageAnswer(deck, ace, [], "US", null, TODAY), null, "no day, no price");
  assert.match(setPageAnswer(deck, ace, [row("store:a", 1799, { updatedAt: "2026-12-20T01:00:00.000Z" }), row("store:b", 1799)], "US", READ, TODAY) ?? "", /^As of 20 Dec 2026, /);
});

test("the home and sale lines never name a price TCGplayer beats", () => {
  const stores = [row("store:a", 10000), row("store:b", 10500)];
  assert.equal(worthNaming(stores, "US")?.source, "store:a");
  assert.equal(worthNaming([...stores, row("tcgplayer", 10100)], "US")?.source, "store:a");
  assert.equal(worthNaming([...stores, row("tcgplayer", 9999)], "US"), null);
  assert.equal(worthNaming([...stores, row("tcgplayer", 9000, { inStock: false })], "US")?.source, "store:a", "sold out there");
});

test("the market index says where it stands and what its cards cost together", () => {
  assert.equal(
    indexSentence({ day: "23 December 2026", value: 894.8, d7: -0.7, advancing: 794, counted: 2716, basket: { cards: 3340, cents: 25_195_500 } }),
    "As of 23 December 2026 the OP Compare Index sits at 894.8, down 0.7% over 7 days, with 794 of 2,716 cards higher. One copy of each of its 3,340 cards is worth US$251,955.",
  );
});

// Both Premium Booster value posts asked for "PRB-02" and "PRB-01" and stood empty from the day TCGplayer wrote PRB02 and PRB01.
test("a post finds its set however TCGplayer hyphenates the code", () => {
  const cat = { sets: ["OP18 RE", "OP18", "PRB02", "ST-37", "OP15-EB04"].map((code) => ({ code })) } as unknown as Catalog;
  for (const [asked, found] of [["PRB-02", "PRB02"], ["PRB02", "PRB02"], ["ST37", "ST-37"], ["ST-37", "ST-37"], ["OP15-EB04", "OP15-EB04"], ["op18", "OP18"]]) {
    assert.equal(setByCode(cat, asked)?.code, found, asked);
  }
  assert.equal(setByCode(cat, "OP1"), undefined);
});

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

test("each list page draws its answer straight after its heading", () => {
  for (const [file, line] of [
    ["src/app/price-guide/page.tsx", "lead={lead}"],
    ["src/app/sets/page.tsx", "lead={line}"],
    ["src/app/leaders/page.tsx", "lead={line}"],
    ["src/app/browse/page.tsx", "{answer ?"],
    ["src/app/cards/all/page.tsx", "{answer ?"],
    ["src/app/singles/page.tsx", "{answer ?"],
    ["src/app/graded/page.tsx", "{answer ?"],
    ["src/app/market/page.tsx", "{sentence ?"],
    ["src/app/preorders/page.tsx", "{line ?"],
    ["src/app/cards/page.tsx", "The median One Piece card costs"],
    ["src/app/release-dates/page.tsx", "The next set is"],
    ["src/components/CompareLandingPage.tsx", "{answer ?"],
    ["src/components/HolidaySalePage.tsx", "{answer ?"],
  ]) {
    const src = read(file);
    const h1 = src.indexOf("<h1");
    const at = src.indexOf(line, h1);
    assert.ok(h1 > 0 && at > h1 && at - h1 < 1500, `${file}: "${line}" within the first lines after the h1`);
  }
});

test("an answer is shown whole, and the explanation under it is folded, not cut", () => {
  const src = read("src/components/HubIntro.tsx");
  assert.ok(src.indexOf("{lead ? <p") > 0 && src.indexOf("{lead ? <p") < src.indexOf('className="hub-intro-toggle'), "above the two clamped lines");
  assert.match(read("src/app/globals.css"), /\.hub-intro-led:not\(:has\(\.hub-intro-toggle:checked\)\) \.hub-intro-body \{ max-height: 0;/);
});

test("a post says its answer under its title once, and the short version holds the rest", () => {
  const src = read("src/components/blog/ArticleView.tsx");
  const title = src.indexOf("<h1");
  const said = src.indexOf("{body.summary[0]}");
  assert.ok(title > 0 && said > title && said - title < 900);
  assert.match(src, /body\.summary\.length > 1/);
  assert.ok(src.indexOf("body.summary.slice(1).map") > said);
});
