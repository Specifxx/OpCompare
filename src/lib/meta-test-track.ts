// op-meta's counting (lib/meta-decks.ts, the guard test): one `op_meta` event, k = "<arm>:<stage>", each stage at most once a visit
// (sessionStorage). "seen" on /decks and /deck in both arms; "buy" / "paid" the visit's first buy / paid click anywhere after it;
// "cart" the visit's first whole-deck TCGplayer cart. Browser only; no arm or storage refused: nothing is sent. Never throws.
import { META_TEST_EVENT } from "./meta-decks";
import { trackWhenReady } from "./track-ready";

export type MetaArm = "on" | "off";
export type MetaStage = "seen" | "buy" | "paid" | "cart";

export function metaArm(): MetaArm | null {
  if (typeof document === "undefined") return null;
  const a = document.documentElement.getAttribute("data-om");
  return a === "on" || a === "off" ? a : null;
}

export function metaOnce(stage: MetaStage): void {
  const arm = metaArm();
  if (!arm) return;
  const key = `oc-meta-${stage}`;
  try {
    if (sessionStorage.getItem(key)) return;
    // A goal counts only for a visit that saw a deck page (the exposure).
    if (stage !== "seen" && !sessionStorage.getItem("oc-meta-seen")) return;
    sessionStorage.setItem(key, "1");
  } catch {
    return;
  }
  trackWhenReady(META_TEST_EVENT, { k: `${arm}:${stage}` });
}

/** ConsentGatedAnalytics' buy-click listener. */
export function metaClick(a: Element, paid: boolean): void {
  if (!metaArm()) return;
  if (a.getAttribute("data-page") === "deck_cart") metaOnce("cart");
  if (paid) metaOnce("paid");
  metaOnce("buy");
}
