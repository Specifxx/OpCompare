import test from "node:test";
import assert from "node:assert/strict";
import { againstBlackFriday, BLACK_FRIDAY_LOWS, boxingDaySales } from "../src/lib/blog/posts/boxing-day";
import type { SealedLite } from "../src/lib/data";

// The Boxing Day guide (2026-12-25): a live store price beside the fixed Black Friday one, or no row at all.
const low = (over: Partial<SealedLite["low"]>): SealedLite["low"] => ({ US: null, AU: null, UK: null, SG: null, CA: null, EU: null, ...over });

test("a row needs both prices, and a gap under 40%", () => {
  assert.deepEqual(againstBlackFriday({ id: 712901, low: low({ US: 14999 }) }, "US"), { then: 17799, now: 14999, pct: -16 });
  assert.equal(againstBlackFriday({ id: 712901, low: low({}) }, "US"), null, "sold out today");
  assert.equal(againstBlackFriday({ id: 712901, low: low({ AU: 32000 }) }, "AU"), null, "no Black Friday price in Australia");
  assert.equal(againstBlackFriday({ id: 712901, low: low({ US: 9000 }) }, "US"), null, "half the price: another listing");
  assert.equal(againstBlackFriday({ id: 1, low: low({ US: 9000 }) }, "US"), null);
});

test("every Black Friday price is whole cents, and the guide is served under /guides", () => {
  for (const m of Object.values(BLACK_FRIDAY_LOWS)) for (const v of Object.values(m)) assert.ok(Number.isInteger(v) && v > 0);
  assert.equal(boxingDaySales.category, "guide");
});
