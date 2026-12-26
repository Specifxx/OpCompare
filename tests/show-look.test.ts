import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { HERO_CARDS, heroBoxes } from "../src/lib/hero-cards";

const css = readFileSync("src/app/globals.css", "utf8");
const block = css.slice(css.indexOf("/* show:start"), css.indexOf("/* show:end */"));

test("the hero fills the screen and deals an odd hand of boxes", () => {
  assert.match(block, /#op-hero \{[^}]*min-height: calc\(100svh - /);
  const box = (id: number, photo = true) => ({ id, imageUrl: photo ? `https://x/${id}.jpg` : null });
  assert.equal(heroBoxes(Array.from({ length: 9 }, (_, i) => box(i))).length, HERO_CARDS);
  // No photo, the same box twice: left out; an even hand loses one.
  assert.deepEqual(heroBoxes([box(1), box(2, false), box(1), box(3), box(4), box(5)]).map((b) => b.id), [1, 3, 4]);
});

test("the new look's motion only moves things: no keyframe hides one, and all of it waits for a visitor who allows motion", () => {
  const frames = block.slice(block.indexOf("@keyframes"));
  assert.doesNotMatch(frames, /opacity/);
  const before = block.slice(0, block.indexOf("@media (prefers-reduced-motion: no-preference)"));
  assert.doesNotMatch(before, /animation:/);
});
