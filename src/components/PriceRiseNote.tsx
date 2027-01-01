"use client";

import { useEffect, useState } from "react";
import { RISE_DAY } from "@/lib/plan-tiers";
import { PLAN_CENTS, PLAN_CENTS_RISE, premiumRiseAnnounced, usd } from "@/lib/plans";

// "Price increasing soon" under the plan page's headline: from 1 February 2027 until Silver's rise on 1 March (lib/plan-tiers.ts). Checked in the
// browser, so a page the CDN cached before the cutover never shows it after. Styles: .pl-note (components/plans/plans.css).
export function PriceRiseNote() {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(premiumRiseAnnounced()), []);
  if (!show) return null;
  const now = usd(PLAN_CENTS.premium.month);
  return (
    <p className="pl-note" data-rise>
      <strong>Silver price increasing soon: lock in US{now}/month now.</strong> It rises to US{usd(PLAN_CENTS_RISE.premium.month)}/month or US
      {usd(PLAN_CENTS_RISE.premium.year)}/year on {RISE_DAY}. Subscribe before then to keep US{now}/month for as long as you stay subscribed.
    </p>
  );
}
