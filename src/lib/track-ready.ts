// Send a Vercel custom event only once Vercel Analytics is there to take it. Analytics mounts behind the consent gate
// (ConsentGatedAnalytics), a render AFTER a page's own effects run, and `track()` silently DROPS an event while `window.va` does
// not exist yet (the 7 Dec 2026 A/B pitfall on DexCompare and MTG Compare: every on-load "seen" was lost). So wait for it, up to
// 15 s; a visitor who never allows analytics is never counted, the same as their page views. Browser only; never throws.
import { track } from "@vercel/analytics";

export function trackWhenReady(event: string, props: Record<string, string>, tries = 0): void {
  if (typeof window === "undefined") return;
  try {
    if (typeof (window as unknown as { va?: unknown }).va === "function") {
      track(event, props);
      return;
    }
  } catch {
    return;
  }
  if (tries < 30) window.setTimeout(() => trackWhenReady(event, props, tries + 1), 500);
}
