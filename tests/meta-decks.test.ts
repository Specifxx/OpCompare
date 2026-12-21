import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  META_TEST_BOOT,
  MIN_PLAYERS,
  PER_EVENT,
  decklistLines,
  metaArchetype,
  metaDescription,
  metaTitle,
  pickStandings,
  pickTournaments,
} from "../src/lib/meta-decks";
import { checkPublishText } from "../src/lib/published-decks";
import { tcgplayerCartUrl } from "../src/lib/tcgplayer-cart";
import { affiliateUrl } from "../src/lib/affiliate";

// Tournament decks (owner, 2026-12-21; lib/meta-decks.ts, DECISIONS.md).
const read = (p: string) => readFileSync(join(__dirname, "..", p), "utf8");
const now = new Date("2026-12-21T05:23:00Z");

test("only big, recent Standard events are read, biggest first", () => {
  const got = pickTournaments(
    [
      { id: "a", name: "[OP18] ChinoizeCup #148 MONDAY", date: "2026-12-14T19:00:00Z", players: 102, format: null },
      { id: "b", name: "Locals", date: "2026-12-17T19:00:00Z", players: 8, format: null },
      { id: "c", name: "[EB05] Extra cup", date: "2026-12-16T19:00:00Z", players: 60, format: "EXTRA" },
      { id: "d", name: "Old cup", date: "2026-12-01T19:00:00Z", players: 200, format: null },
      { id: "e", name: "[OP18] ChinoizeCup #149 TUESDAY", date: "2026-12-15T19:00:00Z", players: MIN_PLAYERS, format: "STANDARD" },
      { id: "f", name: "Future", date: "2026-12-30T19:00:00Z", players: 90, format: null },
    ],
    now,
  );
  assert.deepEqual(got.map((t) => t.id), ["a", "e"]);
});

test("an event gives its top finishers with a list, never a dropped player", () => {
  const got = pickStandings([
    { placing: 3, decklist: {} },
    { placing: 1, decklist: {} },
    { placing: 2, decklist: null },
    { placing: 4, decklist: {}, drop: 5 },
    { placing: 5, decklist: {} },
    { placing: 6, decklist: {} },
    { placing: 7, decklist: {} },
  ]);
  assert.equal(got.length, PER_EVENT);
  assert.deepEqual(got.map((s) => s.placing), [1, 3, 5, 6]);
});

test("a decklist is read from {count, id} or {count, set, number} at any depth, or plain text; anything else gives nothing", () => {
  assert.deepEqual(
    decklistLines({ leader: { id: "OP09-042", count: 1 }, character: [{ id: "op09-051", count: 4 }, { set: "OP09", number: 47, count: 4 }], event: [{ id: "ST01-014", count: 2 }, { id: "ST01-014", count: 1 }] }),
    ["1xOP09-042", "4xOP09-051", "4xOP09-047", "3xST01-014"],
  );
  assert.deepEqual(decklistLines([{ card: { id: "P-001" }, amount: 2 }]), []);
  assert.deepEqual(decklistLines([{ id: "P-001", amount: 2 }]), ["2xP-001"]);
  assert.deepEqual(decklistLines("1 Buggy OP09-042\nLeader\n4x Mr. 3 OP09-051"), ["1 Buggy OP09-042", "4x Mr. 3 OP09-051"]);
  assert.deepEqual(decklistLines({ name: "Buggy", count: 4 }), []);
  assert.deepEqual(decklistLines(null), []);
});

test("the title names the colours, the Leader, the finish and the event, and passes the library's own text checks", () => {
  const archetype = metaArchetype(["Red", "Green"], "Monkey.D.Luffy", "OP18-001", "Luffy");
  assert.equal(archetype, "Red/Green Monkey.D.Luffy OP18-001");
  assert.equal(metaArchetype([], null, null, "Buggy"), "Buggy");
  const title = metaTitle(archetype, 1, 102, "[OP18] ChinoizeCup #148 MONDAY https://spam.example");
  assert.equal(title, "Red/Green Monkey.D.Luffy OP18-001 · 1st of 102 · [OP18] ChinoizeCup #148 Monday");
  assert.ok(metaTitle(archetype, 22, 300, "A".repeat(60) + " very long event name").length <= 80);
  const t = { id: "a", name: "Big cup on shop.com", date: "2026-12-14T19:00:00Z", players: 102 };
  const desc = metaDescription({ placing: 2, record: { wins: 6, losses: 1 } }, t);
  assert.match(desc, /Finished 2nd of 102 players at Big cup on \(Dec 14, 2026\), record 6-1-0\./);
  assert.match(desc, /Limitless TCG/);
  assert.equal(checkPublishText(title, desc).ok, true);
});

test("the whole-deck cart goes through Impact with the deck's cards inside it, and stays a sane length for 51 cards", () => {
  const lines = Array.from({ length: 13 }, (_, i) => ({ qty: 4, name: `Charlotte Katakuri Card Name ${i}` })).concat([{ qty: 1, name: "Monkey.D.Luffy" }]);
  const href = affiliateUrl(tcgplayerCartUrl(lines), "tcgplayer_cart", "/decks/meta");
  const u = new URL(href);
  assert.match(u.hostname, /tcgplayer\.com$/);
  assert.match(u.pathname, /^\/c\/7385758\//);
  assert.equal(u.searchParams.get("sharedid")?.startsWith("oc"), true);
  const inner = new URL(u.searchParams.get("u")!);
  assert.equal(inner.hostname, "www.tcgplayer.com");
  assert.equal(inner.pathname, "/massentry");
  assert.match(inner.searchParams.get("c")!, /^4 Charlotte Katakuri Card Name 0\|\|/);
  assert.ok(href.length < 4000, `cart link is ${href.length} characters`);
});

test("op-meta: the strip shows only in the on arm, the holdout is kept, and every goal is counted after the exposure", () => {
  assert.match(META_TEST_BOOT, /Math\.random\(\)<0\.8\?"on":"off"/);
  assert.match(read("src/app/globals.css"), /html\[data-om="on"\] \.meta-strip \{ display: block; \}/);
  assert.match(read("src/app/layout.tsx"), /META_TEST_BOOT/);
  assert.match(read("src/components/ConsentGatedAnalytics.tsx"), /metaClick\(a, props\.paid === true\)/);
  const track = read("src/lib/meta-test-track.ts");
  assert.match(track, /stage !== "seen" && !sessionStorage\.getItem\("oc-meta-seen"\)/);
  for (const page of ["src/app/decks/page.tsx", "src/app/deck/page.tsx"]) assert.match(read(page), /<MetaStrip/);
});

test("tournament decks: weekly workflow and watchdog row, credited, noindex until a real week", () => {
  assert.match(read(".github/workflows/meta-decks.yml"), /scripts\/import-meta-decks\.ts/);
  assert.match(read("src/lib/health.ts"), /file: "meta-decks\.yml"/);
  assert.match(read("src/app/decks/meta/page.tsx"), /rows\.length < META_PAGE_MIN \? \{ robots: \{ index: false/);
  assert.match(read("src/components/decks/PublishedDeckView.tsx"), /Limitless TCG/);
  // Never a scrape: the importer only asks Limitless' documented API.
  const script = read("scripts/import-meta-decks.ts");
  assert.doesNotMatch(script, /riftdecks|piltoverarchive|topdeck\.gg|onepiece\.limitlesstcg\.com/i);
});
