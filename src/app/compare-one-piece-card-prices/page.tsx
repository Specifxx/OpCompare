import type { Metadata } from "next";
import { compareMetadata } from "@/lib/home-metadata";
import { CompareLandingPage } from "@/components/CompareLandingPage";

// /compare-one-piece-card-prices — the head page (US, region-less: OP Compare
// has no /us route and no [region] dynamic route). Canonical / x-default for
// the five per-region variants.
export const revalidate = 21600; // six hours, like the homepage

export function generateMetadata(): Promise<Metadata> {
  return compareMetadata("US");
}

export default function CompareOnePieceCardPricesPage() {
  return <CompareLandingPage country="US" />;
}
