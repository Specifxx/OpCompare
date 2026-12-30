"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo } from "react";
import { firePlanClick } from "@/lib/nudge-surface";

// Every wall and Premium button leads straight to /premium (owner, 2026-12-30: "there's no point having the quick view open for premium,
// right? We should take them directly to the page"). Until then they opened a dialog. Mounted ONCE in the root layout; any client
// component calls usePlanDialog()?.open(surface). The surface is kept for the checkout (lib/premium-surface.ts).
//
// `checkoutOpen` is stripeEnabled(), read by the layout from the environment, never the session.
export interface PlanDialogApi {
  open: (surface: string) => void;
  checkoutOpen: boolean;
}

const PlanDialogContext = createContext<PlanDialogApi | null>(null);

/** The way to the plans, or null when no PlanProvider is mounted (PlanButton then links to /premium). */
export function usePlanDialog(): PlanDialogApi | null {
  return useContext(PlanDialogContext);
}

export function PlanProvider({ checkoutOpen, children }: { checkoutOpen: boolean; children: React.ReactNode }) {
  const router = useRouter();
  const open = useCallback((surface: string) => {
    // Fire-and-forget premium-interest beacon: who asked, from where.
    firePlanClick(surface, "premium");
    router.push("/premium");
  }, [router]);
  const api = useMemo(() => ({ open, checkoutOpen }), [open, checkoutOpen]);
  return <PlanDialogContext.Provider value={api}>{children}</PlanDialogContext.Provider>;
}
