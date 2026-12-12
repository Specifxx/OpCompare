"use client";

import { useEffect, useState } from "react";
import { OPEN_PASSES, PASSES, type PassKind } from "@/lib/premium-pass";
import { trackEvent } from "@/lib/analytics";

// One-off Premium passes on /premium (owner, 2026-12-11; lib/premium-pass.ts): Day, Week and Month, charged once, never
// renewed. Shown to everyone not on a subscription (PremiumPlans decides); a signed-out visitor signs in first and comes back.
function usePassBuy(signedIn: boolean, back: string) {
  const [busy, setBusy] = useState<PassKind | null>(null);
  const [note, setNote] = useState("");
  async function buy(kind: PassKind) {
    trackEvent("premium_pass_click", { pass: kind, signed_in: signedIn });
    if (!signedIn) {
      location.href = `/login?next=${encodeURIComponent(back)}&src=premium_pass`;
      return;
    }
    setBusy(kind);
    setNote("");
    try {
      const r = await fetch("/api/premium/pass", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pass: kind }) });
      const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
      if (j.url) {
        location.href = j.url;
        return;
      }
      setNote(j.error ?? "Checkout could not start. Please try again.");
    } catch {
      setNote("Checkout could not start. Please try again.");
    }
    setBusy(null);
  }
  return { busy, note, buy };
}

const SPAN: Record<string, string> = { day: "24 hours", week: "7 days", month: "30 days" };

/**
 * The passes as stacked rows (owner, 2026-12-11: "another tab here that says one off passes"; the side-by-side cards squashed
 * the price into the name): name and length left, one button carrying the price right. Used by the plan cards' "One-off
 * pass" tab and by a pass holder's "Add more time".
 */
export function PassRows({ signedIn, back = "/premium?tab=passes" }: { signedIn: boolean; back?: string }) {
  const { busy, note, buy } = usePassBuy(signedIn, back);
  return (
    <div data-pass-rows>
      <ul className="space-y-2">
        {OPEN_PASSES.map((k) => {
          const p = PASSES[k];
          return (
            <li key={k} className="flex items-center justify-between gap-3 rounded-xl border border-ink-700 bg-ink-900 px-4 py-3">
              <span className="min-w-0">
                <span className="block font-semibold text-white">{p.title}</span>
                <span className="block text-xs text-slate-400">{SPAN[k]}</span>
              </span>
              <button type="button" className="btn-primary shrink-0 px-4 py-2 text-sm" disabled={busy !== null} onClick={() => buy(k)} aria-label={`${p.cta}, ${p.label}`}>
                {busy === k ? "Opening…" : p.label}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-slate-400">Every Premium feature for that time. Charged once, never renews, nothing to cancel.{signedIn ? "" : " You sign in first, then pay with Stripe."}</p>
      {note && (
        <p className="mt-2 text-sm text-rose-400" role="alert">
          {note}
        </p>
      )}
    </div>
  );
}

export function PremiumPasses({ signedIn, heading = "Rather not subscribe? Buy a pass" }: { signedIn: boolean; heading?: string }) {
  return (
    <section id="passes" aria-label="One-off Premium passes" className="mx-auto mt-8 max-w-md scroll-mt-24" data-premium-passes>
      <h2 className="text-center text-lg font-bold text-white">{heading}</h2>
      <div className="mt-3">
        <PassRows signedIn={signedIn} back="/premium#passes" />
      </div>
    </section>
  );
}

/** "ends in 5 h 12 min": a pass's time left, updated each minute. */
export function PassTimeLeft({ until }: { until: string | null }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  if (now === null || !until) return null;
  const left = Date.parse(until) - now;
  if (!(left > 0)) return <>ended</>;
  const d = Math.floor(left / 86_400_000);
  const h = Math.floor((left % 86_400_000) / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  return <>ends in {d > 0 ? `${d} d ${h} h` : h > 0 ? `${h} h ${m} min` : `${Math.max(1, m)} min`}</>;
}

/** Back from a pass's Checkout (?pass=1): the webhook adds the time within seconds; wait a moment and load the page again. */
export function PassReturn() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(location.search).get("pass") !== "1") return;
    setShow(true);
    const t = setTimeout(() => location.replace("/premium"), 4000);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <p className="mx-auto mt-4 max-w-md rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-center text-sm font-semibold text-emerald-300" role="status">
      Payment received ✓ Adding your Premium time…
    </p>
  );
}
