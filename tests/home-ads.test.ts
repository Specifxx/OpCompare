// The home page's two ad places and the products they share with "Suggested for you" (owner, 2026-12-28).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { SealedLite } from "../src/lib/data";
import { BROWSE_MAX, homeAdTiles, homePicks, setKey, type HomePick } from "../src/lib/home-ads";

const read = (p: string) => readFileSync(p, "utf8");
const src = read("src/components/HomeAds.tsx");
const H = 3_600_000;
const NOW = Date.parse("2026-12-28T00:00:00Z");

const pick = (key: string): HomePick => ({ key, name: key.replace("-", " "), imageUrl: "i", url: `https://x.test/${key}`, priceCents: 9999, currency: "USD", isCase: key.endsWith("case"), set: null });
const sealed = (id: number, kind: string): SealedLite =>
  ({ id, slug: `s${id}`, name: `Set ${id} ${kind}`, setId: 18, kind, packCount: 24, imageUrl: "https://x.test/1_in_1000x1000.jpg", releasedOn: "2026-01-01", presale: false, marketUsd: 10000, low: {}, stores: {}, change7d: null, tcgplayerUrl: `https://t.test/${id}` }) as unknown as SealedLite;

test("a case in one shop and a box in the other (owner, 2026-12-31: cases first), never the same product twice in the hero, a short row not drawn", () => {
  const t = homeAdTiles({ tcg: ["a-case", "a-box", "b-box", "c-box", "d-box", "e-box", "f-box", "g-box"].map(pick), ebay: ["a-box", "b-box"].map(pick) });
  assert.equal(t.hero.tcg?.key, "a-case");
  assert.equal(t.hero.ebay?.key, "a-box");
  assert.equal(t.browse.tcg.length, BROWSE_MAX);
  assert.ok(!t.browse.tcg.some((p) => p.key === "a-case"));
  assert.deepEqual(t.browse.ebay, []);
  assert.equal(homeAdTiles({ tcg: [], ebay: [] }).hero.tcg, null);
});

test("eBay shows only a listing we hold for the visitor's market that is still fresh, at the seller's own price", () => {
  const items = [sealed(1, "Booster Box"), sealed(2, "Booster Box"), sealed(3, "Booster Case")];
  const top = (priceCents: number, u: number) => ({ url: "https://www.ebay.com.au/itm/1", priceCents, currency: "AUD", u });
  const tops = { "1": { AU: top(21000, NOW - H) }, "2": { AU: top(20000, NOW - 73 * H) }, "3": { US: { ...top(1, NOW), currency: "USD" } } };
  const got = homePicks(items, tops, "AU", () => "OP18", NOW);
  assert.deepEqual(got.ebay.map((p) => [p.key, p.priceCents, p.currency]), [["s1", 21000, "AUD"]]);
  assert.equal(got.tcg.length, 3);
  assert.ok(got.tcg.every((p) => p.currency === "USD" && p.set === "op18" && p.url.startsWith("https://t.test/")));
  assert.equal(got.tcg.find((p) => p.key === "s3")?.isCase, true);
  assert.deepEqual(homePicks(items, tops, "SG", () => null, NOW).ebay, []);
});

test("a set's code as addresses write it", () => {
  assert.deepEqual(["OP18", "ST-28", "OP14-EB04", null].map(setKey), ["op18", "st28", "op14", null]);
});

test("tagged, sponsored, browser only, behind the traffic gate, TCGplayer in US$, never Amazon", () => {
  assert.match(src, /`tcg_\$\{where\}` : `\$\{where\}_\$\{country\.toLowerCase\(\)\}`/);
  assert.match(src, /rel=\{outboundRel\(\)\}/);
  assert.match(src, /"tcg" \? adPriceUsd/);
  assert.match(src, /ADS_ON \? <HeroAdOn/);
  assert.match(src, /ADS_ON \? <BrowseAdsOn/);
  assert.equal(read("src/components/HomeAdsKit.tsx").split('className="ha-ad">Ad<').length, 3, "both places say Ad");
  assert.doesNotMatch(src.replace(/\/\/.*$/gm, ""), /amazon/i);
});

test("the products come from cached loaders through a CDN-held route: no query and no eBay call", () => {
  const route = read("src/app/api/home-picks/route.ts");
  assert.match(route, /s-maxage=21600/);
  assert.doesNotMatch(route, /prisma|@\/lib\/db|cookies\(|headers\(\)|api\.ebay/);
});

test("both places keep their height before anything loads", () => {
  assert.match(read("src/components/home-ads.css"), /\.ha-browse \{[^}]*height: 15rem/);
  assert.match(src, /if \(!tiles\) return <div className="ha-browse" \/>;/);
});

test("the giveaway is one small sign in the hero, only while a round is open", () => {
  const sign = read("src/components/giveaway/GiveawaySign.tsx");
  assert.match(sign, /!== "open"\) return null/);
  assert.match(read("src/components/home/CinematicHero.tsx"), /<GiveawaySign \/>/);
});
