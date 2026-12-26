"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useCountry } from "@/components/CountryProvider";
import { MemberHome } from "@/components/plans/MemberHome";
import { PlanPage } from "@/components/plans/PlanPage";
import type { MemberInfo } from "@/components/plans/plan-adapter";
import { PriceRiseNote } from "@/components/PriceRiseNote";
import { ManageSubscriptionButton } from "@/components/ManageSubscriptionButton";
import { RecentAlerts, type AlertRow } from "@/components/RecentAlerts";
import { SubscriptionActions } from "@/components/SubscriptionActions";
import { PLAN_NAMES, planCents, planPrice, type Interval, type PlanKey, type Tier } from "@/lib/plans";
import { goParamToStart } from "@/lib/premium-start";
import type { PlanLevel } from "@/lib/plan-tiers";
import { useMe } from "@/lib/use-me";
import { PassReturn, PassTimeLeft } from "@/components/PremiumPasses";
import { DealFinderName } from "@/components/DealFinderName";

// The whole of /premium after the page's data. A Silver, Gold or Diamond member gets their dashboard, with the plans inside it
// (owner, 2026-12-25: "when they click premium, they immediately enter the dashboard"). Everyone else gets the four plans; a Plus
// member (a plan no longer sold) keeps the "Your subscription" card above them. The page stays static; who the visitor
// is is learned here, in the browser, like the header.
interface Sub {
  tier: PlanKey;
  interval: Interval | null;
  status: string;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  annualAvailable?: boolean;
}

const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });

/** The hero's fan: booster boxes and chase cards, TCGplayer's own photos. */
const PHOTOS = [712901, 711385, 704752, 694893, 704885].map((id) => ({ src: `https://tcgplayer-cdn.tcgplayer.com/product/${id}_in_1000x1000.jpg`, name: "" }));

