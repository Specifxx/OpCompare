import type { Metadata } from "next";
import { AdvertiseKit } from "@/components/advertise/AdvertiseKit";
import { SpotlightSignup } from "@/components/advertise/SpotlightSignup";
import { UseOurPrices } from "@/components/advertise/UseOurPrices";
import { adSite } from "@/lib/advertise/packages";
import { CONTACT_EMAIL, SITE_NAME, SITE_URL } from "@/lib/site";
import { pageOg } from "@/lib/og/meta";

// ADVERTISE WITH US (owner, 2026-12-07): the companies' page. Static copy and numbers; the forms talk to
// RiftCompare's shared service, which holds the orders and the Stripe checkout. DECISIONS.md, "Advertise with us".
export const revalidate = 86400;

const TITLE = `Advertise on ${SITE_NAME}: reach One Piece Card Game buyers`;

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: `Put your shop, product or event in front of people comparing One Piece Card Game prices on ${SITE_NAME}. Bronze, Silver and Gold ad packages at fixed prices, reviewed before they run, paid by card through Stripe.`,
  alternates: { canonical: "/advertise" },
  openGraph: pageOg("/advertise"),
};

export default function AdvertisePage() {
  return (
    <>
      <AdvertiseKit site="op" contactEmail={CONTACT_EMAIL} origin={SITE_URL} />
      <div className="adv" style={{ ["--adv-accent" as string]: adSite("op")?.accent }}>
        <SpotlightSignup contactEmail={CONTACT_EMAIL} />
        {/* People who want our shop prices for their own site or app (owner, 2026-12-28). */}
        <UseOurPrices contactEmail={CONTACT_EMAIL} siteName={SITE_NAME} />
      </div>
    </>
  );
}
