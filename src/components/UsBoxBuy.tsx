"use client";

import { useEffect, useState } from "react";
import { track } from "@vercel/analytics";
import { outboundRel } from "@/lib/affiliate";

// The US buy-row A/B, OP's half (RiftCompare's lib/us-row.ts, 2026-11-30; DECISIONS.md "US buy row, 50/50 from 3 Dec").
// The pre-order page's "Cheapest box at a store" tile names a price and a store but had no button. For US visitors only
// (the page passes a row only when its market is the US), arm "row" adds a Buy button to that store under the price; arm
// "off" shows the tile as before. 50/50 in localStorage `us-row`, nothing before 3 Dec 00:00 UTC. Events of its own, since
// buy_click is near Vercel's 16-property cap: us_row_seen {arm, page} and us_row_click {arm, page} (any outbound click on the
// page by an exposed visitor). Keep: always render the button; drop: delete this component.
export const US_ROW_KEY = "us-row";
export const US_ROW_START = Date.UTC(2026, 11, 3, 0, 0, 0);

function arm(): "row" | "off" {
  try {
    const had = localStorage.getItem(US_ROW_KEY);
    if (had === "row" || had === "off") return had;
    const a = Math.random() < 0.5 ? "row" : "off";
    localStorage.setItem(US_ROW_KEY, a);
    return a;
  } catch {
    return "off";
  }
}

export function UsBoxBuy({ href, retailer, label, page }: { href: string; retailer: string; label: string; page: string }) {
  const [a, setA] = useState<"row" | "off" | null>(null);
  useEffect(() => {
    if (Date.now() < US_ROW_START) return;
    const got = arm();
    setA(got);
    track("us_row_seen", { arm: got, page: "preorder" });
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link) return;
      try {
        if (new URL(link.href, location.href).host === location.host) return;
      } catch {
        return;
      }
      track("us_row_click", { arm: got, page: "preorder" });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  if (a !== "row") return null;
  return (
    <dd className="mt-2">
      <a
        href={href}
        target="_blank"
        rel={outboundRel()}
        data-retailer={retailer}
        data-page={page}
        data-surface="us_row"
        className="btn-buy w-full justify-center text-sm"
        aria-label={`Buy at ${label}`}
      >
        Buy →
      </a>
    </dd>
  );
}
