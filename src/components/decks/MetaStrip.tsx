import Link from "next/link";
import { getLibraryDecks } from "@/lib/data";
import { META_SOURCE, META_PAGE_DAYS } from "@/lib/meta-decks";
import { MetaSeen } from "./MetaSeen";

// The "This week's tournament decks" strip on /decks and /deck (lib/meta-decks.ts, guard test op-meta). In the server HTML for
// everyone, drawn only for html[data-om="on"] (globals.css, set before first paint: nothing moves); the holdout never sees it.
// MetaSeen counts the exposure in both arms. Nothing renders while there is no tournament deck from the last fortnight.
export async function MetaStrip({ className = "" }: { className?: string }) {
  const decks = await getLibraryDecks().catch(() => []);
  const meta = decks.filter((d) => d.source === META_SOURCE);
  if (!meta.length) return null;
  const newest = Math.max(...meta.map((d) => Date.parse(d.createdAt)));
  const n = meta.filter((d) => Date.parse(d.createdAt) >= newest - META_PAGE_DAYS * 86_400_000).length;
  const leaders = [...new Set(meta.slice(0, 12).map((d) => d.leaderName))].slice(0, 3);
  return (
    <>
      <MetaSeen />
      <aside className={`meta-strip card-surface p-3 text-sm ${className}`}>
        <Link href="/decks/meta" className="flex flex-wrap items-center justify-between gap-2 hover:underline">
          <span className="text-slate-200">
            <strong className="text-white">This week&apos;s tournament decks:</strong> {n} top finishes{leaders.length ? ` (${leaders.join(", ")}…)` : ""}, priced, each one a single TCGplayer cart
          </span>
          <span className="font-semibold text-brand-400">See what the meta costs →</span>
        </Link>
      </aside>
    </>
  );
}
