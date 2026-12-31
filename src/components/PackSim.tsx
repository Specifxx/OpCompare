"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { formatMoney } from "@/lib/format-currency";
import { currencyOf } from "@/lib/country";
import { trackEvent } from "@/lib/analytics";
import { useCountry } from "@/components/CountryProvider";
import { Rip } from "@/components/rip/Rip";
import { opSource } from "@/lib/rip-source";
import type { SimPools } from "@/lib/pack-sim";
import type { BoxEvOffer } from "@/components/BoxEvCalculator";

// Pack opening simulator. The opening itself (the box on the counter, the pack you tear, the cards you turn, the Edit values sheet) is
// components/rip, the same files on every card site; this turns the set into what it reads. Packs are dealt from the set's real card pool at
// the Box EV calculator's community-estimate rates, or at the visitor's own once they edit them.

export interface PackSimProps {
  sets: { code: string; slug: string; name: string }[];
  set: { code: string; slug: string; name: string; packs: number; pools: SimPools; offers: Partial<Record<string, BoxEvOffer>> };
}

export function PackSim({ sets, set }: PackSimProps) {
  const router = useRouter();
  const { country } = useCountry();
  const currency = currencyOf(country);
  const offer = set.offers[country] ?? null;
  const src = useMemo(
    () => opSource({ code: set.code, name: set.name, packs: set.packs, pools: set.pools, priceCents: offer?.priceCents ?? null, currency }),
    [set, offer, currency],
  );
  const slugs = useMemo(() => new Map(Object.values(set.pools).flatMap((p) => p!.map((c) => [String(c.id), c.slug] as const))), [set.pools]);

  useEffect(() => { trackEvent("pack_sim_open", { set_id: set.code }); }, [set.code]);

  return (
    <div className="space-y-4">
      <label className="mx-auto block max-w-md">
        <span className="mb-1 block text-xs font-medium text-slate-400">Set</span>
        <select value={set.slug} onChange={(e) => router.push(`/tools/pack-sim/${e.target.value}`)} className="input">
          {sets.map((s) => (
            <option key={s.slug} value={s.slug}>{s.code} · {s.name}</option>
          ))}
        </select>
      </label>

      <Rip
        key={src.id}
        src={src}
        money={(cents) => formatMoney(cents, currency)}
        sign={formatMoney(0, currency).replace(/[\d.,]+/, "")}
        source="Ours are community estimates, set low: Bandai publishes no pull rates."
        cardLink={(c) => ({ href: `/card/${slugs.get(c.id) ?? ""}` })}
        boxLink={() => (offer ? { href: `/sealed/${offer.boxSlug}` } : null)}
        onEvent={(name, props) => trackEvent(`pack_sim_${name}`, { set_id: set.code, ...props })}
      />

      {/* The real thing: every store's price for the box in the visitor's market. */}
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4">
        <p className="text-sm text-slate-300">
          {offer ? (
            <>Want to open a real one? {set.code} booster boxes start from <span className="num font-bold text-white">{formatMoney(offer.priceCents, currency)}</span>.</>
          ) : (
            <>Want to open a real one? Compare {set.code} booster box prices across every store we track.</>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          {offer ? (
            <Link href={`/sealed/${offer.boxSlug}`} className="btn-primary text-sm">Compare box prices</Link>
          ) : (
            <Link href="/sealed" className="btn-ghost text-sm">Compare box prices</Link>
          )}
          <Link href={`/sets/${set.slug}`} className="btn-ghost text-sm">Buy the singles</Link>
        </div>
      </div>
    </div>
  );
}
