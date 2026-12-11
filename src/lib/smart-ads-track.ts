// The smart ad test's counting (lib/smart-ads.ts): one `op_ads` event, k = "<arm>:<stage>", each stage at most once a visit
// (sessionStorage). Browser only; storage refused or no arm: nothing is sent. Never throws.
import { SMART_ADS_EVENT, smartArm } from "./smart-ads";
import { trackWhenReady } from "./track-ready";

export type SmartStage = "seen" | "shown" | "ad" | "paid" | "buy";

export function smartOnce(stage: SmartStage): void {
  const arm = smartArm();
  if (!arm) return;
  const key = `oc-ads-${stage}`;
  try {
    if (sessionStorage.getItem(key)) return;
    // A click before the visit's "seen" went out (an instant click) still counts its seen first, so no goal outruns its exposure.
    if (stage !== "seen" && !sessionStorage.getItem("oc-ads-seen")) smartOnce("seen");
    sessionStorage.setItem(key, "1");
  } catch {
    return;
  }
  trackWhenReady(SMART_ADS_EVENT, { k: `${arm}:${stage}` });
}

/** ConsentGatedAnalytics' buy-click listener: the visit's first paid and first buy click, and the first click on the format. */
export function smartAdsClick(a: Element, paid: boolean): void {
  if (!smartArm()) return;
  if ((a.getAttribute("data-surface") ?? "").startsWith("smart_")) smartOnce("ad");
  if (paid) smartOnce("paid");
  smartOnce("buy");
}

/** True once this visit made any buy click (the bar then stays away). */
export function boughtThisVisit(): boolean {
  try {
    return sessionStorage.getItem("oc-ads-buy") === "1";
  } catch {
    return true;
  }
}
