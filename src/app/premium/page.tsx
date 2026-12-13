import type { Metadata } from "next";
import { PremiumProofLine } from "@/components/PremiumProofLine";
import { TierComparisonTable } from "@/components/TierComparisonTable";
import { Breadcrumbs, JsonLd } from "@/components/ui";
import { PLAN_FEATURES, PLAN_PITCH, TIER_NAMES, TIERS, planCents, planPrice } from "@/lib/plans";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { stripeEnabled } from "@/lib/stripe";
import { pageOg } from "@/lib/og/meta";
import { PremiumPlans } from "./PremiumPlans";

export const metadata: Metadata = {
  title: "Plus & Premium — Every Deal, a Store Plan for Your List",
  description: `Comparing One Piece card prices on ${SITE_NAME} is free. Plus (${planPrice("plus", "month")}/mo) shows every Deal Finder deal; Premium (${planPrice("premium", "month")}/mo) plans which stores to buy your list from.`,
  alternates: { canonical: "/premium" },
  openGraph: pageOg("/premium"),
};

const FAQ = [
  {
    q: "Is OP Compare still free?",
    a: "Yes. Every card price, every store, the price guide, sets, sealed, movers and the watchlist stay free with no account. Plus and Premium add tools on top.",
  },
  {
    q: "What does the Deal Finder show without a plan?",
    a: "Signed out, a preview of how it works. With a free account, the top 3 deals in your market. Plus and Premium show every deal at every price level.",
  },
  {
    q: "What is Best Basket?",
    a: "Paste a deck or send your watchlist, and it works out the cheapest delivered way to buy it across the stores in your market, each store's measured postage included. Any signed-in account sees its own delivered total; Premium shows which store to buy each card from, beside the best one-store and two-store orders, at the minimum condition you set.",
  },
  {
    q: "Is there a free trial?",
    a: "No. Plus and Premium are charged when you subscribe, and you can cancel any time from your account page and keep access to the end of the period you paid for. Anyone already in a trial keeps it to the end. Rather not subscribe? A one-off Day (US$0.99), Week (US$2.99) or Month (US$6.99) pass gives every Premium feature for that time, charged once, and never renews.",
  },
  {
    q: "How do I cancel?",
    a: "From your account page: Manage subscription opens Stripe's billing portal, where you can cancel, switch between Plus and Premium or monthly and yearly, and see invoices. You keep access to the end of the period you paid for.",
  },
  {
    q: "Who handles the payment?",
    a: "Stripe. We never see or store your card details.",
  },
];

// Pricing first (the owner's "pricing at the very top"): a one-line heading,
// then the two plans side by side at every width, so both buttons sit in the
// first screen of a phone. Members see their subscription there instead
// (PremiumPlans, client-side). Then the proof line, what each tier gets, the
// shared comparison table and the FAQ. While Stripe is not configured every
// button reads "Opening soon", as before.
export default function Premium() {
  const open = stripeEnabled();
  return (
    <div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Product",
          name: `${SITE_NAME} Plus and Premium`,
          description: "Every One Piece Card Game deal (Plus), and the cheapest store plan for your list (Premium).",
          url: `${SITE_URL}/premium`,
          brand: { "@type": "Brand", name: SITE_NAME },
          offers: TIERS.map((t) => ({
            "@type": "Offer",
            name: TIER_NAMES[t],
            price: (planCents(t, "month") / 100).toFixed(2),
            priceCurrency: "USD",
            url: `${SITE_URL}/premium`,
            availability: open ? "https://schema.org/InStock" : "https://schema.org/PreOrder",
          })),
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />
      <Breadcrumbs trail={[{ name: "Plus & Premium" }]} />
      <div className="mx-auto max-w-2xl text-center">
        <p className="hidden text-[11px] font-bold uppercase tracking-widest text-gold sm:block">Cancel any time from your account page</p>
        <h1 className="mt-1 font-display text-2xl font-extrabold leading-tight text-white sm:text-4xl">Your binder, its value, and every deal.</h1>
        <p className="mt-1.5 hidden text-sm text-slate-300 sm:block sm:text-[15px]">
          Comparing prices is free, and so is your binder. Plus adds price watches and an unlimited binder; Premium plans which stores to buy your list from.
        </p>
      </div>
      <div className="mt-4 sm:mt-6" id="top-pricing">
        <PremiumPlans checkoutOpen={open} />
      </div>
      <PremiumProofLine />

      <section className="mx-auto mt-12 max-w-4xl" aria-labelledby="what-you-get">
        <h2 id="what-you-get" className="text-2xl text-white">
          What you get
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {TIERS.map((t) => (
            <div key={t} className="card-surface p-5">
              <p className="flex items-baseline justify-between gap-2">
                <span className="text-lg font-bold text-white">{TIER_NAMES[t]}</span>
                <span className="num text-sm text-slate-400">{planPrice(t, "month")}/mo</span>
              </p>
              <p className="mt-0.5 text-sm text-gold">{PLAN_PITCH[t]}</p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[15px] text-slate-300">
                {PLAN_FEATURES[t].map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {/* Owner, 2026-12-13: every paid plan and pass gets no pop-up ads (NoPopupsForPremium); price rows and the in-page ad block stay. */}
        <p className="mt-3 text-[15px] text-slate-300">Plus, Premium and every pass: no pop-up ads.</p>
      </section>

      <section className="mx-auto mt-10 max-w-3xl" aria-labelledby="compare">
        <h2 id="compare" className="text-2xl text-white">
          Free, Plus and Premium
        </h2>
        <div className="mt-3 overflow-x-auto rounded-lg border border-ink-800 bg-ink-900">
          <TierComparisonTable tinted />
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-3xl" aria-labelledby="faq">
        <h2 id="faq" className="mb-3 text-2xl text-white">
          Questions
        </h2>
        <dl className="divide-y divide-ink-800 rounded-lg border border-ink-800 bg-ink-900">
          {FAQ.map((f) => (
            <div key={f.q} className="px-5 py-4">
              <dt className="font-semibold text-slate-100">{f.q}</dt>
              <dd className="mt-1.5 text-[15px] leading-relaxed text-slate-300">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
