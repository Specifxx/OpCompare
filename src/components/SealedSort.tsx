"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { SEALED_SORTS } from "@/lib/sealed-query";
import { usePlanDialog } from "@/components/PlanProvider";
import { useMe } from "@/lib/use-me";

// The /sealed sort select (RiftCompare's SealedSort), on OP's `sort` values.
export function SealedSort() {
  const router = useRouter();
  const params = useSearchParams();
  const current = params.get("sort") ?? "featured";
  // "Most under TCGplayer market" is Premium's (owner, 2026-12-03): visible with a padlock for everyone else; choosing it opens the
  // plan dialog on gate:sealed-under-market (upgrade measured per surface). Until /api/me has answered nobody sees a lock.
  const dialog = usePlanDialog();
  const { me, loaded } = useMe();
  const lockedUi = loaded && !me.tier;
  const shown = current === "under-market" && !me.tier && loaded ? "featured" : current;
  return (
    <select
      value={shown in SEALED_SORTS ? shown : "featured"}
      onChange={(e) => {
        if (e.target.value === "under-market") {
          if (!loaded) return;
          if (!me.tier) {
            if (dialog) dialog.open("gate:sealed-under-market");
            else window.location.assign("/premium");
            return;
          }
        }
        const next = new URLSearchParams(Array.from(params.entries()));
        next.delete("page");
        if (e.target.value !== "featured") next.set("sort", e.target.value);
        else next.delete("sort");
        const qs = next.toString();
        router.push(qs ? `/sealed?${qs}` : "/sealed", { scroll: false });
      }}
      className="h-11 min-w-0 max-w-[13.5rem] cursor-pointer text-ellipsis rounded-md border border-ink-700 bg-ink-900 px-3 text-sm font-medium text-slate-100 outline-none focus:border-brand-500 focus-visible:ring-1 focus-visible:ring-brand-500/50"
      aria-label="Sort sealed products"
    >
      {(Object.entries(SEALED_SORTS) as [string, string][]).map(([v, l]) => (
        <option key={v} value={v}>
          Sort: {l}{v === "under-market" && lockedUi ? " · Silver" : ""}
        </option>
      ))}
    </select>
  );
}
