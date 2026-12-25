"use client";

import { useState } from "react";
import type { Interval, Tier } from "@/lib/plans";
import { firePlanClick } from "@/lib/nudge-surface";
import { intervalPlan } from "@/lib/premium-start";
import { recallPremiumSurface } from "@/lib/premium-surface";
import { trackEvent } from "@/lib/analytics";
import { dfn1Checkout } from "@/lib/deal-finder-name";
import { ManageSubscriptionButton } from "./ManageSubscriptionButton";

export { ManageSubscriptionButton };

/**
 * Start Stripe Checkout for a signed-in visitor: on success the browser is
 * already on its way to Stripe and this resolves null; otherwise it resolves
 * the error to show. The Plan dialog's checkout; the plan page's is
 * components/plans/plan-adapter.ts, through the same route. The surface that sent the visitor rides along
 * (lib/premium-surface.ts) and the route records the start.
 */
export async function startCheckout(tier: Tier, iv: Interval, surface: string, back?: string | null): Promise<string | null> {
  if (surface !== "checkout") firePlanClick(surface, tier);
  dfn1Checkout();
  trackEvent("premium_checkout_started", { plan: intervalPlan(iv), tier, source: surface });
  try {
    const r = await fetch("/api/premium/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tier, interval: iv, surface: recallPremiumSurface(), back: back ?? null }),
    });
    const j = (await r.json()) as { url?: string; error?: string };
    if (j.url) {
      window.location.href = j.url;
      return null;
    }
    return j.error ?? "Checkout could not start. Please try again.";
  } catch {
    return "Checkout could not start. Please try again.";
  }
}

export function SignOutButton({ className = "rounded-lg border border-ink-700 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-ink-800", label = "Sign out" }: { className?: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
        location.assign("/");
      }}
      className={className}
    >
      {busy ? "Signing out…" : label}
    </button>
  );
}
