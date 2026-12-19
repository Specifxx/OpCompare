import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { POSTS } from "../src/lib/blog";

test("set-launch hubs: OP19 has its pre-release card list post, linking its pre-order page", () => {
  const post = POSTS.find((p) => p.slug === "op19-card-list");
  assert.ok(post, "published");
  assert.match(post!.faq?.map((f) => f.a).join(" ") ?? "", /\/preorders\/op19/);
});

test("set-launch hubs: every upcoming set's pre-order page shows its revealed cards and links the card list", () => {
  const src = fs.readFileSync("src/components/PreorderPage.tsx", "utf8");
  assert.match(src, /stillUpcoming && !released && set \? setCards\(cat, set\) : \[\]/);
  assert.match(src, /spoilers: \{revealed\.length\}/);
  assert.match(src, /OP19: "\/blog\/op19-card-list"/);
});
