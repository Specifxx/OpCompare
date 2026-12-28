import Link from "next/link";
import { NavIcon } from "@/components/NavIcon";
import { closesShort, currentGiveaway, roundState } from "@/lib/giveaway";

// The giveaway's small sign at the hero's top right (owner, 2026-12-28: "dont make our givaway take up the entire top - just have a small
// signage in the top right hand corner"), a small pill above the headline on phones. It replaces the wide band under the hero. Shown only
// while a round is open: this site runs none now (owner, 2026-12-03), so it draws nothing until one is added to lib/giveaway.ts.
export function GiveawaySign({ now = new Date() }: { now?: Date }) {
  const g = currentGiveaway(now);
  if (roundState(g, now) !== "open") return null;
  return (
    <Link href="/giveaway" prefetch={false} className="give-sign" data-giveaway-sign>
      <NavIcon name="gift" className="h-4 w-4 flex-none" />
      <span className="give-words">
        <b>Giveaway</b>
        <span>{g.prizeShort.replace(/^an? /, "")}</span>
      </span>
      <span className="give-date">ends {closesShort(g)}</span>
    </Link>
  );
}
