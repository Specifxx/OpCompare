"use client";

// This site's side of the events kit: its region and its click counter (its look is ./look.ts).
import { trackEvent } from "@/lib/analytics";
import { useCountryMaybe } from "@/components/CountryProvider";
import type { Region } from "@/lib/events/kit";

export const SITE_TAG = "opcompare.com";
export const track = (name: string, params: Record<string, string>) => trackEvent(name, params);
export function useVisitorRegion(): Region {
  return (useCountryMaybe()?.country ?? "US") as Region;
}
