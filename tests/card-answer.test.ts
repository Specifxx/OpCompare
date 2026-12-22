// Card pages answer in one sentence under the h1 (2026-12-16, DECISIONS.md "Card pages answer in one sentence"):
// store rows only (never eBay, Amazon or a stale row), item price, the day it was read; no open store row, no sentence.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cardAnswer } from "../src/lib/card-answer";
import type { OfferRow } from "../src/lib/data";

const o = (source: string, priceCents: number, extra: Partial<OfferRow> = {}): OfferRow => ({
  source, market: "US", priceCents, currency: "USD", url: "https://example.com", inStock: true, condition: "NM",
  shippingCents: null, updatedAt: "2026-12-16T03:00:00.000Z", ...extra,
});

test("names the cheapest store, never eBay, Amazon or a stale row", () => {
  const s = cardAnswer([o("ebay", 1700), o("amazon", 1750), o("tcgplayer", 1500, { stale: true }), o("tcgplayer", 1900), o("store:x", 2100), o("store:y", 1800, { inStock: false })], "US", "Mamaragan OP15-078")!;
  assert.match(s, /^As of 16 Dec 2026: US\$19\.00 at TCGplayer is the cheapest in-stock price in US stores for Mamaragan OP15-078\. 2 stores OP Compare tracks have it in stock\.$/);
  assert.doesNotMatch(s, /eBay|Amazon/);
});

test("the price comes before the name, so a long name never pushes it out of the first 200 characters", () => {
  const name = "Guess We'll Have Another Scrap. You Can Only Risk Death While You're Still Alive!!";
  const s = cardAnswer([o("tcgplayer", 850)], "US", name)!;
  assert.match(s, /^As of 16 Dec 2026: US\$8\.50 at TCGplayer is .* Still Alive!! 1 store OP Compare tracks has it in stock\.$/);
  assert.match(cardAnswer([o("tcgplayer", 850, { updatedAt: "" })], "US", "X")!, /^US\$8\.50 at TCGplayer/); // no day read, none said
});

test("other markets' and other currencies' rows never count; eBay only = no sentence", () => {
  assert.equal(cardAnswer([o("ebay", 1700), o("tcgplayer", 1000, { market: "AU", currency: "AUD" })], "US", "X"), null);
  assert.equal(cardAnswer([], "US", "X"), null);
});

test("the card page renders it in the cached HTML under the h1", () => {
  const src = readFileSync("src/app/card/[slug]/page.tsx", "utf8");
  assert.match(src, /cardAnswer\(card\.offers, BASELINE,/);
  assert.ok(src.indexOf("data-answer") > src.indexOf("<h1"));
});
