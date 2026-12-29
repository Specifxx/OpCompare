import Link from "next/link";

const LINKS = [
  { href: "/stores", label: "View our store list" },
  { href: "/methodology", label: "See our methodology" },
  { href: "/deck", label: "Deck pricer" },
  { href: "/leaders", label: "Leaders" },
  { href: "/keywords", label: "Keywords" },
  { href: "/about", label: "About OP Compare" },
  { href: "/editorial-policy", label: "Editorial policy" },
];

/** What was left of "How OP Compare works" once the scroll story showed it (owner, 2026-12-29): the count and its links, in one line. */
export function SiteLine({ totalCards }: { totalCards: number }) {
  return (
    <p className="text-sm leading-7 text-slate-400">
      {totalCards.toLocaleString("en-US")} One Piece cards compared, store prices imported twice a day.{" "}
      {LINKS.map((l, i) => (
        <span key={l.href}>
          {i > 0 && " · "}
          <Link href={l.href} prefetch={false} className="font-semibold text-slate-300 underline-offset-2 hover:text-white hover:underline">
            {l.label}
          </Link>
        </span>
      ))}
    </p>
  );
}
