"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useCountry } from "@/components/CountryProvider";
import { SealedTile } from "@/components/SealedTile";
import { hb1Once } from "@/lib/home-box-test";
import type { SealedShelfItem } from "./HomeSealedShelf";
import type { Country } from "@/lib/country";

/**
 * hb1's box shelf (lib/home-box-test.ts): booster boxes and cases, pre-orders first, then sets newest first. In the server HTML for
 * everyone and shown to every visitor since 2026-12-18 (no coin). It counts the home visit and the visitor's first move to another page.
 */
export function HomeBoxFirst({ items, lockCountry }: { items: SealedShelfItem[]; lockCountry?: Country }) {
  // A region home (/au, /uk...) shows its own market; "/" follows the visitor's.
  const visitor = useCountry().country;
  const country = lockCountry ?? visitor;
  useEffect(() => {
    hb1Once("seen");
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link) return;
      try {
        const u = new URL(link.href, location.href);
        if (u.host === location.host && u.pathname !== location.pathname) hb1Once("nav");
      } catch {
        return;
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  if (items.length === 0) return null;
  return (
    <section className="hb-slot" aria-labelledby="home-boxes">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="home-boxes" className="text-xl font-extrabold text-white">Cases and booster boxes, newest first</h2>
          <p className="text-sm text-slate-400">Pre-orders and the newest sets first. Open one to compare every store.</p>
        </div>
        <Link href="/sealed" className="text-sm font-semibold text-brand-300 hover:underline">All sealed prices →</Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {items.map(({ s, setCode }) => (
          <SealedTile key={s.id} s={s} country={country} setCode={setCode} />
        ))}
      </div>
      <p className="mt-3 text-sm text-slate-400">
        After singles? The most popular cards are just below, or{" "}
        <Link href="/browse" className="font-semibold text-brand-300 hover:underline">browse every card →</Link>
      </p>
    </section>
  );
}
