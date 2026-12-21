// f1, the store fold A/B (owner, 2026-12-17: "we want ... 80% of the buy clicks to be on eBay or TCG Player or Amazon ... we're
// giving the other ones too much room"). 3-16 Dec only 20% of OP Compare's buy clicks reached a paying row: the store rows under the
// paid rows took the rest (card quick view stores 489, sealed quick view stores 263, card page board 217). Arm "fold": a price list
// shows the paid rows, then ONLY the first store (the cheapest open one, its price, badge and button untouched: the cheapest price is
// never hidden), then "Compare N more stores", which opens the rest in place. Arm "off": today. Nothing is re-ranked or renamed.
//
// One coin per browser (localStorage `f1-arm`, 50/50), tossed by F1_BOOT in <head> before the first paint, which marks
// <html data-f1="<arm>">; globals.css folds `.f1-rest` in the fold arm, so the server HTML is one page for everyone and nothing moves.
// Outside the dates, or without storage: no mark, the control. Independent of the smart ad test's coin (oc-ads), so the two tests
// cross evenly. COUNTED through ONE event, `op_f1` {k: "<arm>:<stage>"}, each stage once a visit: "seen" (a list with stores to fold
// was drawn), "open" (the visitor opened the fold), "paid" / "buy" (the visit's first paid / any buy click after "seen"). RiftCompare's
// A/B reader line op-f1. Read from 21 Dec (sequential), end 1 Jan 2027; the winner ships as an ordinary change.
import { trackWhenReady } from "./track-ready";

export const F1_KEY = "f1-arm";
export const F1_EVENT = "op_f1";
export const F1_START = Date.parse("2026-12-18T00:00:00Z");
// ENDED before it started (owner, 2026-12-20: every store row must show, not only eBay and TCGplayer).
export const F1_END = Date.parse("2026-12-20T06:00:00Z");
export type F1Arm = "off" | "fold";

export const F1_BOOT = `(function(){try{var n=Date.now();if(n<${F1_START}||n>=${F1_END})return;var v=localStorage.getItem(${JSON.stringify(F1_KEY)});if(v!=="off"&&v!=="fold"){v=Math.random()<0.5?"off":"fold";localStorage.setItem(${JSON.stringify(F1_KEY)},v);if(localStorage.getItem(${JSON.stringify(F1_KEY)})!==v)return;}document.documentElement.setAttribute("data-f1",v);}catch(e){}})();`;

/** This visitor's arm as the boot script set it; "" outside the test or off a browser. */
export function f1Arm(): F1Arm | "" {
  if (typeof document === "undefined") return "";
  const a = document.documentElement.getAttribute("data-f1");
  return a === "off" || a === "fold" ? a : "";
}

export type F1Stage = "seen" | "open" | "paid" | "buy";

export function f1Once(stage: F1Stage): void {
  const arm = f1Arm();
  if (!arm) return;
  const key = `f1-${stage}`;
  try {
    if (sessionStorage.getItem(key)) return;
    // A goal counts only for a visit that saw a foldable list (the exposure).
    if (stage !== "seen" && !sessionStorage.getItem("f1-seen")) return;
    sessionStorage.setItem(key, "1");
  } catch {
    return;
  }
  trackWhenReady(F1_EVENT, { k: `${arm}:${stage}` });
}

/** ConsentGatedAnalytics' buy-click listener. */
export function f1Click(paid: boolean): void {
  if (!f1Arm()) return;
  if (paid) f1Once("paid");
  f1Once("buy");
}
