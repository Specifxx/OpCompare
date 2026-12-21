// Every guide and blog post shows a REAL card photo (owner, 2026-12-18: "make sure all the guides we output have an image
// thumbnail of an actual product or card or item ... a requirement for any guide or blog we write in the future").
// A post's pictures are its own hero cards that have art; a post whose hero cards have none (an unrevealed Leader, an empty
// list) shows the dearest cards with art from the set it is about (a set code in its slug or tags), else from the whole
// catalogue. The share image (og/images.tsx blogOg, which is also the /blog card thumbnail), the /guides tiles and the
// article's hero strip all read this, never `heroCards` directly (tests/post-photos.test.ts).
import type { CardLite, Catalog } from "../data";
import type { Post, PostBody } from "./types";

const SET_CODE = /\b((?:op|eb|st|prb)\d{2})\b/gi;

export function postPhotoCards(post: Pick<Post, "slug" | "tags">, body: Pick<PostBody, "heroCards">, cat: Pick<Catalog, "cards" | "setById">, take = 3): CardLite[] {
  const own = body.heroCards.filter((c) => c.hasImage).slice(0, take);
  if (own.length) return own;
  const codes = new Set([post.slug, ...post.tags].join(" ").match(SET_CODE)?.map((c) => c.toUpperCase()) ?? []);
  const arty = cat.cards.filter((c) => c.hasImage).sort((a, b) => (b.marketUsd ?? 0) - (a.marketUsd ?? 0));
  const inSet = arty.filter((c) => codes.has((cat.setById.get(c.setId)?.code ?? "").toUpperCase()));
  return (inSet.length ? inSet : arty).slice(0, take);
}
