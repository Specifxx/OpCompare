import type { Metadata } from "next";
import { compareMetadata } from "@/lib/home-metadata";
import { CompareLandingPage } from "@/components/CompareLandingPage";

// /au/compare-one-piece-card-prices — the AU variant of the head page.
export const revalidate = 21600; // six hours, like the homepage

export function generateMetadata(): Promise<Metadata> {
  return compareMetadata("AU");
}

export default function AUCompareOnePieceCardPricesPage() {
  return <CompareLandingPage country="AU" />;
}
