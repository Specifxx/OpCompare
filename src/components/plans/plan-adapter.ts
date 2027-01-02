"use client";

// How the plan page and the Gold tools reach THIS site's accounts and checkout. Every other file in components/plans is the
// same on every site; this one is not. OP Compare has its own accounts and its own Stripe subscriptions (/api/premium/*): a plan
// bought here is not the shared one of the other sites.
import { useEffect, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { isCountry, type Country } from "@/lib/country";
import { dfn1Checkout } from "@/lib/deal-finder-name";
import { money } from "@/lib/format";
import { firePlanClick } from "@/lib/nudge-surface";
import type { PlanLevel } from "@/lib/plan-tiers";
import { intervalPlan, premiumStartHref } from "@/lib/premium-start";
import { recallPremiumSurface } from "@/lib/premium-surface";
import { fetchMe, invalidateMe, useMe } from "@/lib/use-me";

export interface PlanState {
  /** The session answer has arrived. */
  ready: boolean;
  signedIn: boolean;
  level: PlanLevel | null;
  /** False once the account has had a plan (or its free days) before; left out while we do not know, which means offer them. */
  trial?: boolean;
}
export interface MemberInfo {
  level: PlanLevel;
  billing: "month" | "year" | null;
  /** Checkout would accept this account (a pass holder). */
  canCheckout: boolean;
  /** That checkout would start with the free days. */
  trial?: boolean;
  canUpgradeGold: boolean;
  canSwitchAnnual: boolean;
  canManage: boolean;
  /** Gold to Silver on the same subscription. */
  canGoSilver: boolean;
  /** Renewal is off, and can be turned back on here. */
  ending: boolean;
  canKeep: boolean;
  /** Paid up to (ISO). */
  until: string | null;
  source: "pass" | "lifetime" | "subscription" | null;
  who: string | null;
}
/** The member's own watches, nearest to their price first. */
export interface MyWatches {
  total: number;
  items: { key: string; name: string; href: string | null; price: string | null; note: string | null; hit: boolean }[];
}
interface Sub {
  interval: "month" | "year" | null;
  status: string;
  periodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  annualAvailable?: boolean;
}

export function usePlan(): PlanState {
  const { me, loaded } = useMe();
  return { ready: loaded, signedIn: !!me.user, level: me.level, trial: loaded && me.user ? !me.billing : undefined };
}

/** The member's own subscription, asked for once, and only by a member. Until it arrives nothing can be bought or changed. */
export function useMemberInfo(given?: MemberInfo | null): MemberInfo | null {
  const { me } = useMe();
  const [sub, setSub] = useState<Sub | null>(null);
  const [asked, setAsked] = useState(false);
  const { level } = me;
  useEffect(() => {
    if (!level) return;
    let live = true;
    fetch("/api/premium/subscription", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { subscription?: Sub | null } | null) => live && setSub(d?.subscription ?? null))
      .catch(() => {})
      .finally(() => live && setAsked(true));
    return () => {
      live = false;
    };
  }, [level]);
  if (given) return given;
  if (!level) return null;
  const paying = sub?.status === "active" && !sub.cancelAtPeriodEnd;
  return {
    level,
    billing: sub?.interval ?? null,
    canCheckout: asked && !sub && me.source === "pass",
    trial: asked && !sub && me.source === "pass" && !me.billing,
    canUpgradeGold: level === "silver" && paying,
    canSwitchAnnual: paying && sub.interval === "month" && !!sub.annualAvailable,
    canManage: !!sub,
    canGoSilver: level === "gold" && paying,
    ending: !!sub?.cancelAtPeriodEnd,
    canKeep: sub?.status === "active" && sub.cancelAtPeriodEnd,
    until: sub?.periodEnd ?? me.until,
    source: me.source,
    who: me.user?.email ?? null,
  };
}

