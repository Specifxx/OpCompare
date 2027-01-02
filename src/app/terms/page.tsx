import type { Metadata } from "next";
import { StaticPage } from "@/components/StaticPage";
import { SITE_NAME } from "@/lib/site";
import { pageOg } from "@/lib/og/meta";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms for using OP Compare: how prices are shown, affiliate links, accounts and memberships.",
  alternates: { canonical: "/terms" },
  openGraph: pageOg("/terms"),
};

export default function Terms() {
  return (
    <StaticPage title="Terms of service" crumb="Terms">
      <p>
        {SITE_NAME} is an information service. Prices come from public store
        listings and TCGplayer data, are read twice a day and may have changed
        since: always confirm the price, condition, stock and postage on the
        retailer&apos;s own site before you buy. Purchases are made with the
        retailer, not with {SITE_NAME}.
      </p>
      <p>
        Reference prices marked “≈” are conversions for comparison only and are
        not offers. {SITE_NAME} accepts no liability for a purchase made on the
        strength of a price shown here.
      </p>
      <h2>Accounts</h2>
      <p>
        You can sign in with Google, Discord or a link emailed to you. Keep that
        account and your inbox secure: anyone who can sign in to them can use
        your {SITE_NAME} account. We may suspend
        an account used to scrape the site, abuse the service or get around the
        plan limits.
      </p>
      <h2>Silver, Gold and Diamond subscriptions</h2>
      <ul>
        <li>
          The paid plans (Silver, Gold and Diamond, and Plus for members who already
          have it) are billed monthly or yearly, in US dollars, through
          Stripe, at the price shown on the pricing page when you subscribe.
        </li>
        <li>
          Your first Silver or Gold plan starts with a free trial of 7 days. We
          ask for a card and charge nothing until the trial ends. Cancel before
          then and you pay nothing. One trial per person.
        </li>
        <li>
          A subscription renews automatically at the end of each period until
          you cancel it.
        </li>
        <li>
          You can cancel at any time from your account page (Manage
          subscription). You keep access until the end of the period you have
          paid for, and you are not charged again.
        </li>
        <li>
          Switching between plans, or between monthly and yearly, is
          prorated by Stripe: the unused part of your current period is
          credited.
        </li>
        <li>
          The price you subscribe at does not rise for as long as your
          subscription stays active. If it ends and you subscribe again later,
          or you change plan or billing period, the price at that time applies.
        </li>
        <li>
          Fees already paid are non-refundable except where the law requires
          otherwise.
        </li>
        <li>
          Plan features are described on the pricing page. We may improve or
          change them; if we remove something central to a plan you pay for, you
          may cancel and we will refund the unused part of the period.
        </li>
      </ul>
      <p>
        {SITE_NAME} is not affiliated with Bandai, Eiichiro Oda, Shueisha or
        Toei Animation. Trademarks and card images belong to their owners.
      </p>
    </StaticPage>
  );
}
