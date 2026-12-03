import type { Metadata } from "next";
import { compareMetadata } from "@/lib/home-metadata";
import { CompareLandingPage } from "@/components/CompareLandingPage";

// /ca/compare-one-piece-card-prices — the CA variant of the head page.
export const revalidate = 21600; // six hours, like the homepage

export function generateMetadata(): Promise<Metadata> {
  return compareMetadata("CA");
}

export default function CACompareOnePieceCardPricesPage() {
  return <CompareLandingPage country="CA" />;
}