/** The account's watchlist, priced by the route in each watch's own market. Null until it has answered. */
export function useMyWatches(): MyWatches | null {
  const [mine, setMine] = useState<MyWatches | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/alerts/watchlist", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { items?: WatchedCard[] } | null) => {
        if (!live || !Array.isArray(d?.items)) return;
        const rows = d.items.map(watchRow).sort((a, b) => a.gap - b.gap);
        setMine({ total: rows.length, items: rows.map((x) => x.row) });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return mine;
}
interface WatchedCard {
  id: string;
  market: string;
  lastPriceCents: number | null;
  targetCents: number | null;
  card: { slug: string; name: string; variant: string | null };
}
function watchRow(w: WatchedCard) {
  const market: Country = isCountry(w.market) ? w.market : "US";
  const now = w.lastPriceCents;
  const hit = now != null && w.targetCents != null && now <= w.targetCents;
  const gap = hit ? -1 : now != null && w.targetCents ? now / w.targetCents - 1 : Infinity;
  const note = now == null ? "No price yet" : hit ? "At your price" : w.targetCents ? `Your price ${money(w.targetCents, market)}` : null;
  return { gap, row: { key: w.id, name: w.card.variant ? `${w.card.name} (${w.card.variant})` : w.card.name, href: `/card/${w.card.slug}`, price: now == null ? null : money(now, market), note, hit } };
}
export function signOut(): void {
  void fetch("/api/auth/logout", { method: "POST" })
    .catch(() => null)
    .finally(() => location.reload());
}

export function useCanBuy(): boolean {
  return true;
}
export function track(event: string, props: Record<string, string | number | boolean>): void {
  trackEvent(event, props);
}
/** A press on something that leads to the plans, with the surface it came from (lib/nudge-surface.ts). */
export function planClick(surface: string): void {
  // The shared files' own prefixes, in the words lib/nudge-surface.ts accepts.
  firePlanClick(surface.replace(/^(?:line|premium-board):/, "nudge:").slice(0, 38));
}

async function post(url: string, body: unknown): Promise<{ url?: string; error?: string }> {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
    return r.ok ? { url: d.url } : { error: d.error ?? "That didn't work. Try again." };
  } catch {
    return { error: "Network error. Try again." };
  }
}
const follow = (d: { url?: string; error?: string }): string | null => {
  if (d.url) location.href = d.url;
  return d.url ? null : (d.error ?? "That didn't work. Try again.");
};
/** A Plus member (a plan no longer sold) changes plan on the card above, never with a second subscription. */
async function plusMember(): Promise<string | null> {
  return (await fetchMe()).tier === "plus" ? "You're on Plus. Upgrade it in Your subscription, at the top of this page." : null;
}

/** Opens Stripe for Silver or Gold. Returns an error to show, or null when the browser is on its way. */
export async function startPlan(tier: "silver" | "gold", interval: "month" | "year", state: PlanState): Promise<string | null> {
  const key = tier === "gold" ? "gold" : "premium";
  const plan = intervalPlan(interval);
  if (!state.signedIn) {
    trackEvent("premium_signin_step", { tier: key, plan, source: "premium-page" });
    location.href = premiumStartHref({ tier: key, plan, src: "premium-page" });
    return null;
  }
  const no = await plusMember();
  if (no) return no;
  firePlanClick("premium-page");
  dfn1Checkout();
  trackEvent("premium_checkout_started", { plan, tier: key, source: "premium-page" });
  return follow(await post("/api/premium/checkout", { tier: key, interval, surface: recallPremiumSurface() }));
}

export async function startDiamond(interval: "month" | "year", storeName: string, storeUrl: string, state: PlanState): Promise<string | null> {
  if (!state.signedIn) {
    location.href = `/login?next=${encodeURIComponent("/premium?plan=diamond")}`;
    return null;
  }
  trackEvent("premium_checkout_started", { plan: intervalPlan(interval), tier: "diamond", source: "premium-page" });
  return follow(await post("/api/premium/checkout", { tier: "diamond", interval, storeName, storeUrl, surface: recallPremiumSurface() }));
}

export async function buyPass(kind: string, state: PlanState): Promise<string | null> {
  trackEvent("premium_pass_click", { pass: kind, signed_in: state.signedIn });
  if (!state.signedIn) {
    location.href = `/login?src=premium_pass&next=${encodeURIComponent("/premium#passes")}`;
    return null;
  }
  return follow(await post("/api/premium/pass", { pass: kind }));
}

async function change(url: string, body: unknown): Promise<string | null> {
  const d = await post(url, body);
  if (d.error) return d.error;
  invalidateMe();
  location.reload();
  return null;
}
/** Silver to Gold on the same subscription. */
export const upgradeToGold = () => change("/api/premium/upgrade", { to: "gold" });
/** Gold to Silver on the same subscription: the unused part comes off the next bill (lib/plan-change.ts). */
export const downgradeToSilver = () => change("/api/premium/downgrade", {});
/** Turn renewal back on. Nothing is charged now. */
export const keepPlan = () => change("/api/premium/resume", { from: new URLSearchParams(location.search).get("keep") === "1" ? "email" : "card" });
export const switchToAnnual = () => change("/api/premium/switch-to-annual", {});
export const openBilling = async () => follow(await post("/api/premium/portal", {}));
