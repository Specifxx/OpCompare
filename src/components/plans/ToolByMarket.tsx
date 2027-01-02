"use client";

import { TitleAds } from "@/components/TitleAds";
import { useCountry } from "@/components/CountryProvider";
import { COUNTRIES } from "@/lib/country";
import type { ToolId, ToolView } from "@/lib/gold-tools";
import { ToolPage } from "./ToolPage";

/** The tool in the visitor's own market (the header's market choice): the page is one copy for everyone, so the browser picks. */
export function ToolByMarket({ id, views }: { id: ToolId; views: Record<string, { view: ToolView | null; through: string | null }> }) {
  const { country } = useCountry();
  return <ToolPage key={country} id={id} market={country} marketLabel={COUNTRIES[country].label} preview={views[country]?.view ?? null} through={views[country]?.through ?? null} ad={<TitleAds className="mb-5" />} />;
}
