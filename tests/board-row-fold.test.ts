// The price board's fold (owner, 2026-12-09; lib/row-filter.ts, components/RowFoldBoard.tsx): a long board keeps every row in
// the HTML, hides all but the cheapest ten stores with one CSS rule, never hides a pinned marketplace row, and always keeps the
// open store with the lowest item price among the ten (the board ranks by delivered total).
import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { boardModel } from "../src/lib/board-model";
import { PriceBoardView } from "../src/components/PriceBoardView";

(globalThis as unknown as { React: typeof React }).React = React;

const offer = (source: string, priceCents: number, shippingCents: number | null = 0) => ({
  source, market: "US", priceCents, currency: "USD", url: `https://s${source.replace(/\W/g, "")}.test/p`, inStock: true, condition: null, shippingCents,
  updatedAt: "2026-12-08T00:00:00.000Z",
});

function render(n: number, extra: ReturnType<typeof offer>[] = []) {
  const offers = [offer("ebay", 5000), offer("tcgplayer", 5100), ...Array.from({ length: n }, (_, i) => offer(`store:s${i}`, 6000 + i * 100)), ...extra];
  const model = boardModel(offers, "US", { page: "sealed", ebayQuery: "OP-09 booster box" });
  const html = renderToStaticMarkup(
    React.createElement(PriceBoardView, { model, productId: 1, country: "US", page: "sealed", now: Date.parse("2026-12-09T00:00:00Z"), slug: "op09-box", name: "OP-09 Booster Box" }),
  );
  const hidden = [...(html.match(/<style>([^<]*)<\/style>/)?.[1] ?? "").matchAll(/data-r='(\d+)'/g)].map((m) => Number(m[1]));
  return { html, model, hidden };
}

test("a short board does not fold", () => {
  const { html, hidden } = render(12);
  assert.equal(hidden.length, 0);
  assert.doesNotMatch(html, /data-fold=/);
  assert.doesNotMatch(html, /Find a store/);
});

test("a long board keeps every row in the HTML and hides all but ten stores", () => {
  const { html, hidden } = render(40);
  assert.equal((html.match(/data-price-row=""/g) ?? []).length, 42, "every row is still in the HTML");
  assert.equal(hidden.length, 30);
  assert.deepEqual(hidden, Array.from({ length: 30 }, (_, i) => i + 10), "the cheapest ten show");
  assert.match(html, /Show all 40/);
  // The pinned rows carry no index, so no rule can hide them, and they come before the tools.
  assert.ok(html.indexOf("Buy on eBay") < html.indexOf("Find a store"));
  assert.ok(html.indexOf("Buy on TCGplayer") < html.indexOf("Find a store"));
});

test("the lowest item price stays in the ten when postage pushes it down", () => {
  const { html, hidden } = render(20, [offer("store:cheapitem", 5500, 4000)]);
  const m = html.match(/data-r="(\d+)"[^>]*>(?:(?!<li).)*?cheapitem/s);
  assert.ok(m, "the cheap-item store's row is in the HTML");
  assert.ok(!hidden.includes(Number(m[1])), "and it is not hidden");
});
