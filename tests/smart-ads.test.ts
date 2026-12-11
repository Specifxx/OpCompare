// The smart ad test (lib/smart-ads.ts, owner 2026-12-11): four sticky arms, three calm formats, counted once a visit.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {
  ARMS,
  BAR_DELAY_MS,
  SMART_ADS_BOOT,
  SMART_ADS_END,
  SMART_ADS_START,
  barDue,
  barItem,
  buildIndex,
  cardItem,
  fitTiles,
  parseAdSets,
  pickTiles,
  setBox,
  withAdSet,
  type SmartAdIndex,
} from "../src/lib/smart-ads";
import type { CardLite, SealedLite, SetLite } from "../src/lib/data";

const ROOT = path.resolve(__dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8");

const sealed = (o: Partial<SealedLite> & { id: number; setId: number; kind: string }): SealedLite =>
  ({ slug: `s${o.id}`, name: `Sealed ${o.id}`, packCount: null, imageUrl: "https://img/x.jpg", releasedOn: null, presale: false, marketUsd: 10_000, low: {}, stores: {}, change7d: null, tcgplayerUrl: `https://www.tcgplayer.com/product/${o.id}`, ...o }) as SealedLite;
const card = (o: Partial<CardLite> & { id: number; setId: number; marketUsd: number | null }): CardLite =>
  ({ slug: `c${o.id}`, name: `Card ${o.id}`, number: `OP01-${o.id}`, rarity: null, variant: null, printing: "Normal", colors: [], cardType: null, cost: null, power: null, counter: null, life: null, hasImage: true, low: {}, stores: {}, change7d: null, change30d: null, high90Usd: null, ...o }) as CardLite;
const set = (id: number, code: string): SetLite => ({ id, slug: code.toLowerCase(), code, name: `Set ${code}`, kind: "booster", releasedOn: null, cardCount: 0, sealedCount: 0 });
const thumb = (id: number) => `https://cdn/${id}_200w.jpg`;

test("the window is the four weeks from OP's 14 Dec release, and the four arms are equal", () => {
  assert.equal(new Date(SMART_ADS_START).toISOString(), "2026-12-14T00:00:00.000Z");
  assert.equal(new Date(SMART_ADS_END).toISOString(), "2027-01-11T00:00:00.000Z");
  assert.deepEqual([...ARMS], ["hold", "fit", "picks", "bar"]);
});

function runBoot(now: number, stored: string | null, rnd = 0.3, keep = true) {
  const attrs: Record<string, string> = {};
  const store = new Map<string, string>(stored == null ? [] : [["oc-ads", stored]]);
  const ctx = {
    Date: { now: () => now },
    Math: { random: () => rnd, floor: Math.floor },
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => keep && store.set(k, v) },
    document: { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } },
  };
  vm.runInNewContext(SMART_ADS_BOOT, ctx);
  return { attr: attrs["data-oa"], stored: store.get("oc-ads") };
}

test("the boot script tosses the coin once, keeps it, marks <html data-oa>, and does nothing outside the window", () => {
  const live = SMART_ADS_START + 1000;
  assert.deepEqual(runBoot(live, null, 0.3), { attr: "fit", stored: "fit" });
  assert.deepEqual(runBoot(live, null, 0.99), { attr: "bar", stored: "bar" });
  assert.deepEqual(runBoot(live, "picks", 0.0), { attr: "picks", stored: "picks" });
  assert.deepEqual(runBoot(live, "junk", 0.0), { attr: "hold", stored: "hold" });
  assert.deepEqual(runBoot(SMART_ADS_START - 1, null), { attr: undefined, stored: undefined });
  assert.deepEqual(runBoot(SMART_ADS_END, "fit"), { attr: undefined, stored: "fit" });
  // Storage that will not keep the value: no arm, so the visitor is never counted in one arm and shown another.
  assert.equal(runBoot(live, null, 0.3, false).attr, undefined);
});

