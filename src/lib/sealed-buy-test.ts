// The sealed page buy button test (owner's earnings review, 2026-12-08: OP turned 668 buy clicks into A$10, and the sealed page's one
// coloured button was "Watch this product" where DexCompare puts a large buy button). Two arms, 50/50 per browser:
//   "watch" today's header: the Watch button is the primary action, no buy button above the board.
//   "buy"   a large buy button for the market's best price (components/SealedBuyHero.tsx) and, when that store pays nothing, the
//           cheapest eBay or TCGplayer row beside it at its real price with "+N%" and a small "Ad" tag (never called the cheapest);
//           Watch shrinks to the heart icon. The board below is unchanged.
// The arm is chosen BEFORE first paint by SEALED_BUY_BOOT (an inline script in the page), which sets <html data-sb="…">; CSS in
// globals.css shows one block, so nothing moves (CLS 0). No script, no storage, or before the start: "watch".
// Counted through ONE event, `sealed_buy` {k}: "<arm>:seen" once a visit on a sealed page, then "<arm>:paid" / "<arm>:store" on that
// visit's first buy click of each kind on a sealed page (outside the quick view). Read 28 Dec 2026 (two weeks after the 14 Dec
// release): paid clickers per 100 seen visits and buy clickers per 100, per arm; watch taps from Vercel's watch events as the guard.
// Kept "buy" (28 Dec 2026): the boot script always sets it. Drop it: delete this file, SealedBuyHero and the boot script.
import { track } from "@vercel/analytics";
import { trackWhenReady } from "./track-ready";

export const SEALED_BUY_KEY = "sealed-buy";
export const SEALED_BUY_START = Date.parse("2026-12-08T00:00:00Z");
const SEEN = "sealed-buy-seen";

export type SealedBuyArm = "watch" | "buy";

/** Runs inline before the header paints: toss the coin once per browser, then mark <html data-sb>. */
// Read 28 Dec 2026: "buy" won on paid clicks (3.7% → 12.2% of sealed visits, p 0.024), so every visitor gets it now: the boot
// script always sets "buy" (and stores it, so an old "watch" browser moves too). The events keep counting "buy:*" as a guard.
export const SEALED_BUY_BOOT = `(function(){try{var a="buy";try{localStorage.setItem(${JSON.stringify(SEALED_BUY_KEY)},a);}catch(e){}document.documentElement.setAttribute("data-sb",a);}catch(e){}})();`;

/** This visitor's arm as the boot script set it; null before the start, with no storage, or off a browser. */
export function sealedBuyArm(): SealedBuyArm | null {
  if (typeof document === "undefined") return null;
  const a = document.documentElement.getAttribute("data-sb");
  return a === "watch" || a === "buy" ? a : null;
}

/** A sealed page was drawn: count the visit once. */
export function sealedBuySeen(): void {
  const arm = sealedBuyArm();
  if (!arm) return;
  // Sent when Vercel Analytics exists (lib/track-ready.ts): sent on mount it was dropped before Analytics mounted (2026-12-11).
  once(SEEN, () => trackWhenReady("sealed_buy", { k: `${arm}:seen` }));
}

/** A buy click (ConsentGatedAnalytics' listener): the visit's first paid and first store click on a sealed page, never in the quick view. */
export function sealedBuyClick(a: Element, paid: boolean): void {
  if (a.closest('[role="dialog"]')) return;
  try {
    if (!location.pathname.startsWith("/sealed/") || !sessionStorage.getItem(SEEN)) return;
    const arm = sealedBuyArm();
    if (!arm) return;
    const kind = paid ? "paid" : "store";
    once(`${SEEN}-${kind}`, () => track("sealed_buy", { k: `${arm}:${kind}` }));
  } catch {
    return;
  }
}

function once(key: string, send: () => void): void {
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    return;
  }
  send();
}
