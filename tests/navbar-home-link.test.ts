import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("the logo links home at every width, not only below lg", () => {
  const src = readFileSync("src/components/Navbar.tsx", "utf8");
  const link = /<Link href="\/" className="([^"]*)" aria-label="OP Compare home">/.exec(src);
  assert.ok(link, "the home link must exist");
  assert.doesNotMatch(link[1], /\blg:hidden\b/, "the home link must stay visible on desktop");
});
