"use client";

import { useEffect, useState } from "react";
import { InlineAds } from "./InlineAds";

// Pages that carry the in-page ad block themselves, the articles (/blog, /guides: no new block there) and admin. Account, Premium, sign-in,
// collection, watches and giveaway pages carry it like any other page (owner, 2026-12-02: every visitor sees the ads). Every other page gets the one block above the footer's text ads (owner, 2026-11-13: one
// horizontal native block, replacing the side rails and the small pair).
const OWN = [/^\/$/, /^\/(au|uk|ca|eu|sg)\/?$/, /^\/(sealed|sets|price-guide|movers|market|browse)(\/.*)?$/, /^\/card\//, /^\/blog(\/|$)/, /^\/guides(\/|$)/];
const NOT_SHOPPING = /^\/admin(\/|$)/;

export function footerMiniAllowed(pathname: string): boolean {
  return !OWN.some((r) => r.test(pathname)) && !NOT_SHOPPING.test(pathname);
}

export function FooterMiniChase({ pathname }: { pathname: string }) {
  // A page with TCGplayer's strip under its title (TitleAds, 2026-12-30) has no second block down here.
  const [lead, setLead] = useState<boolean | null>(null);
  useEffect(() => setLead(!!document.querySelector("[data-title-ads]")), [pathname]);
  if (!footerMiniAllowed(pathname) || lead !== false) return null;
  return <InlineAds page={`footer${pathname.split("/").slice(0, 2).join("-") || ""}`} className="mb-6 w-full" />;
}
