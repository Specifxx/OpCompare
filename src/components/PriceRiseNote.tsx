"use client";

import { useEffect, useState } from "react";
import { PLAN_CENTS, PLAN_CENTS_RISE, premiumRiseAnnounced, usd } from "@/lib/plans";

// "Price increasing soon" on the plan card (owner, 2026-12-12: OP Compare's Premium rises with RiftCompare's on
// 1 Jan 2027). The figures are lib/plans.ts's; it hides itself at PREMIUM_RISE_CUTOVER_MS, checked in the browser,
// so a page the CDN cached before the cutover never shows it after.
export function PriceRiseNote({ className = "" }: { className?: string }) {
  const [show, setShow] = useState(true);
  useEffect(() => setShow(premiumRiseAnnounced()), []);
  if (!show) return null;
  const now = usd(PLAN_CENTS.premium.month);
  return (
    <div data-rise className={`rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] leading-snug text-amber-100 ${className}`}>
      <p className="text-sm font-bold text-amber-300">Premium price increasing soon: lock in US{now}/month now</p>
      <p className="mt-0.5">
        Rises to US{usd(PLAN_CENTS_RISE.premium.month)}/month or US{usd(PLAN_CENTS_RISE.premium.year)}/year on 1 January 2027. Subscribe before then to keep
        US{now}/month for as long as you stay subscribed.
        <span className="hidden sm:inline"> Existing subscribers are never re-priced. Plus stays at US{usd(PLAN_CENTS.plus.month)}/month.</span>
      </p>
    </div>
  );
}
