"use client";
// The smart ad test's three formats (lib/smart-ads.ts has the rules and the read). Browser only: the server HTML holds an empty
// slot whose height html[data-oa] reserves before first paint (globals.css "The smart ad test"), so nothing moves when it draws.
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { affiliateSubId, affiliateUrl, ebaySearchUrl, outboundRel } from "@/lib/affiliate";
import type { Country } from "@/lib/country";
import { adPriceFromUsd } from "@/lib/fx";
import { claimPromptSlot, promptSlotHolder } from "@/lib/prompt-slot";
import { visitorBusy, watchTyping } from "@/lib/visitor-busy";
import { AD_SETS_KEY, barDue, barItem, fitTiles, parseAdSets, pickTiles, smartArm, withAdSet, type AdContext, type AdItem, type AdTile, type SmartAdIndex, type SmartArm } from "@/lib/smart-ads";
import { boughtThisVisit, smartOnce } from "@/lib/smart-ads-track";
import { useCountry } from "./CountryProvider";

let inflight: Promise<SmartAdIndex | null> | null = null;
function loadIndex(): Promise<SmartAdIndex | null> {
  inflight ??= fetch("/api/smart-ads")
    .then((r) => (r.ok ? (r.json() as Promise<SmartAdIndex>) : null))
    .catch(() => null);
  return inflight;
}

function readSets(): number[] {
  try {
    return parseAdSets(localStorage.getItem(AD_SETS_KEY));
  } catch {
    return [];
  }
}

function rememberSet(setId: number | null | undefined): void {
  if (!setId) return;
  try {
    localStorage.setItem(AD_SETS_KEY, JSON.stringify(withAdSet(readSets(), setId)));
  } catch {
    /* storage refused: nothing tailored */
  }
}

// The "bar" format is OFF (owner, 2026-12-22: "I want all the intrusive stuff removed"): a bar that slides up over the foot of the
// screen on its own is the kind of interruption visitors asked us to stop. Its arm now sees nothing, like "hold"; read op-bar as no change.
export const SMART_BAR_ON: boolean = false;

/** The layout's beacon: the visit's "seen", once, on whatever page it starts. Renders nothing. */
export function SmartAdsBeacon() {
  useEffect(() => {
    if (location.pathname.startsWith("/admin")) return;
    smartOnce("seen");
  }, []);
  return null;
}

/**
 * The page's slot. Card and sealed pages pass their set and this product; the home page passes kind "home". In every arm it
 * remembers the set this browser looked at (for "picks"); only the visitor's own arm draws.
 */
export function SmartAds({ ctx }: { ctx: AdContext }) {
  const [arm, setArm] = useState<SmartArm | null>(null);
  const [idx, setIdx] = useState<SmartAdIndex | null>(null);
  const [seen, setSeen] = useState<number[]>([]);
  useEffect(() => {
    // Read the interest BEFORE adding this page's own set, so "picks" never just echoes the page you are on.
    setSeen(readSets().filter((s) => s !== ctx.setId));
    rememberSet(ctx.setId);
    const a = smartArm();
    setArm(a);
    // "fit" has nothing to fit on the home page: no index is asked for and no height is reserved there (globals.css).
    if ((a === "fit" && ctx.kind !== "home") || a === "picks" || a === "bar") {
      let live = true;
      loadIndex().then((i) => live && setIdx(i));
      return () => {
        live = false;
      };
    }
  }, [ctx.setId, ctx.kind]);
  if ((arm === "fit" && ctx.kind !== "home") || arm === "picks") return <InlineSlot arm={arm} ctx={ctx} idx={idx} seen={seen} />;
  if (arm === "bar" && idx && SMART_BAR_ON) return <DealBar ctx={ctx} idx={idx} seen={seen} />;
  // Every other case: the empty reserve (CSS sizes it only for the inline arms).
  return <div className="oa-slot" data-k={ctx.kind} aria-hidden="true" />;
}

function pageOf(ctx: AdContext): string {
  return ctx.kind;
}

