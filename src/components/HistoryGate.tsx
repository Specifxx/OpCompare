"use client";

import { track } from "@vercel/analytics";
import { useCallback, useState } from "react";
import { isFreeRange, rangesFor, type HistoryRange } from "@/lib/history-access";
import { planCents, usd } from "@/lib/plans";
import { SaleTail } from "@/components/plans/sale";
import { TrialStart, useTrialOpen } from "@/components/plans/trial-start";
import { useMe } from "@/lib/use-me";

// The price chart's Premium half (owner, 2026-12-30): 30D, 3M and All carry a padlock for a visitor without a plan. Pressing one says
// what Silver adds, in place, with one button straight to /premium; nothing opens by itself. A member's press fetches the full series
// (`src`), which the page itself never carries (lib/history-access.ts).
const SURFACE = "gate:price-history";

export function useHistoryGate<T>(src: string | null) {
  const { me } = useMe();
  const member = me.tier != null;
  const [got, setGot] = useState<{ src: string; data: T } | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [asked, setAsked] = useState<HistoryRange | null>(null);
  const full = got && got.src === src ? got.data : null;
  const press = useCallback(
    (key: HistoryRange): boolean => {
      setFailed(false);
      setAsked(null);
      if (isFreeRange(key)) return true;
      if (!member || !src) {
        setAsked(key);
        track("premium_locked_click", { feature: "price_history" });
        return false;
      }
      if (!full && !busy) {
        setBusy(true);
        fetch(src)
          .then((r) => (r.ok ? (r.json() as Promise<T>) : Promise.reject(new Error(String(r.status)))))
          .then((data) => setGot({ src, data }))
          .catch(() => setFailed(true))
          .finally(() => setBusy(false));
      }
      return true;
    },
    [member, src, full, busy],
  );
  return { member, full, busy, failed, asked, press, close: () => setAsked(null) };
}

/** The range buttons: 1D and 7D for everyone, a padlock on the longer ones for a visitor without a plan. */
export function HistoryRanges({ recorded, value, member, onPress }: { recorded: number; value: HistoryRange; member: boolean; onPress: (key: HistoryRange) => void }) {
  return (
    <div className="flex gap-1" role="group" aria-label="Chart range">
      {rangesFor(recorded).map((r) => {
        const locked = !member && !isFreeRange(r.key);
        return (
          <button
            key={r.key}
            type="button"
            aria-pressed={r.key === value}
            aria-label={`${r.aria}${locked ? ", with Premium" : ""}`}
            onClick={() => onPress(r.key)}
            className={`inline-flex min-h-11 items-center rounded-md px-2.5 text-xs font-semibold transition-colors [@media(pointer:fine)]:min-h-8 ${
              r.key === value ? "bg-brand-500/15 text-brand-400" : "text-slate-500 hover:bg-ink-800 hover:text-slate-200"
            }`}
          >
            {r.key}
            {locked ? (
              <svg aria-hidden="true" viewBox="0 0 16 16" className="ml-1 h-2.5 w-2.5 shrink-0 opacity-70" fill="currentColor">
                <path d="M11 6V4.5a3 3 0 0 0-6 0V6H4a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-1Zm-4.5 0V4.5a1.5 1.5 0 0 1 3 0V6h-3Z" />
              </svg>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** The offer a padlocked range opens under the buttons: quiet, in place, only after a press. */
export function HistoryOffer({ since, onClose }: { since: string | null; onClose: () => void }) {
  const trial = useTrialOpen();
  return (
    <div role="status" data-history-offer="" className="mb-3 flex w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-ink-700 px-3 py-2.5 text-sm">
      <span className="min-w-0 flex-1 basis-56">
        <strong className="font-semibold text-white">See the full price history{since ? ` since ${since}` : ""}.</strong>{" "}
        <span className="text-slate-400">
          Part of Premium: {trial ? "7 days free, then " : ""}US{usd(planCents("premium", "month"))} a month or US{usd(planCents("premium", "year"))} a year, locked in while you stay, cancel any time.<SaleTail />
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <TrialStart surface={SURFACE} href="/premium?from=price_history" className="btn btn-ghost min-h-10 px-4 font-semibold" />
        <button type="button" className="min-h-10 font-semibold text-slate-400 underline-offset-2 hover:underline" onClick={onClose}>
          Not now
        </button>
      </span>
    </div>
  );
}


