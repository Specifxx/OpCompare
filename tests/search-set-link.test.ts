import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { splitNumber } from "../src/lib/search";

// Owner, 2027-01-02: "if you search a set or a card number, the search bar should also still work".
test("a card's number is a card, never its set", () => {
  for (const q of ["OP01-120", "op13-118", "ST01-001"]) assert.ok(splitNumber(q).number, q);
  for (const q of ["OP13", "romance dawn", "luffy"]) assert.ok(!splitNumber(q).number, q);
});

test("the route names the set only when no card number was typed, and the box links it above the list", () => {
  assert.match(readFileSync("src/app/api/search/route.ts", "utf8"), /splitNumber\(q\)\.number \? null : setOfQuery\(q, cat\.sets\)/);
  const box = readFileSync("src/components/CardSearch.tsx", "utf8");
  assert.match(box, /setHit && !onPick/, "never while a visitor is choosing a card");
  assert.match(box, /data-place="search-set"/);
});
