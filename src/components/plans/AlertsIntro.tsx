"use client";

import { FREE_WATCHLIST_LIMIT } from "@/lib/free-limits";
import { PLAN_SITE } from "@/lib/plan-config";
import { TRIAL_DAYS } from "@/lib/plan-tiers";
import { FeatureIcon } from "./FeatureIcon";
import { planClick } from "./plan-adapter";
import "./plans.css";
import "./show.css";

/** What a signed-out visitor meets on /watching. OP Compare's own words: here a card is watched with its heart, not an email form. */
export function AlertsIntro({ signInHref, emailOn }: { signInHref: string; emailOn: boolean }) {
  const tell = emailOn ? "We email you" : "We flag it on your list";
  return (
    <section className="pl pv-intro" data-alerts-intro>
      <h1>Watch a card. Hear when its price drops.</h1>
      <p>Tap the heart on any card. It joins your list here, beside today&rsquo;s cheapest price.</p>
      <ul>
        <li><FeatureIcon name="bell" /><span><b>New lows</b><small>{tell} when a card hits a new low. {FREE_WATCHLIST_LIMIT} cards are free. With Silver there is no limit.</small></span></li>
        <li><FeatureIcon name="tag" /><span><b>Your own price</b><small>Silver: name a price for any card or box, and hear when a store has it there.</small></span></li>
        <li><FeatureIcon name="box" /><span><b>Back in stock</b><small>Silver: hear when a sealed box that sold out everywhere can be bought again.</small></span></li>
      </ul>
      <div className="pv-intro-go">
        <a className="pl-btn is-solid" href={signInHref}>Sign in to see your watchlist</a>
        <a className="pl-btn" href={PLAN_SITE.plansHref} onClick={() => planClick("tip:alerts-intro")}>Try Premium free for {TRIAL_DAYS} days</a>
      </div>
    </section>
  );
}
