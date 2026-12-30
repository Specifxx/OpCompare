// The card gallery over a card-list post (lib/reveal-gallery.ts, 2026-12-30): the catalogue's cards and the ones shown but not listed yet,
// each once, each saying where it was shown, and nothing at all for a set with only a few cards.
import { test } from "node:test";
import assert from "node:assert/strict";
import type { CardLite, Catalog, SetLite } from "../src/lib/data";
import { revealGallery } from "../src/lib/reveal-gallery";
import { REVEALS } from "../src/lib/reveals";

const card = (n: string, over: Partial<CardLite> = {}) =>
  ({ id: Number(n), slug: `c-${n}`, name: `Card ${n}`, number: `EB06-${n}`, setId: 1, rarity: "C", variant: null, printing: "standard", colors: ["Red"], cardType: "Character", cost: 2, power: 3000, counter: 1000, life: null, hasImage: false, ...over }) as CardLite;
const catalog = (cards: CardLite[]) => ({ cards, sets: [{ id: 1, code: "EB-06" } as SetLite] }) as unknown as Catalog;

test("a card shown but not listed is drawn from its name, and gives way once TCGplayer lists it", () => {
  const before = revealGallery("EB06", catalog([card("001", { rarity: "L" }), card("003")]), {})!;
  assert.equal(before.cards.length, 2 + REVEALS.EB06.extra.length);
  assert.ok(before.cards.every((c) => c.creditUrl), "every card says where it was shown");
  assert.equal(before.cards[0].number, "EB06-001", "the Leader comes before the commons");
  const after = revealGallery("EB06", catalog([card("001"), card("002", { hasImage: true })]), {})!;
  assert.equal(after.cards.filter((c) => c.number === "EB06-002").length, 1);
  assert.equal(after.pictures, 1);
});

test("a line break inside a sentence is TCGplayer's, one before an effect is the card's", () => {
  const g = revealGallery("EB06", catalog([card("001")]), { "EB06-001": { effect: "[Main] If you\nhave 5\n[Trigger] Draw 1.", types: "East Blue" } })!;
  assert.equal(g.cards.find((c) => c.number === "EB06-001")!.text, "[Main] If you have 5\n[Trigger] Draw 1.");
});

test("a set with fewer than six cards has no gallery, and every source is a public page", () => {
  assert.equal(revealGallery("OP19", { cards: [], sets: [] } as unknown as Catalog, {}), null);
  for (const r of Object.values(REVEALS)) for (const u of [...Object.values(r.posts), ...r.extra.map((x) => x.url)]) assert.match(u, /^https:\/\/(x\.com|www\.youtube\.com)\//);
});
