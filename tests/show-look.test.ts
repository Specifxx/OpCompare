import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { HERO_CARDS, HERO_DRIFT, heroBoxes, heroDrift } from "../src/lib/hero-cards";

const css = readFileSync("src/app/globals.css", "utf8");
const block = css.slice(css.indexOf("/* show:start"), css.indexOf("/* show:end */"));

test("the hero fills the screen and deals an odd hand of boxes", () => {
  assert.match(block, /#op-hero \{[^}]*min-height: calc\(100svh - /);
  const box = (id: number, photo = true) => ({ id, imageUrl: photo ? `https://x/${id}.jpg` : null });
  assert.equal(heroBoxes(Array.from({ length: 9 }, (_, i) => box(i))).length, HERO_CARDS);
  // No photo, the same box twice: left out; an even hand loses one.
  assert.deepEqual(heroBoxes([box(1), box(2, false), box(1), box(3), box(4), box(5)]).map((b) => b.id), [1, 3, 4]);
});

test("the cards behind the boxes are pictures only, and always out of focus (TCGplayer stamps One Piece cards SAMPLE)", () => {
  const items = Array.from({ length: 12 }, (_, i) => ({ card: { id: i, hasImage: i !== 1 } }));
  assert.deepEqual(heroDrift(items), [0, 2, 3, 4, 5, 6, 7]);
  assert.equal(heroDrift(items).length, HERO_DRIFT);
  assert.match(block, /\.show-drift img \{[^}]*filter: blur\(var\(--b\)\)/);
  for (const m of block.matchAll(/--b: (\d+)px/g)) assert.ok(Number(m[1]) >= 3);
});

test("the motion never hides the page: the boxes fall in blurred but visible, fade only as they leave, and all of it waits for a visitor who allows motion", () => {
  const frames = block.slice(block.indexOf("@keyframes"));
  const named = (n: string) => new RegExp(`@keyframes ${n} \\{[^@]*`).exec(frames)?.[0] ?? "";
  // Only two may touch opacity: the way out of the first screen, and the lights behind it.
  for (const m of frames.matchAll(/@keyframes (show-[a-z]+)/g)) if (!["show-part", "show-breathe"].includes(m[1])) assert.doesNotMatch(named(m[1]), /opacity/, m[1]);
  assert.match(named("show-fall"), /blur\(16px\)/);
  assert.match(named("show-part"), /to \{[^}]*blur\(10px\); opacity: 0/);
  const before = block.slice(0, block.indexOf("@media (prefers-reduced-motion: no-preference)"));
  assert.doesNotMatch(before, /animation:/);
  // The words, the search and the buttons never move or blur.
  assert.doesNotMatch(block, /(op-hero-content|hero-ways|show-dock)[^{]*\{[^}]*(animation|[;{ ]filter: blur)/);
});
