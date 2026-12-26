// Inbox census: the OPEN rows of all four queues, for the terminal or CI.
//
//   npm run audit:inbox
//
// Read-only. This repo is public, so its job logs are too: nothing a visitor typed (a message, a subject, a note, an
// address) is printed, only the row's id, date and what it is about. Read the words on /admin/messages.
// WRONG_PRINTING listing titles are the store's own and printed in full, ready to paste into tests/match.test.ts.
import { prisma } from "../src/lib/db";

const day = (d: Date) => d.toISOString().slice(0, 10);

async function main() {
  const [reports, suggestions, feedback, contact] = await Promise.all([
    prisma.priceReport.findMany({ where: { status: { in: ["NEW", "CONFIRMED"] } }, orderBy: { createdAt: "desc" } }),
    prisma.storeSuggestion.findMany({ where: { status: "pending" }, orderBy: { createdAt: "desc" } }),
    prisma.feedback.findMany({ where: { status: "NEW" }, orderBy: { createdAt: "desc" } }),
    prisma.contactMessage.findMany({ where: { status: "NEW" }, orderBy: { createdAt: "desc" } }),
  ]);

  console.log(`\nWrong-price reports (open): ${reports.length}`);
  for (const r of reports) {
    console.log(`  ${day(r.createdAt)} ${r.status} ${r.issue} #${r.productId} ${r.storeName} ${r.market} shown=${r.shownPriceCents ?? "–"} claimed=${r.claimedCents ?? "–"} id=${r.id}`);
    if (r.issue === "WRONG_PRINTING" && r.listingTitle) console.log(`    title: ${r.listingTitle}`);
  }
  console.log(`\nStore suggestions (pending): ${suggestions.length}`);
  for (const s of suggestions) console.log(`  ${day(s.createdAt)} ${s.storeUrl} "${s.storeName}" ${s.country} id=${s.id}`);
  console.log(`\nFeedback (new): ${feedback.length}`);
  for (const f of feedback) console.log(`  ${day(f.createdAt)} ${f.rating ?? "-"}★ ${f.consentPublic ? "public-ok" : "private"} id=${f.id}`);
  console.log(`\nMessages (new): ${contact.length}`);
  for (const m of contact) console.log(`  ${day(m.createdAt)} ${m.category} id=${m.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
