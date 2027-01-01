"use client";

import { useEffect, useState } from "react";
import { RISE_HEADLINE, RISE_LINE } from "@/lib/plan-tiers";
import { premiumRiseAnnounced } from "@/lib/plans";

// What waiting costs, under the plan page's headline until Silver's rise on 1 March (lib/plan-tiers.ts). Checked in the
// browser, so a page the CDN cached before the cutover never shows it after. Styles: .pl-note (components/plans/plans.css).
export function PriceRiseNote() {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(premiumRiseAnnounced()), []);
  if (!show) return null;
  return (
    <p className="pl-note" data-rise>
      <strong>{RISE_HEADLINE}</strong> {RISE_LINE}
    </p>
  );
}
