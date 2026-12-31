// A set's pull pools and our community-estimate rates, in the shape the shared pack opener and its "Edit values" sheet read
// (components/rip). The simulator and the Box EV calculator build the SAME source (same id), so a visitor's own odds follow them
// from one to the other. Money is in the visitor's currency: card prices are TCGplayer's US market converted at our rate, never rounded
// here, so the sheet's average is the calculator's.

import { derivedRates, POOL_LABEL, POOL_ORDER, type PoolKey } from "./box-ev";
import { USD_TO } from "./fx";
import { cardImage } from "./images";
import { packSlots } from "./pack-sim";
import type { RipCard, RipSource } from "@/components/rip/kit";

/** Wrapper colours, one pair per set in turn. Our own design: never Bandai's art. */
const LOOKS: [string, string][] = [
  ["#b3202c", "#f2b84b"], ["#0f5f8c", "#f0d27a"], ["#5a2d91", "#e98fb4"], ["#0d6b57", "#f2c14e"], ["#8a3b12", "#ffd08a"], ["#1f3a8a", "#e8505b"],
];

export interface OpRipSet {
  code: string;
  name: string;
  packs: number;
  /** Per pool, every card (the calculator sends prices alone). */
  pools: Partial<Record<PoolKey, readonly { id?: number; name?: string; usdCents: number | null; hasImage?: boolean }[]>>;
  /** The box price in `currency`, or null. */
  priceCents: number | null;
  currency: string;
}

export function opSource(set: OpRipSet): RipSource {
  const fx = USD_TO[set.currency] ?? 1;
  const card = (c: { id?: number; name?: string; usdCents: number | null; hasImage?: boolean }, i: number): RipCard => ({
    id: String(c.id ?? i),
    name: c.name ?? "",
    cents: (c.usdCents ?? 0) * fx,
    img: c.id && c.hasImage ? cardImage.tile(c.id) : null,
    imgLg: c.id && c.hasImage ? cardImage.large(c.id) : null,
  });
  const keys = POOL_ORDER.filter((k) => set.pools[k]?.length);
  const n = Number(set.code.replace(/\D/g, "")) || 0;
  return {
    id: `op:${set.code}:${set.currency}`,
    game: "One Piece",
    set: set.name,
    look: LOOKS[n % LOOKS.length]!,
    brand: { back: ["OP", "Compare"], site: "opcompare.app" },
    pools: Object.fromEntries(keys.map((k) => [k, { label: POOL_LABEL[k], foil: !["Common", "Uncommon", "Leader"].includes(k), cards: set.pools[k]!.map(card) }])),
    slots: packSlots(derivedRates({ counts: new Map(keys.map((k) => [k, set.pools[k]!.length])), packs: set.packs })),
    products: [{ key: "box", name: "Booster box", unit: "box", packs: set.packs, price: set.priceCents }],
    // The Box EV calculator counts every card, so the simulator does too.
    floor: 0,
  };
}
