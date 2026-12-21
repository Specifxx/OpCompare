"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { watchAdPlacements } from "@/lib/ad-seen";
import { bxSeen } from "@/lib/bx";
import { trackWhenReady } from "@/lib/track-ready";

// The boxes and cases programme's page-view side (lib/bx-boot.ts, lib/ad-seen.ts): the holdout's "seen" once a visit, and the
// sampled `ad_seen` impressions of every data-place / data-ad placement on the page. Vercel events only once Analytics is there
// (trackWhenReady: it mounts behind the consent gate), so a visitor who never allows analytics is never counted. Renders nothing.
const send = (name: string, params: Record<string, string | number | boolean | undefined>) =>
  // Values pass through as given (ad_seen's w stays a number, as on the other sites); trackWhenReady only forwards them to track().
  trackWhenReady(name, Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined)) as Record<string, string>);

export function BxTracker() {
  const path = usePathname() || "/";
  useEffect(() => {
    if (path.startsWith("/admin")) return;
    bxSeen(send);
    return watchAdPlacements(send);
  }, [path]);
  return null;
}
