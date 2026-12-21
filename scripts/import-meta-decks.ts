// THE WEEKLY TOURNAMENT-DECK IMPORT (lib/meta-decks.ts has the rules and why this source). Run by
// .github/workflows/meta-decks.yml, Mondays 05:23 UTC, and by hand:
//
//   npx tsx scripts/import-meta-decks.ts            # import
//   npx tsx scripts/import-meta-decks.ts --dry-run  # read and resolve, write nothing
//
// Limitless' public API: one request at a time, a second apart, an honest User-Agent; LIMITLESS_API_KEY (a GitHub secret,
// optional) is sent as X-Access-Key when it exists. A 429 stops the run (never retried around). Each deck goes through
// publishDeck, the same resolution and checks as a player's publish, as source "meta". Exits 1 only when the API cannot be read at
// all (the watchdog's JOBS row then shows it); a week with no deck to take is a green run that says why.
import { appendFileSync } from "node:fs";
import { prisma } from "../src/lib/db";
import { checkPublishText } from "../src/lib/published-decks";
import { getCatalogUncached } from "../src/lib/data";
import { indexCards } from "../src/lib/deck";
import { prepareDeckWith, publishDeck, publishError } from "../src/lib/published-decks-server";
import {
  LIMITLESS_API,
  LIMITLESS_GAME,
  META_SOURCE,
  PER_WEEK,
  decklistLines,
  metaArchetype,
  metaDescription,
  metaTitle,
  pickStandings,
  pickTournaments,
  type LimitlessStanding,
  type LimitlessTournament,
} from "../src/lib/meta-decks";

const DRY = process.argv.includes("--dry-run");
const KEY = process.env.LIMITLESS_API_KEY?.trim() || "";
const log = (...a: unknown[]) => console.log(new Date().toISOString().slice(11, 19), ...a);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class Stop extends Error {}

let last = 0;
async function api<T>(path: string): Promise<T> {
  const wait = last + 1100 - Date.now();
  if (wait > 0) await sleep(wait);
  last = Date.now();
  const res = await fetch(`${LIMITLESS_API}${path}`, {
    headers: { "User-Agent": "OPCompare/1.0 (+https://opcompare.app; weekly tournament decklists)", Accept: "application/json", ...(KEY ? { "X-Access-Key": KEY } : {}) },
    signal: AbortSignal.timeout(20_000),
  });
  if (res.status === 429) throw new Stop("Limitless asked us to slow down (429): stopping for this week.");
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

function summary(lines: string[]) {
  console.log(lines.join("\n"));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");
}

async function main() {
  const now = new Date();
  let rows: LimitlessTournament[];
  try {
    rows = [];
    for (let page = 1; page <= 3; page++) {
      const got = await api<LimitlessTournament[]>(`/tournaments?game=${LIMITLESS_GAME}&limit=50&page=${page}`);
      rows.push(...got);
      const oldest = got.map((t) => Date.parse(t.date)).filter(Number.isFinite).sort((a, b) => a - b)[0];
      if (got.length < 50 || (oldest && oldest < now.getTime() - 9 * 86_400_000)) break;
    }
  } catch (e) {
    summary([`## Tournament decks`, ``, `Could not read Limitless' tournament list: ${(e as Error).message}`]);
    process.exit(1);
  }
  const events = pickTournaments(rows, now);
  log(`${rows.length} tournaments listed, ${events.length} Standard events of 32+ players in the last week`);

  const cat = await getCatalogUncached();
  const idx = indexCards(cat.cards);
  const out: string[] = [];
  let taken = 0;
  let withList = 0;
  let skipped = 0;
  const seen = new Set<string>();
  try {
    for (const t of events) {
      if (taken >= PER_WEEK) break;
      const details = await api<{ decklists?: boolean }>(`/tournaments/${t.id}/details`).catch(() => null);
      if (details && details.decklists === false) continue;
      const standings = await api<LimitlessStanding[]>(`/tournaments/${t.id}/standings`);
      const top = pickStandings(standings);
      withList += top.length;
      for (const s of top) {
        if (taken >= PER_WEEK) break;
        const lines = decklistLines(s.decklist);
        const prepared = lines.length ? prepareDeckWith(lines.join("\n"), cat, idx) : null;
        const leader = prepared?.shape.leaders[0];
        const archetype = metaArchetype(prepared?.colors ?? [], leader?.name, leader?.number, s.deck?.name?.trim() || "Tournament deck");
        const title = metaTitle(archetype, s.placing ?? 0, t.players, t.name);
        if (seen.has(title.toLowerCase())) continue;
        seen.add(title.toLowerCase());
        const text = checkPublishText(title, metaDescription(s, t));
        if (!text.ok) {
          skipped++;
          out.push(`- skipped "${title}": ${text.error}`);
          continue;
        }
        if (!prepared) {
          skipped++;
          out.push(`- skipped "${title}": its list is in a shape we cannot read`);
          continue;
        }
        const dup = await prisma.publishedDeck.findFirst({ where: { source: META_SOURCE, title: text.title }, select: { slug: true } });
        if (dup) continue;
        const list = lines.join("\n");
        if (DRY) {
          const err = publishError(prepared);
          out.push(err ? `- would skip "${title}": ${err}` : `- would import "${title}"`);
          if (!err) taken++;
          continue;
        }
        const res = await publishDeck({ title: text.title, description: text.description, text: list, userId: null, authorName: s.name?.trim().slice(0, 80) || null, source: META_SOURCE }, prisma, prepared);
        if (res.ok) {
          taken++;
          out.push(`- imported "${title}" → /decks/${res.slug}`);
        } else {
          skipped++;
          out.push(`- skipped "${title}": ${res.error}`);
        }
      }
    }
  } catch (e) {
    if (!(e instanceof Stop)) throw e;
    out.push(`- ${e.message}`);
  }

  const why =
    events.length === 0
      ? "No Standard event of 32+ players on Limitless Play in the last week."
      : withList === 0
        ? `The ${events.length} events' standings carried no decklists${KEY ? "" : " (no LIMITLESS_API_KEY is set; Limitless may share lists only with a key)"}.`
        : "";
  summary([`## Tournament decks${DRY ? " (dry run)" : ""}`, ``, `${taken} imported, ${skipped} skipped, from ${events.length} events.${why ? " " + why : ""}`, ``, ...out]);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
