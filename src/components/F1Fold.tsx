"use client";
// f1, the store fold A/B (lib/fold-test.ts, 18 Dec 2026 to 1 Jan 2027): a list's first `keep` rows (the paid rows and the cheapest
// store) always show; in the "fold" arm the rest waits behind "Compare N more stores", hidden by CSS (globals.css .f1-rest) so both
// arms are one tree and the control draws exactly as before.
import { Children, cloneElement, isValidElement, useEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
import { f1Once } from "@/lib/fold-test";

function moreLabel(others: number, rest: number): string {
  return others > 0 ? `Compare ${others} more ${others === 1 ? "store" : "stores"}` : `Show ${rest} more ${rest === 1 ? "row" : "rows"}`;
}

export function F1FoldRows({ rows, keep, others }: { rows: ReactNode[]; keep: number; others: number }) {
  const [open, setOpen] = useState(false);
  const list = rows.filter((n) => n != null && n !== false);
  const foldable = list.length > keep;
  useEffect(() => {
    if (foldable) f1Once("seen");
  }, [foldable]);
  const fold = (n: ReactNode): ReactNode =>
    Children.map(n, (el) =>
      isValidElement(el) ? cloneElement(el as ReactElement<{ className?: string; "data-open"?: true }>, { className: `${(el.props as { className?: string }).className ?? ""} f1-rest`, "data-open": open || undefined }) : el,
    );
  return (
    <>
      {list.slice(0, keep)}
      {foldable && !open ? (
        <li key="f1-more" className="f1-more list-none py-1.5">
          <button
            type="button"
            aria-expanded={false}
            className="btn-ghost min-h-11 w-full justify-center text-sm font-semibold"
            onClick={() => {
              setOpen(true);
              f1Once("open");
            }}
          >
            {moreLabel(others, list.length - keep)} ▾
          </button>
        </li>
      ) : null}
      {list.slice(keep).map((n) => fold(n))}
    </>
  );
}

/**
 * The card page's board (PriceBoardView, which only draws): its folded rows carry `f1-rest` in the server HTML; this button, drawn
 * right after the cheapest store, opens them by marking the board `data-f1-open` (globals.css).
 */
export function F1BoardMore({ others }: { others: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => {
    f1Once("seen");
  }, []);
  if (open) return null;
  return (
    <li ref={ref} className="f1-more list-none px-4 py-2 sm:px-5">
      <button
        type="button"
        aria-expanded={false}
        className="btn-ghost min-h-11 w-full justify-center text-sm font-semibold"
        onClick={() => {
          ref.current?.closest("[data-f1-box]")?.setAttribute("data-f1-open", "");
          setOpen(true);
          f1Once("open");
        }}
      >
        {moreLabel(others, others)} ▾
      </button>
    </li>
  );
}
