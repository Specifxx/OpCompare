import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { CardLite, SetLite } from "../src/lib/data";
import { postPhotoCards } from "../src/lib/blog/photos";

// Owner, 2026-12-18: every guide and blog post has a thumbnail of an actual product or card, now and in future.
const ROOT = path.resolve(__dirname, "..");
const read = (p: string) => fs.readFileSync(path.join(ROOT, p), "utf8");

const sets = new Map<number, SetLite>([
  [1, { id: 1, code: "OP18", slug: "op18", name: "OP18", kind: "booster", releasedOn: "2026-11-01", cardCount: 0, sealedCount: 0 } as SetLite],
  [2, { id: 2, code: "OP01", slug: "op01", name: "OP01", kind: "booster", releasedOn: "2022-12-01", cardCount: 0, sealedCount: 0 } as SetLite],
]);
const card = (id: number, setId: number, hasImage: boolean, marketUsd: number) => ({ id, setId, hasImage, marketUsd, slug: `c${id}` }) as CardLite;
const cards = [card(1, 1, false, 900), card(2, 1, true, 50), card(3, 1, true, 80), card(4, 2, true, 500), card(5, 2, false, 999)];
const cat = { cards, setById: sets };

test("a post's own hero cards with art come first", () => {
  assert.deepEqual(postPhotoCards({ slug: "x", tags: [] }, { heroCards: [cards[0], cards[1]] }, cat).map((c) => c.id), [2]);
});

test("hero cards without art fall back to the set's dearest cards with art, then the catalogue's", () => {
  assert.deepEqual(postPhotoCards({ slug: "karoo-leader-guide-op18", tags: [] }, { heroCards: [cards[0]] }, cat).map((c) => c.id), [3, 2]);
  assert.deepEqual(postPhotoCards({ slug: "where-to-buy", tags: [] }, { heroCards: [] }, cat).map((c) => c.id), [4, 3, 2]);
});

test("the share image, the guide tiles and the article strip all show postPhotoCards, never bare heroCards", () => {
  assert.match(read("src/lib/og/images.tsx"), /postPhotoCards\(post, post\.build\(ctx\), ctx\.cat\)/);
  assert.match(read("src/app/guides/page.tsx"), /hero: postPhotoCards\(/);
  const view = read("src/components/blog/ArticleView.tsx");
  assert.match(view, /photoCards\.map\(/);
  assert.doesNotMatch(view, /body\.heroCards\.length \?/);
  // The /blog and home cards draw the same photos as small card scans, never the 500 KB share image (2026-12-22).
  for (const f of ["src/app/blog/page.tsx", "src/components/home/HomeGuides.tsx"]) {
    assert.match(read(f), /<PostCover cards=\{postPhotoCards\(p, p\.build\(ctx\), ctx\.cat\)\}/, f);
    assert.doesNotMatch(read(f), /\/opengraph-image`/, f);
  }
});
