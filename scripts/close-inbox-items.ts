// Closes the store suggestions that were worked, and only those: each row is named by its shop's address and the day it was
// sent, with the outcome it earned (added or rejected). Never "mark everything done": that would close a row nobody read.
// The list is replaced each pass; git history keeps the earlier ones.
//
//   npm run close:inbox             # report only
//   npm run close:inbox -- --apply
import { prisma } from "../src/lib/db";

const APPLY = process.argv.includes("--apply");

const SUGGESTIONS: { day: string; url: string; to: "added" | "rejected"; why: string }[] = [
  { day: "2026-12-25", url: "https://primepulltcg.com", to: "rejected", why: "not listed on any Compare Empire site, decision of 22 Dec 2026" },
  { day: "2026-12-24", url: "https://mysterycollective.com", to: "rejected", why: "on the store recheck list, looked at again 19 Feb 2027" },
  { day: "2026-12-04", url: "https://test-suggest-check.example.com", to: "rejected", why: "our own test entry" },
  { day: "2026-12-04", url: "https://mandragoratcg.be", to: "rejected", why: "listed on MTG Compare, Lorcana Compare and YGO Compare, not here" },
];

async function main() {
  console.log(APPLY ? "Closing store suggestions" : "Dry run: pass --apply to write");
  for (const s of SUGGESTIONS) {
    const start = new Date(`${s.day}T00:00:00Z`);
    const rows = await prisma.storeSuggestion.findMany({
      where: { storeUrl: s.url, status: "pending", createdAt: { gte: start, lt: new Date(start.getTime() + 86_400_000) } },
      select: { id: true },
      take: 2,
    });
    if (rows.length !== 1) {
      console.log(`  skip ${s.url} ${s.day}: ${rows.length ? "more than one" : "no"} pending row`);
      continue;
    }
    if (APPLY) await prisma.storeSuggestion.update({ where: { id: rows[0].id }, data: { status: s.to } });
    console.log(`  ${APPLY ? "set" : "would set"} ${s.url} to ${s.to}: ${s.why}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