function InlineSlot({ arm, ctx, idx, seen }: { arm: "fit" | "picks"; ctx: AdContext; idx: SmartAdIndex | null; seen: number[] }) {
  const { country } = useCountry();
  const picks = idx && arm === "picks" ? pickTiles(ctx, idx, seen) : null;
  const tiles = idx ? (arm === "fit" ? fitTiles(ctx, idx) : picks?.tiles ?? null) : undefined;
  const drawn = !!tiles?.length;
  useEffect(() => {
    if (drawn) smartOnce("shown");
  }, [drawn]);
  // Still loading: keep the reserve. Nothing to show (no set data, "fit" on the home page): give the space back.
  if (tiles === undefined) return <div className="oa-slot" data-k={ctx.kind} aria-hidden="true" />;
  if (!tiles) return null;
  const title = arm === "fit" ? (ctx.kind === "card" ? "Goes with this card" : "Cards worth pulling from this set") : picks?.tailored ? "Picked for you" : "Popular with One Piece buyers";
  const sub = arm === "picks" && picks?.tailored ? "From the sets you looked at" : "TCGplayer market prices";
  return (
    <aside data-ad-placement={`smart-${arm}`} aria-label={`Ad: ${title}`} className="oa-slot oa-drawn card-surface p-3 sm:p-4">
      <div className="mb-2 flex items-baseline gap-2">
        <span className="text-[10px] leading-3 text-slate-500">Ad</span>
        <h2 className="min-w-0 flex-1 truncate text-sm font-bold tracking-tight text-white">{title}</h2>
        <span className="hidden shrink-0 text-[11px] text-slate-400 sm:inline">{sub}</span>
      </div>
      <ul role="list" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {tiles.map((t, i) => (
          <Tile key={t.item.k} t={t} arm={arm} page={pageOf(ctx)} country={country as Country} eager={i < 2} />
        ))}
      </ul>
    </aside>
  );
}

function Tile({ t, arm, page, country, eager }: { t: AdTile; arm: SmartArm; page: string; country: Country; eager: boolean }) {
  const surface = `smart_${arm}`;
  const tcg = affiliateUrl(t.item.tcg, surface, `/${page}`);
  const ebay = ebaySearchUrl(country, t.item.q, affiliateSubId(surface, page));
  const price = adPriceFromUsd(t.item.usd, country);
  return (
    <li className="flex min-w-0 flex-col rounded-md border border-ink-700 p-2 hover:border-slate-500">
      {/* The "why" and the price each take the tile's whole width: beside a 64px picture on a phone both were cut off ("PULL IT YOU…",
          a US$2,728.89 running out of the tile; measured 2026-12-11). Every line has one fixed height, so the reserve is one number. */}
      <a href={tcg} target="_blank" rel={outboundRel()} data-retailer="tcgplayer_smart" data-page={page} data-surface={surface} aria-label={`${t.item.name}, ${price} on TCGplayer (ad)`} className="group flex min-w-0 flex-col">
        <span className="block h-4 truncate text-[11px] leading-4 text-slate-400">{t.why}</span>
        <span className="mt-1 flex min-w-0 items-center gap-2">
          <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded bg-ink-950">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.item.img} alt={t.item.name} width={48} height={48} loading={eager ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-contain p-0.5" />
          </span>
          <span className="line-clamp-2 min-h-[2rem] min-w-0 flex-1 text-xs font-semibold leading-4 text-slate-200 group-hover:text-white">{t.item.name}</span>
        </span>
        <span className="num mt-1 block h-5 truncate text-sm font-bold leading-5 text-white">
          {price} <span className="text-[10px] font-normal text-slate-400">TCGplayer</span>
        </span>
      </a>
      <a href={ebay} target="_blank" rel={outboundRel()} data-retailer="ebay_smart" data-page={page} data-surface={surface} className="mt-1 h-4 self-start text-[11px] font-semibold leading-4 text-slate-300 underline-offset-2 hover:text-white hover:underline">
        Search eBay →
      </a>
    </li>
  );
}