const SETS = [set(1, "OP13"), set(2, "OP12"), set(3, "ST01")];
const SEALED = [
  sealed({ id: 10, setId: 1, kind: "Booster Box", marketUsd: 30_000 }),
  sealed({ id: 11, setId: 1, kind: "Booster Case", marketUsd: 300_000 }),
  sealed({ id: 12, setId: 1, kind: "Booster Pack", marketUsd: 1_200 }),
  sealed({ id: 20, setId: 2, kind: "Booster Box", marketUsd: 12_000, presale: true }),
  sealed({ id: 21, setId: 2, kind: "Starter Deck", marketUsd: 1_500 }),
  sealed({ id: 30, setId: 3, kind: "Booster Box", marketUsd: 9_000, imageUrl: null }),
];
const CARDS = [
  card({ id: 100, setId: 1, marketUsd: 100_000 }),
  card({ id: 101, setId: 1, marketUsd: 50_000 }),
  card({ id: 102, setId: 1, marketUsd: 20_000 }),
  card({ id: 103, setId: 1, marketUsd: 10_000 }),
  card({ id: 104, setId: 1, marketUsd: 400 }),
  card({ id: 105, setId: 1, marketUsd: 90_000, hasImage: false }),
  card({ id: 200, setId: 2, marketUsd: 8_000 }),
];
const IDX: SmartAdIndex = buildIndex(SETS, CARDS, SEALED, [SEALED[0], SEALED[4]], thumb);

test("a set's box is a booster box, never a case, never a presale or a product with no photo; else the next kind", () => {
  assert.equal(setBox(SEALED, 1)?.k, "s10");
  assert.equal(setBox(SEALED, 2)?.k, "s21");
  assert.equal(setBox(SEALED, 3), null);
});

test("the index holds each set's three dearest pictured cards of US$5 or more, and the popular sealed", () => {
  assert.deepEqual(IDX.sets["1"].chase.map((c) => c.k), ["c100", "c101", "c102"]);
  assert.deepEqual(IDX.sets["2"].chase.map((c) => c.k), ["c200"]);
  assert.equal(IDX.sets["3"], undefined);
  assert.deepEqual(IDX.popular.map((p) => p.k), ["s10", "s21"]);
  const c = IDX.sets["1"].chase[0];
  assert.match(c.tcg, /^https:\/\/www\.tcgplayer\.com\/product\/\d+$/);
  assert.match(c.q, /^One Piece /);
});

test('"fit" on a card page offers the set\'s box and its other dear cards, never the card itself', () => {
  const t = fitTiles({ kind: "card", setId: 1, key: "c100" }, IDX)!;
  assert.deepEqual(t.map((x) => x.item.k), ["s10", "c101", "c102"]);
  assert.equal(t[0].why, "Pull it yourself");
});

test('"fit" on a sealed page offers the cards worth pulling, then the box unless it is the page', () => {
  assert.deepEqual(fitTiles({ kind: "sealed", setId: 1, key: "s12" }, IDX)!.map((x) => x.item.k), ["c100", "c101", "c102", "s10"]);
  assert.deepEqual(fitTiles({ kind: "sealed", setId: 1, key: "s10" }, IDX)!.map((x) => x.item.k), ["c100", "c101", "c102"]);
  // Too little to show: no block at all (a lone tile is not a row).
  assert.equal(fitTiles({ kind: "sealed", setId: 2, key: "s21" }, IDX), null);
  assert.equal(fitTiles({ kind: "home" }, IDX), null);
});

test('"picks" leads with the sets this browser looked at, then popular sealed, never this page\'s product', () => {
  const p = pickTiles({ kind: "card", setId: 1, key: "c100" }, IDX, [2, 1])!;
  assert.equal(p.tailored, true);
  // OP12's box and top card, then OP13's box (its top card is this page, so it is skipped); popular adds nothing new.
  assert.deepEqual(p.tiles.map((x) => x.item.k), ["s21", "c200", "s10"]);
  const cold = pickTiles({ kind: "home" }, IDX, [])!;
  assert.equal(cold.tailored, false);
  assert.deepEqual(cold.tiles.map((x) => x.item.k), ["s10", "s21"]);
});

test("the remembered sets: newest first, once each, capped, and junk reads as none", () => {
  assert.deepEqual(withAdSet([1, 2, 3], 2), [2, 1, 3]);
  assert.equal(withAdSet([1, 2, 3, 4, 5, 6], 7).length, 6);
  assert.deepEqual(parseAdSets('[3,"x",-1,4.5,2]'), [3, 2]);
  assert.deepEqual(parseAdSets("{"), []);
});

test('the "bar" shows this product, else the first pick', () => {
  const self = { k: "s99", name: "X", img: "i", usd: 1, tcg: "https://www.tcgplayer.com/product/99", q: "q" };
  assert.equal(barItem({ kind: "sealed", setId: 1, self }, IDX, [])?.k, "s99");
  assert.equal(barItem({ kind: "home" }, IDX, [2])?.k, "s21");
});

