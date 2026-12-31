// Pack opening simulator — RiftCompare's /games/pack-sim, for One Piece. The
// dealing, with no React and no data loading, so it can be unit-tested.
//
// Since 2026-12-31 the pack is described here as SLOTS (simSlots) and dealt by
// the shared opener (components/rip/kit.ts), which puts a visitor's own odds in.
//
// THE PACK IS THE BOX EV CALCULATOR'S PACK (lib/pack-composition.ts), and the
// odds are the SAME per-pack rates lib/box-ev.ts derivedRates() gives, so the
// simulator and the calculator never disagree about a set:
//   • 7 commons and 3 uncommons, no card twice in one pack;
//   • the rare slot: a Secret Rare at the SEC rate, a Super Rare at the SR rate,
//     otherwise a Rare (rare + SR + SEC = one rare-or-better card a pack);
//   • the extra slot: a Manga, Treasure, SP, Parallel or Leader at each one's
//     per-pack rate, rarest first, otherwise one more common.
// Bandai publishes no pull rates: every rate is a COMMUNITY ESTIMATE set LOW on
// purpose, and the page says so. A pool this set does not have (no Manga yet,
// say) never pays out; its share falls through to the next card down.

import { derivedRates, poolOf, type PoolCard, type PoolKey } from "./box-ev";
import { PACK_SLOTS } from "./pack-composition";
import type { RipSlot } from "@/components/rip/kit";

/** A card as the simulator ships it to the browser: the few fields a revealed card shows. */
export interface SimCard {
  id: number;
  slug: string;
  name: string;
  number: string | null;
  /** TCGplayer US market price (Card.marketUsd), converted in the browser. */
  usdCents: number | null;
  hasImage: boolean;
}

export type SimPools = Partial<Record<PoolKey, SimCard[]>>;

/** Group a set's cards into pull pools (promos, reprints, foils and DON!! are not pack pulls). */
export function simPools<T extends PoolCard & SimCard>(cards: readonly T[]): SimPools {
  const out: SimPools = {};
  for (const c of cards) {
    const pool = poolOf(c);
    if (!pool) continue;
    (out[pool] ??= []).push({ id: c.id, slug: c.slug, name: c.name, number: c.number, usdCents: c.usdCents, hasImage: c.hasImage });
  }
  return out;
}

/** Can a pack be dealt from these pools at all? Commons, uncommons and rares are the floor. */
export function canDeal(pools: SimPools): boolean {
  const n = (k: PoolKey) => pools[k]?.length ?? 0;
  return n("Common") >= slot("common") + 1 && n("Uncommon") >= slot("uncommon") && n("Rare") >= 1;
}

const slot = (key: string) => PACK_SLOTS.find((s) => s.key === key)?.count ?? 0;

/** The extra slot's chase pools, rarest first. */
const EXTRA_ORDER: PoolKey[] = ["Manga", "Treasure", "SP", "Parallel", "Leader"];

/** Per-pack rates for these pools, as the Box EV calculator derives them. */
export function simRates(pools: SimPools, packs: number): Record<PoolKey, number> {
  const counts = new Map<PoolKey, number>(Object.entries(pools).map(([k, v]) => [k as PoolKey, v?.length ?? 0]));
  return derivedRates({ counts, packs });
}

const cap = (left: number, w: number) => Math.min(left, Math.max(0, w));

/**
 * One pack as slots, in reveal order: commons, uncommons, the extra slot, then
 * the rare slot last (the card a pack is opened for). `rates` are derivedRates'
 * per-pack rates; each slot's own fallback (Common, Rare) takes what they leave,
 * so every slot is exactly one card.
 */
export function packSlots(rates: Record<PoolKey, number>): RipSlot[] {
  const one = (label: string, chase: PoolKey[], rest: PoolKey): RipSlot => {
    let left = 1;
    const picks = chase.flatMap((pool) => {
      const w = cap(left, rates[pool] ?? 0);
      left -= w;
      return w > 0 ? [{ pool, w }] : [];
    });
    return { label, picks: [...picks, { pool: rest, w: left }] };
  };
  return [
    ...Array.from({ length: slot("common") }, () => one("Common", [], "Common")),
    ...Array.from({ length: slot("uncommon") }, () => one("Uncommon", [], "Uncommon")),
    one("Extra card", EXTRA_ORDER, "Common"),
    one("Rare or better", ["SecretRare", "SuperRare"], "Rare"),
  ];
}
