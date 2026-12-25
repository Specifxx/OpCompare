"use client";

import Link from "next/link";
import { TIER_NAMES, planPrice } from "@/lib/plans";
import { firePlanClick } from "@/lib/nudge-surface";
import { useMe } from "@/lib/use-me";
import { usePlanDialog } from "./PlanProvider";

// Opens the Silver dialog from a wall (RiftCompare's PremiumButton): Silver is the lowest plan sold and unlocks every wall outside
// the Gold tools (owner, 2026-12-25).
//   surface  WHERE the button sits ("gate:deck-watch", "nudge:movers" …,
//            lib/nudge-surface.ts), recorded by the premium-interest beacon.
// Without a PlanProvider mounted it is a plain link to /premium (with the
// same beacon), so it can never be a dead button.
export default function PlanButton({ surface, className, children }: { surface: string; className?: string; children?: React.ReactNode }) {
  const dialog = usePlanDialog();
  const { me } = useMe();
  const cls = className ?? "btn-primary";
  const name = TIER_NAMES.premium;
  const label = children ?? (me.tier === "plus" ? `Upgrade to ${name}` : dialog && !dialog.checkoutOpen ? `See ${name}` : `Get ${name} · ${planPrice("premium", "month")}/mo`);
  if (!dialog) {
    return (
      <Link href="/premium" className={cls} onClick={() => firePlanClick(surface, "premium")}>
        {label}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} onClick={() => dialog.open(surface)}>
      {label}
    </button>
  );
}

/**
 * A plain "Pricing" link to /premium that fires the premium-interest beacon
 * (RiftCompare's PremiumNavLink): the header, the rail foot, the avatar menu.
 * No dialog in between: someone who asks for pricing gets the pricing page.
 */
export function PricingLink({
  surface,
  className,
  children,
  role,
  onClick,
  memberHint = false,
}: {
  surface: string;
  className?: string;
  children: React.ReactNode;
  role?: string;
  onClick?: () => void;
  /** Tags the link as an ad placement when it is a pricing link. */
  memberHint?: boolean;
}) {
  return (
    <Link
      href="/premium"
      role={role}
      data-ad-placement={memberHint ? "pricing-link" : undefined}
      className={className}
      onClick={() => {
        firePlanClick(surface);
        onClick?.();
      }}
    >
      {children}
    </Link>
  );
}
