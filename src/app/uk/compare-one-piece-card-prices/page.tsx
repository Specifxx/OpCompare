import type { Metadata } from "next";
import { compareMetadata } from "@/lib/home-metadata";
import { CompareLandingPage } from "@/components/CompareLandingPage";

// /uk/compare-one-piece-card-prices — the UK variant of the head page.
export const revalidate = 21600; // six hours, like the homepage

export function generateMetadata(): Promise<Metadata> {
  return compareMetadata("UK");
}

export default function UKCompareOnePieceCardPricesPage() {
  return <CompareLandingPage country="UK" />;
}
