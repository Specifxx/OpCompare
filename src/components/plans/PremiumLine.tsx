"use client";
/* eslint-disable @next/next/no-html-link-for-pages -- one file on every site; a plain <a> also never prefetches (cost rules) */

import { PLAN_SITE } from "@/lib/plan-config";
import type { IconName } from "@/lib/plan-tiers";
import { FeatureIcon } from "./FeatureIcon";
import { planClick, usePlan } from "./plan-adapter";
import "./plans.css";
import "./show.css";

// PREMIUM, SAID WHERE IT HELPS (owner, 2026-12-30: "we need a couple more promotions"; "there's a lot of information lacking with
// premium"). One quiet line under a list a paid tool goes further than, never a pop-up, gone for a member.

const LINES = {
  deals: { icon: "gap", bold: "Price Gaps", text: "lists every product one store sells well under all the others.", href: "price-gaps", go: "See the top 5 free" },
  movers: { icon: "bars", bold: "Movers Board", text: "has every price that moved at the stores, by day, week or month.", href: "movers", go: "See the top 5 free" },
  item: { icon: "gap", bold: "Price Gaps", text: "shows what one store is selling well under every other store today.", href: "price-gaps", go: "See the top 5 free" },
} satisfies Record<string, { icon: IconName; bold: string; text: string; href: string; go: string }>;

export function PremiumLine({ at, region }: { at: keyof typeof LINES; region?: string }) {
  const { level } = usePlan();
  if (level) return null;
  const l = LINES[at];
  return (
    <aside className="pl pv-promo" data-premium-line={at} aria-label="Premium">
      <FeatureIcon name={l.icon} />
      <span><b>{l.bold}</b> {l.text}</span>
      <a href={l.href ? PLAN_SITE.toolHref(l.href, region) : PLAN_SITE.plansHref} onClick={() => planClick(`line:${at}`)}>{l.go}</a>
    </aside>
  );
}