const PHONE_MAX = 1023;
const BAR_SHOWN = "oc-ads-bar";
function barShownThisVisit(): boolean {
  try {
    return sessionStorage.getItem(BAR_SHOWN) === "1";
  } catch {
    return true;
  }
}

function DealBar({ ctx, idx, seen }: { ctx: AdContext; idx: SmartAdIndex; seen: number[] }) {
  const { country } = useCountry();
  const path = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [closed, setClosed] = useState(false);
  const item = barItem(ctx, idx, seen);
  const t0 = useRef(Date.now());
  useEffect(() => {
    if (!item || closed || open) return;
    // A phone's card page keeps its own buy bar at the foot of the screen (CardStickyBuyBar): the deal bar stays away there.
    if (ctx.kind === "card" && window.matchMedia(`(max-width: ${PHONE_MAX}px)`).matches) return;
    if (promptSlotHolder() && promptSlotHolder() !== "smart-bar") return;
    // Once a visit: a bar that opened on an earlier page of this visit does not come back.
    if (barShownThisVisit()) return;
    watchTyping();
    let boardSeen = false;
    const board = document.getElementById(ctx.kind === "card" ? "price-comparison" : "prices");
    const check = () => {
      const r = board?.getBoundingClientRect();
      if (r && r.top < window.innerHeight && r.bottom > 0) boardSeen = true;
      const due = barDue({
        boardSeen,
        boardAbove: !!r && r.bottom < 0,
        homeHalf: ctx.kind === "home" && window.scrollY > (document.documentElement.scrollHeight - window.innerHeight) / 2,
        ms: Date.now() - t0.current,
        bought: boughtThisVisit(),
        busy: visitorBusy(),
        slotFree: promptSlotHolder() == null || promptSlotHolder() === "smart-bar",
      });
      if (due && claimPromptSlot("smart-bar")) setOpen(true);
    };
    window.addEventListener("scroll", check, { passive: true });
    const tick = window.setInterval(check, 2000);
    check();
    return () => {
      window.removeEventListener("scroll", check);
      window.clearInterval(tick);
    };
  }, [item, closed, open, ctx.kind, path]);
  useEffect(() => {
    if (!open) return;
    smartOnce("shown");
    try {
      sessionStorage.setItem(BAR_SHOWN, "1");
    } catch {
      /* refused: the prompt slot still holds the visit */
    }
  }, [open]);
  if (!item || !open || closed) return null;
  const page = pageOf(ctx);
  const tcg = affiliateUrl(item.tcg, "smart_bar", `/${page}`);
  const ebay = ebaySearchUrl(country as Country, item.q, affiliateSubId("smart_bar", page));
  const price = adPriceFromUsd(item.usd, country);
  return (
    <aside data-ad-placement="smart-bar" aria-label="Ad: today's price on TCGplayer and eBay" className="oa-bar">
      <div className="oa-bar-in card-surface">
        <span className="text-[10px] leading-3 text-slate-500">Ad</span>
        <span className="relative block h-10 w-10 shrink-0 overflow-hidden rounded bg-ink-950">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.img} alt={item.name} width={40} height={40} className="absolute inset-0 h-full w-full object-contain p-0.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs font-semibold text-slate-200">{item.name}</span>
          <span className="num block truncate text-sm font-bold text-white">
            {price} <span className="text-[10px] font-normal text-slate-400">TCGplayer market</span>
          </span>
        </span>
        <a href={tcg} target="_blank" rel={outboundRel()} data-retailer="tcgplayer_smart" data-page={page} data-surface="smart_bar" className="btn-ghost shrink-0 px-3 py-1.5 text-xs">
          TCGplayer
        </a>
        <a href={ebay} target="_blank" rel={outboundRel()} data-retailer="ebay_smart" data-page={page} data-surface="smart_bar" className="btn-ghost shrink-0 px-3 py-1.5 text-xs max-sm:hidden">
          eBay
        </a>
        <button type="button" onClick={() => setClosed(true)} aria-label="Close this ad" className="shrink-0 rounded p-1.5 text-slate-400 hover:bg-ink-800 hover:text-white">
          ✕
        </button>
      </div>
    </aside>
  );
}

export type { AdItem };
