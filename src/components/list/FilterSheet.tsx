"use client";

import { useRef, useState } from "react";

/** The "All filters" button and the sheet it opens: from the right on a desktop, from the bottom on a phone. The panel is drawn on the first open. */
export function FilterSheet({ count, children }: { /** Filters set in the panel that no pill shows. */ count: number; children: (close: () => void) => React.ReactNode }) {
  const sheet = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  return (
    <>
      <button
        type="button"
        className="deck-all"
        aria-haspopup="dialog"
        onClick={() => {
          setOpened(true);
          sheet.current?.showModal();
        }}
      >
        <svg aria-hidden viewBox="0 0 24 24"><path d="M4 7h10m4 0h2M4 17h2m4 0h10M14 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM6 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z" /></svg>
        All filters
        {count > 0 ? <i>{count}</i> : null}
      </button>
      <dialog
        ref={sheet}
        aria-label="All filters"
        className="deck-sheet"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        {opened ? children(() => sheet.current?.close()) : null}
      </dialog>
    </>
  );
}

/** From far down the list, new results start at their first row. */
export function toResults() {
  const results = document.getElementById("results");
  if (results && results.getBoundingClientRect().top < 0) results.scrollIntoView({ block: "start" });
}

/** The price pills, in the market's own currency. */
export const priceSteps = (steps: number[]): { min?: string; max?: string }[] => [
  { max: String(steps[0]) },
  ...steps.slice(1).map((s, i) => ({ min: String(steps[i]), max: String(s) })),
  { min: String(steps[steps.length - 1]) },
];

export function PricePills({ steps, symbol, currency, min, max, onPick }: { steps: number[]; symbol: string; currency: string; min: string; max: string; onPick: (min: string | null, max: string | null) => void }) {
  // The first pill names the currency in full ("Under US$1"); the ones after it need only the sign.
  const short = symbol.slice(-1);
  return (
    <div className="deck-group" role="group" aria-label={`Price in ${currency}`}>
      {priceSteps(steps).map((b) => {
        const on = min === (b.min ?? "") && max === (b.max ?? "");
        return (
          <button key={`${b.min ?? ""}-${b.max ?? ""}`} type="button" aria-pressed={on} onClick={() => (on ? onPick(null, null) : onPick(b.min ?? null, b.max ?? null))} className="deck-price">
            {!b.min ? `Under ${symbol}${b.max}` : !b.max ? `${short}${b.min}+` : `${short}${b.min}–${b.max}`}
          </button>
        );
      })}
    </div>
  );
}
