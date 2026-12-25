import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { HERO_CARDS, heroCards } from "../src/lib/hero-cards";

const css = readFileSync("src/app/globals.css", "utf8");
const block = css.slice(css.indexOf("/* show:start"), css.indexOf("/* show:end */"));

test("the hero fills the screen and deals an odd hand of cards", () => {
  assert.match(block, /#op-hero \{[^}]*min-height: calc\(100svh - /);
  const card = (name: string, hasImage = true) => ({ name, hasImage });
  assert.equal(heroCards(Array.from({ length: 9 }, (_, i) => card(`c${i}`))).length, HERO_CARDS);
  // No scan, a second printing of the same card: left out; an even hand loses one.
  assert.deepEqual(heroCards([card("a"), card("b", false), card("a"), card("c"), card("d"), card("e")]).map((c) => c.name), ["a", "c", "d"]);
});

test("the new look's motion only moves things: no keyframe hides one, and all of it waits for a visitor who allows motion", () => {
  const frames = block.slice(block.indexOf("@keyframes"));
  assert.doesNotMatch(frames, /opacity/);
  const before = block.slice(0, block.indexOf("@media (prefers-reduced-motion: no-preference)"));
  assert.doesNotMatch(before, /animation:/);
});