test("the bar opens only after the prices were read and left behind, 10 s in, with no buy click, nothing busy and the slot free", () => {
  const ok = { boardSeen: true, boardAbove: true, homeHalf: false, ms: BAR_DELAY_MS, bought: false, busy: false, slotFree: true };
  assert.equal(barDue(ok), true);
  assert.equal(barDue({ ...ok, ms: BAR_DELAY_MS - 1 }), false);
  assert.equal(barDue({ ...ok, bought: true }), false);
  assert.equal(barDue({ ...ok, busy: true }), false);
  assert.equal(barDue({ ...ok, slotFree: false }), false);
  assert.equal(barDue({ ...ok, boardSeen: false }), false, "a page opened half-way down (an anchor) never saw the prices");
  assert.equal(barDue({ ...ok, boardAbove: false }), false);
  assert.equal(barDue({ ...ok, boardSeen: false, boardAbove: false, homeHalf: true }), true);
});

test("every link is a tagged TCGplayer or eBay link, rel sponsored, labelled Ad; never Amazon; the slot is empty in the server HTML", () => {
  const src = read("src/components/SmartAds.tsx");
  assert.doesNotMatch(src, /amazon/i);
  assert.match(src, /affiliateUrl\(/);
  assert.match(src, /ebaySearchUrl\(/);
  const anchors = src.match(/<a\s[^>]*>/g) ?? [];
  assert.ok(anchors.length >= 4);
  for (const a of anchors) {
    assert.match(a, /rel=\{outboundRel\(\)\}/);
    assert.match(a, /data-retailer="(tcgplayer|ebay)_smart"/);
    assert.match(a, /data-surface=/);
  }
  assert.equal((src.match(/>Ad</g) ?? []).length, 2, "both formats carry the small Ad label");
  assert.match(src, /claimPromptSlot\("smart-bar"\)/);
  assert.match(src, /visitorBusy\(\)/);
  assert.match(src, /aria-label="Close this ad"/);
});

test("the pages mount the slot and the layout runs the boot script and the visit beacon; clicks are counted", () => {
  assert.match(read("src/app/card/[slug]/page.tsx"), /<SmartAds\s/);
  assert.match(read("src/app/sealed/[slug]/page.tsx"), /<SmartAds\s/);
  assert.match(read("src/app/page.tsx"), /<SmartAds ctx=\{\{ kind: "home" \}\} \/>/);
  const layout = read("src/app/layout.tsx");
  assert.match(layout, /__html: SMART_ADS_BOOT/);
  assert.match(layout, /<SmartAdsBeacon \/>/);
  assert.match(read("src/components/ConsentGatedAnalytics.tsx"), /smartAdsClick\(a, props\.paid === true\)/);
  // Sent through trackWhenReady: an on-load event sent before Vercel Analytics exists is dropped.
  assert.match(read("src/lib/smart-ads-track.ts"), /trackWhenReady\(SMART_ADS_EVENT/);
  assert.match(read("src/lib/sealed-buy-test.ts"), /trackWhenReady\("sealed_buy"/);
});

// ── The 11 Dec review (Fable): what a production build and a browser showed. ───────────────────────────────────────────────────
test("review: a closed, mounted dialog does not make the visitor busy (the bar could never open)", () => {
  const busy = fs.readFileSync("src/lib/visitor-busy.ts", "utf8");
  assert.match(busy, /closest\("\[inert\], \[aria-hidden='true'\]"\)/);
  assert.doesNotMatch(busy, /if \(document\.querySelector\('\[aria-modal="true"\], dialog\[open\]'\)\) return true/);
});

test("review: a card tile opens its own TCGplayer product (the printing whose price it shows), never a name search", () => {
  const it = cardItem({ id: 454666, name: "Shanks", number: "OP01-120", variant: "Manga", hasImage: true, marketUsd: 399874, setId: 1 } as never, (id: number) => `t${id}`);
  assert.equal(it?.tcg, "https://www.tcgplayer.com/product/454666");
});

test("review: the reserve is the drawn height, an empty slot takes no room, and the bar clears the nav and the feedback button", () => {
  const css = fs.readFileSync("src/app/globals.css", "utf8");
  assert.match(css, /\.oa-slot \{ display: none; \}/);
  assert.match(css, /min-height: 322px/);
  assert.match(css, /\(min-width: 640px\) \{[^}]*min-height: 330px/);
  assert.match(css, /\(min-width: 1024px\) \{[^}]*min-height: 192px/);
  assert.match(css, /html\[data-oa="fit"\] \.oa-slot\[data-k="home"\] \{ display: none; \}/);
  assert.match(css, /\(max-width: 1023px\) \{ \.oa-bar \{ bottom: calc\(var\(--bn-space\) \+ 8px\); \} \}/);
  const src = fs.readFileSync("src/components/SmartAds.tsx", "utf8");
  assert.match(src, /a === "fit" && ctx\.kind !== "home"/);
});
