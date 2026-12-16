"use client";
// AI-assistant referrals (DECISIONS.md, 2026-11-17): once per session, a visit from ChatGPT, Perplexity, Claude, Gemini,
// Copilot and the like (referrer, or ChatGPT's utm_source=chatgpt.com) is sent as the custom event "ai_referral"
// (assistant, landing path). Low volume by nature. Nothing is stored beyond sessionStorage.
import { useEffect } from "react";
import { track } from "@vercel/analytics";
import { trackEvent } from "@/lib/analytics";
import { aiSourceOf } from "@/lib/ai-referral";

// Also to Vercel Web Analytics (2026-12-16): RiftCompare's audit reads AI landing pages from Vercel's ai_referral events
// (`aiPages`), and OP sent this event to GA only, so OP showed none against 32 ChatGPT visitors a week. Vercel Analytics
// mounts behind the consent gate a render later and `track()` drops an event before `window.va` exists, so wait for it
// (up to 15 s), as ReturnBeacon does; a visitor who never allows analytics is never counted.
function sendToVercel(props: Record<string, string>, tries = 0): void {
  if (typeof (window as unknown as { va?: unknown }).va === "function") {
    track("ai_referral", props);
    return;
  }
  if (tries < 30) window.setTimeout(() => sendToVercel(props, tries + 1), 500);
}

export function AiReferralTracker() {
  useEffect(() => {
    try {
      if (sessionStorage.getItem("ai_source")) return;
      const src = aiSourceOf(document.referrer, new URLSearchParams(location.search).get("utm_source"));
      if (!src) return;
      sessionStorage.setItem("ai_source", src);
      const props = { assistant: src, page: location.pathname.slice(0, 80) };
      trackEvent("ai_referral", props);
      sendToVercel(props);
    } catch {}
  }, []);
  return null;
}