/** Set while this browser's account has a plan, so the next visit opens on the dashboard without a flash of the plans. */
const MEMBER_KEY = "op:member";
const HOME_LINKS = [
  { href: "/watching", label: "Watchlist" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/portfolio/sets", label: "Set checklist" },
  { href: "/profile", label: "Profile" },
];

export function PremiumPlans({ checkoutOpen, after }: { checkoutOpen: boolean; after?: ReactNode }) {
  const { me, loaded } = useMe();
  const { country } = useCountry();
  const silverNow = () => ({ month: planCents("premium", "month") / 100, year: planCents("premium", "year") / 100 });
  // Read again in the browser: the page may have been built before the price rise (lib/plans.ts PREMIUM_RISE_CUTOVER_MS).
  const [silver, setSilver] = useState(silverNow);
  useEffect(() => {
    setSilver(silverNow());
    // Links from before the plans: ?go=premium_monthly starts a checkout, ?tab=passes opens the passes.
    const q = new URLSearchParams(window.location.search);
    const start = goParamToStart(q.get("go"));
    if (start) window.location.replace(start);
    else if (q.get("tab") === "passes") document.getElementById("passes")?.scrollIntoView();
  }, []);
  const level = loaded ? me.level : null;
  useEffect(() => {
    if (!loaded) return;
    try {
      if (level) localStorage.setItem(MEMBER_KEY, "1");
      else localStorage.removeItem(MEMBER_KEY);
    } catch {
      /* storage blocked: the plans show for a moment first */
    }
  }, [loaded, level]);
  const plans = (member?: MemberInfo) => (
    <PlanPage embedded={!!member} member={member} silver={silver} photos={PHOTOS} note={!member || member.canCheckout ? <PriceRiseNote /> : null} checkoutLive={checkoutOpen} after={member ? null : after} />
  );
  return (
    <div data-member-plans data-wait={loaded ? undefined : ""}>
      {/* A known member's browser never draws the sales page first: the mark is set before paint, and member.css reads it. */}
      <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("${MEMBER_KEY}")&&document.cookie.indexOf("oc_auth=")>=0)document.documentElement.setAttribute("data-plm","")}catch(e){}` }} />
      <PassReturn />
      {level ? (
        <MemberHome photos={PHOTOS} region={country} views={HOME_LINKS} extra={<MyRecentAlerts />} plans={plans} />
      ) : (
        <>
          {loaded && me.tier ? <MemberView tier={me.tier} level={me.level} until={me.until} admin={me.admin} onPass={me.source === "pass"} checkoutOpen={checkoutOpen} /> : null}
          {plans()}
        </>
      )}
    </div>
  );
}

/** The alerts OP Compare delivers inside the account (lib/notifications.ts), as on /dashboard. Nothing until there is one. */
function MyRecentAlerts() {
  const [feed, setFeed] = useState<{ notifications: AlertRow[]; unreadCount: number } | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/notifications?take=5", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => live && Array.isArray(d?.notifications) && setFeed(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return feed?.notifications.length ? <RecentAlerts initial={feed.notifications} unread={feed.unreadCount} /> : null;
}

function MemberView({ tier, level, until, admin, onPass, checkoutOpen }: { tier: Tier; level: PlanLevel | null; until: string | null; admin: boolean; onPass: boolean; checkoutOpen: boolean }) {
  const [sub, setSub] = useState<Sub | null>(null);
  const [settled, setSettled] = useState(false);
  const [reload, setReload] = useState(0);
  const [keepParam, setKeepParam] = useState(false);
  useEffect(() => setKeepParam(new URLSearchParams(window.location.search).get("keep") === "1"), []);
  useEffect(() => {
    let live = true;
    fetch("/api/premium/subscription", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { subscription?: Sub | null } | null) => live && setSub(d?.subscription ?? null))
      .catch(() => {})
      .finally(() => live && setSettled(true));
    return () => {
      live = false;
    };
  }, [reload]);

  const shownTier: PlanKey = sub?.tier ?? (level === "gold" || level === "diamond" ? level : tier);
  const keep =
    sub?.cancelAtPeriodEnd && sub.periodEnd ? { line: `${planPrice(shownTier, sub.interval ?? "month")}/${sub.interval === "year" ? "yr" : "mo"}`, from: day(sub.periodEnd) } : null;

  return (
    <div className="mx-auto mb-8 max-w-3xl" data-member-view>
      <div id="your-subscription" className="mx-auto mt-2 max-w-md scroll-mt-24 rounded-xl border border-ink-700 bg-ink-900 px-5 py-4 text-center">
        <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Your subscription</div>
        {!settled ? (
          <div className="mx-auto mt-3 h-4 w-48 animate-pulse rounded bg-ink-800" />
        ) : sub ? (
          <div className="mt-2 space-y-1 text-sm text-slate-300">
            <p className="font-semibold text-white">
              {PLAN_NAMES[shownTier]} · {sub.status === "trialing" ? "Trial" : sub.interval === "year" ? "Annual plan" : "Monthly plan"}
            </p>
            <p>
              {sub.cancelAtPeriodEnd && sub.periodEnd ? (
                <>Access ends {day(sub.periodEnd)} — won&apos;t renew</>
              ) : sub.status === "past_due" ? (
                <>Your last payment didn&apos;t go through. Update your card in billing to keep {PLAN_NAMES[shownTier]}.</>
              ) : sub.periodEnd ? (
                <>Renews {day(sub.periodEnd)}</>
              ) : null}
            </p>
            <SubscriptionActions
              tier={shownTier}
              interval={sub.interval}
              annualAvailable={!!sub.annualAvailable}
              canManageBilling={checkoutOpen}
              trialing={sub.status === "trialing"}
              keep={keep}
              highlightKeep={keepParam}
              onChanged={() => setReload((n) => n + 1)}
            />
          </div>
        ) : admin ? (
          <p className="mt-2 text-sm text-slate-300">Admin access — every plan, no subscription required.</p>
        ) : onPass && until ? (
          // A one-off pass (lib/premium-pass.ts): it simply ends. The exact end, the time left, and more time below.
          <div className="mt-2 space-y-1 text-sm text-slate-300" data-pass-member>
            <p className="font-semibold text-white">Silver pass · doesn&apos;t renew</p>
            <p>
              Ends {new Date(until).toLocaleString("en-US", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZoneName: "short" })} ·{" "}
              <PassTimeLeft until={until} />
            </p>
            <p className="text-xs text-slate-400">Nothing to cancel. Buy another pass to add time, or subscribe to keep Silver going.</p>
          </div>
        ) : until ? (
          <p className="mt-2 text-sm text-slate-300">
            {PLAN_NAMES[tier]} until {day(until)}
          </p>
        ) : null}
      </div>

      {/* Member quick links — only what this member can open. Best Basket's
          plan and Demand Finder are dropped for a Plus member rather than
          bouncing them into a wall; the upgrade path is the card above. */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm">
        <Link href="/dashboard" className="btn-primary">
          ◆ Your dashboard
        </Link>
        <Link href="/tools/deal-finder" className="btn-ghost">
          <DealFinderName />
        </Link>
        <Link href="/tools/rising" className="btn-ghost">
          Rising Cards
        </Link>
        <Link href="/watching" className="btn-ghost">
          Watchlist &amp; target alerts
        </Link>
        {shownTier !== "plus" && (
          <Link href="/tools/best-basket" className="btn-ghost">
            Best Basket
          </Link>
        )}
        {shownTier !== "plus" && (
          <Link href="/tools/demand" className="btn-ghost">
            Demand Finder
          </Link>
        )}
        <Link href="/portfolio" className="btn-ghost">
          Portfolio
        </Link>
        <Link href="/portfolio/sets" className="btn-ghost">
          Set checklist
        </Link>
        {checkoutOpen && !sub && settled && !admin && !onPass ? <ManageSubscriptionButton /> : null}
      </div>
    </div>
  );
}
