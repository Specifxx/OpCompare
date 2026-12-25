"use client";

import { useEffect, useState } from "react";
import { PLAN_CENTS, PLAN_CENTS_RISE, premiumRiseAnnounced, usd } from "@/lib/plans";

// "Price increasing soon" under the plan page's headline (owner, 2026-12-12: OP Compare's Premium, now sold as Silver, rises with
// RiftCompare's on 1 Jan 2027). The figures are lib/plans.ts's; it hides itself at PREMIUM_RISE_CUTOVER_MS, checked in the
// browser, so a page the CDN cached before the cutover never shows it after. Styles: .pl-note (components/plans/plans.css).
export function PriceRiseNote() {
  const [show, setShow] = useState(true);
  useEffect(() => setShow(premiumRiseAnnounced()), []);
  if (!show) return null;
  const now = usd(PLAN_CENTS.premium.month);
  return (
    <p className="pl-note" data-rise>
      <strong>Silver price increasing soon: lock in US{now}/month now.</strong> It rises to US{usd(PLAN_CENTS_RISE.premium.month)}/month or US
      {usd(PLAN_CENTS_RISE.premium.year)}/year on 1 January 2027. Subscribe before then to keep US{now}/month for as long as you stay subscribed.
    </p>
  );
}
