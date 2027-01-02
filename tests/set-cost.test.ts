import { test } from "node:test";
import assert from "node:assert/strict";
import { setCosts } from "../src/lib/set-cost";
import type { CardLite, SetLite } from "../src/lib/data";

const set = { id: 1, code: "OP15-EB04", slug: "op15", name: "x", kind: "booster", releasedOn: "2026-01-01", cardCount: 0, sealedCount: 0 } as SetLite;
const card = (number: string, marketUsd: number | null, over: Partial<CardLite> = {}) => ({ setId: 1, number, marketUsd, printing: "standard", cardType: "Character", name: number, ...over }) as CardLite;

test("a set's cost counts each of its own numbers once, at its cheapest printing", () => {
  const cards = [
    ...Array.from({ length: 50 }, (_, i) => card(`OP15-${String(i + 1).padStart(3, "0")}`, 10)),
    card("OP15-001", 5000, { printing: "manga" }),
    card("EB04-001", 100, { cardType: "Leader" }),
    card("P-105", 5134, { printing: "sp" }), // a promo number in the packs: in every printing, never in one of each
    card("OP01-025", 900, { printing: "sp" }),
    card("OP15-099", null),
    card("OP15-002", 700, { printing: "promo" }),
  ];
  const [s] = setCosts({ cards, sets: [set] }, Date.parse("2027-01-02"));
  assert.equal(s.numbers, 51);
  assert.equal(s.one, 50 * 10 + 100);
  assert.equal(s.playset, 50 * 40 + 100, "four of each card, one of each Leader");
  assert.equal(s.master, 500 + 5000 + 100 + 5134 + 900);
  assert.equal(s.top.number, "EB04-001");
});

test("a set that is not out, or has too few priced cards, has no total", () => {
  const cards = Array.from({ length: 60 }, (_, i) => card(`OP15-${i}`, 10));
  assert.equal(setCosts({ cards, sets: [set] }, Date.parse("2025-12-01")).length, 0);
  assert.equal(setCosts({ cards: cards.slice(0, 20), sets: [set] }, Date.parse("2027-01-02")).length, 0);
});
