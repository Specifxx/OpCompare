import type { Metadata } from "next";
import { PremiumProofLine } from "@/components/PremiumProofLine";
import { JsonLd } from "@/components/ui";
import { pageOg } from "@/lib/og/meta";
import { PLAN_NAMES, planCents, planPrice, type PlanKey } from "@/lib/plans";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { stripeEnabled } from "@/lib/stripe";
import { PremiumPlans } from "./PremiumPlans";

export const metadata: Metadata = {
  title: "Premium: Silver, Gold and Diamond Plans",
  description: `Comparing One Piece card prices on ${SITE_NAME} is free. Silver (${planPrice("premium", "month")}/mo) watches prices and plans your order; Gold (${planPrice("gold", "month")}/mo) adds every market tool; Diamond is for game stores.`,
  alternates: { canonical: "/premium" },
  openGraph: pageOg("/premium"),
};

const SOLD: PlanKey[] = ["premium", "gold", "diamond"];

// The plan page (owner, 2026-12-25; DECISIONS.md "Bronze, Silver, Gold, Diamond"). Static: who the visitor is, and what they
// already pay for, is learned in the browser (PremiumPlans), like the header. While Stripe is not configured nothing can be bought.
export default function Premium() {
  const open = stripeEnabled();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: `${SITE_NAME} Premium`,
          description: "Price alerts, buying plans and daily market tools for the One Piece Card Game.",
          url: `${SITE_URL}/premium`,
          brand: { "@type": "Brand", name: SITE_NAME },
          offers: SOLD.map((p) => ({
            "@type": "Offer",
            name: PLAN_NAMES[p],
            price: (planCents(p, "month") / 100).toFixed(2),
            priceCurrency: "USD",
            url: `${SITE_URL}/premium`,
            availability: open ? "https://schema.org/InStock" : "https://schema.org/PreOrder",
          })),
        }}
      />
      <PremiumPlans checkoutOpen={open} after={<PremiumProofLine className="my-8 text-center text-sm text-slate-400" />} />
    </>
  );
}
