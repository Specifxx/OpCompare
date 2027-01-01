import test from "node:test";
import assert from "node:assert/strict";

import { pinnedOrder } from "../src/lib/pinned-order";

const e = { source: "ebay", priceCents: 500 };
const t = { source: "tcgplayer", priceCents: 450 };

test("TCGplayer first, then eBay (owner, 2027-01-02)", () => {
  assert.deepEqual(pinnedOrder(e, t), [t, e]);
  assert.deepEqual(pinnedOrder({ ...e, priceCents: 400 }, t), [t, { ...e, priceCents: 400 }], "a cheaper eBay listing too");
  assert.deepEqual(pinnedOrder(null, t), [t]);
  assert.deepEqual(pinnedOrder(e, null), [e]);
  assert.deepEqual(pinnedOrder(null, null), []);
});
