"use client";

import { useMe } from "@/lib/use-me";
import { PremiumNavLink } from "./PremiumNavLink";

// The header's two "Pricing" positions (RiftCompare's GetPremiumLink in its Navbar). Hidden for a Plus/Premium account once
// /api/me answers. Gold and shining like RiftCompare's (owner, 2026-12-15: "make the premium button more visible … like Rift
// Compare"): `.premium-cta` (globals.css) keeps the box invisible and makes only the label glow, the "✦" from xl.
export function HeaderPricingLink({ surface, className, children }: { surface: string; className?: string; children: React.ReactNode }) {
  const { me } = useMe();
  if (me.tier) return null;
  return (
    <PremiumNavLink surface={surface} className={`premium-cta ${className ?? ""}`} title="Pricing: Premium, price watches, no pop-up ads">
      <span className="premium-cta-label">
        <span aria-hidden="true" className="hidden xl:inline">✦ </span>
        {children}
      </span>
    </PremiumNavLink>
  );
}
