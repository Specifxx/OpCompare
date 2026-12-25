"use client";

import type { ComponentProps } from "react";
import { DEFAULT_COUNTRY, type Country } from "@/lib/country";
import { useCountry } from "../CountryProvider";
import { PremiumPeek } from "../plans/PremiumPeek";

/** The cached home page holds every market's few rows; the visitor's own is picked here. */
export function MarketPeek({ byMarket }: { byMarket: Partial<Record<Country, ComponentProps<typeof PremiumPeek>["views"]>> }) {
  const { country } = useCountry();
  const views = byMarket[country] ?? byMarket[DEFAULT_COUNTRY];
  return views ? <PremiumPeek key={country} views={views} /> : null;
}
