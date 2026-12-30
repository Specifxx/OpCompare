// "See what's moving before you buy" (owner, 2026-12-28): the home page's one section of moving prices.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { SealedLite } from "../src/lib/data";
import type { ToolId, ToolView } from "../src/lib/gold-tools";
import { MOVING_ROWS, boardAt, movingBoards, movingBoxes, savingsBoard } from "../src/lib/home-moving";
import type { HomeDeal, TopDeals } from "../src/lib/top-deals";

const read = (p: string) => readFileSync(p, "utf8");
const boards = read("src/components/home/MovingBoards.tsx");
const css = read("src/app/globals.css");
const block = css.slice(css.indexOf("/* moving:start"), css.indexOf("/* moving:end */"));

const deal = (n: number): HomeDeal => ({ id: n, slug: `c${n}`, title: `Card ${n}`, variant: null, subtitle: "OP05", hasImage: true, priceCents: 1000, approx: n === 1, badge: "+8.5%" });
const deals = (n: number): TopDeals => ({ country: "US", savings: [deal(9)], savingsTotal: 80, drops: Array.from({ length: n }, (_, i) => deal(i)), rising: Array.from({ length: n }, (_, i) => deal(i)) });
const view = (n: number, cells: string[]): ToolView => ({ cols: [], total: n, rows: Array.from({ length: n }, (_, i) => ({ key: `${i}`, title: `P${i}`, sub: null, href: `/card/p${i}`, img: null, cells: cells.map((v) => ({ v })) })) });
const gold: { id: ToolId; view: ToolView }[] = [
  { id: "price-gaps", view: view(5, ["US$7.99", "US$14.00", "43%"]) },
  { id: "floor-finder", view: view(5, ["US$5.00", "US$5.00", "US$9.00"]) },
  { id: "movers", view: view(1, ["US$12.00", "+1.4%", "17"]) },
  { id: "vanishing-stock", view: view(3, ["8 → 5", "38%", "US$3.00"]) },
];
const box = (id: number, change7d: number | null, over: Partial<SealedLite> = {}): SealedLite =>
  ({ id, slug: `b${id}`, name: `Box ${id}`, kind: "Booster Box", imageUrl: "x_in_1000x1000.jpg", presale: false, marketUsd: 10000, low: { US: 9000 }, stores: { US: 3 }, change7d, ...over }) as unknown as SealedLite;

test("the boards a market can fill, boxes first; a board with under three products is not drawn", () => {
  const all = movingBoards(gold, deals(4), [box(1, 5), box(2, -9), box(3, 2)], "US");
  assert.deepEqual(all.map((b) => b.id), ["boxes", "vanishing-stock", "price-gaps", "floor-finder", "drops", "climbs"]);
  for (const b of all) {
    assert.ok(b.rows.length >= 3 && b.rows.length <= MOVING_ROWS, b.id);
    for (const r of b.rows) assert.match(r.href, /^\/(card|sealed)\//);
  }
  const by = Object.fromEntries(all.map((b) => [b.id, b]));
  assert.equal(by["price-gaps"].rows[0].badge, "43% under typical");
  assert.equal(by["vanishing-stock"].rows[0].badge, "8 → 5 stores");
  assert.deepEqual([by.boxes.free, by["price-gaps"].free, by.drops.free], [Infinity, 2, Infinity]);
  assert.match(by.drops.rows[1].price, /^≈ /, "a converted reference says so");
  assert.deepEqual(movingBoards(undefined, undefined, [], "SG"), []);
});

test("boxes: the biggest real move first; a pre-order, a jump over 50% and a flat price are left out", () => {
  const got = movingBoxes([box(1, 5), box(2, -9), box(3, 80), box(4, 0.4), box(5, 6, { presale: true }), box(6, null), box(7, 20, { kind: "Booster Pack" })], "US");
  assert.deepEqual(got.map((r) => [r.key, r.badge]), [["b2", "−9.0%"], ["b1", "+5.0%"]]);
});

test("the savings list is Silver's: the public page has its count, never a board", () => {
  assert.ok(!movingBoards(gold, deals(4), [], "US").some((b) => b.id === "savings"));
  assert.equal(savingsBoard([deal(1), deal(2)], "US"), null);
  assert.equal(savingsBoard([1, 2, 3].map(deal), "US")?.rows.length, 3);
});

test("the boards change calmly on one still stage: in place, one change at a time, none played on a fast flick (owner, 2026-12-29)", () => {
  const stage = read("src/components/home/use-moving-stage.ts");
  assert.deepEqual([-1, 0, 0.2, 0.5, 0.99, 3].map((p) => boardAt(p, 6)), [0, 0, 1, 3, 5, 5]);
  assert.match(boards, /useMovingStage\(count, /);
  assert.doesNotMatch(boards + stage, /setInterval|scrollIntoView|preventDefault\(\);\s*scroll/);
  assert.match(stage, /const GAP_MS = 900;/, "a board stays long enough to be seen");
  assert.match(stage, /set\(want\)/, "straight to the board the scroll rests on, never through the ones between");
  assert.match(stage, /prefers-reduced-motion: reduce/, "plain tabs, nothing pinned");
  assert.ok(block.length > 500);
  assert.match(block, /\.mv-pin\[data-pin="on"\] > \.mv-stage \{ position: sticky/);
  assert.match(block, /@media \(scripting: none\)/, "every board shows without scripts");
  assert.doesNotMatch(block, /position: fixed|infinite|@keyframes|animation|rotate/);
});

test("the tabs work by tap and by keyboard; cached loaders only", () => {
  for (const re of [/role="tablist"/, /role="tab"/, /role="tabpanel"/, /aria-selected=/, /ArrowRight/, /ArrowLeft/, /tabIndex=\{i === at \? 0 : -1\}/]) assert.match(boards, re);
  assert.doesNotMatch(read("src/components/home/HomeMoving.tsx"), /prisma|unstable_cache|cookies|headers/);
});
