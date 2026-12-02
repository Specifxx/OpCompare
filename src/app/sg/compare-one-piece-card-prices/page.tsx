import type { Metadata } from "next";
import { compareMetadata } from "@/lib/home-metadata";
import { CompareLandingPage } from "@/components/CompareLandingPage";

// /sg/compare-one-piece-card-prices — the SG variant of the head page.
export const revalidate = 21600; // six hours, like the homepage

export function generateMetadata(): Promise<Metadata> {
  return compareMetadata("SG");
}

export default function SGCompareOnePieceCardPricesPage() {
  return <CompareLandingPage country="SG" />;
}
