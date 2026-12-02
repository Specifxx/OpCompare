import type { Metadata } from "next";
import { compareMetadata } from "@/lib/home-metadata";
import { CompareLandingPage } from "@/components/CompareLandingPage";

// /eu/compare-one-piece-card-prices — the EU variant of the head page.
export const revalidate = 21600; // six hours, like the homepage

export function generateMetadata(): Promise<Metadata> {
  return compareMetadata("EU");
}

export default function EUCompareOnePieceCardPricesPage() {
  return <CompareLandingPage country="EU" />;
}
