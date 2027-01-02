// What one of every card in a One Piece set costs (the guide "what a complete set costs", 2027-01-02). A card is a NUMBER (OP13-001), not a
// printing: each number counts once, at its cheapest printing's TCGplayer market price, so an alternate art never stands in for a card
// the plain print covers. Only numbers that belong to the set count: packs also hold reprints that carry another set's number.
// "Playset" is what a deck may hold: four of each card, one of each Leader.
import type { CardLite, Catalog, SetLite } from "./data";

export interface SetCost {
  set: SetLite;
  numbers: number;
  one: number;
  playset: number;
  /** One of every printing in the set, alternate arts included. */
  master: number;
  /** Share of `one` its five dearest cards make up, 0 to 1. */
  top5: number;
  top: CardLite;
}
const MIN_NUMBERS = 50;
const squash = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Released booster and Extra Booster sets, cheapest to finish first. US dollars, cents. */
export function setCosts(cat: Pick<Catalog, "cards" | "sets">, now = Date.now()): SetCost[] {
  const bySet = new Map<number, CardLite[]>();
  for (const c of cat.cards) {
    if (c.printing === "don" || c.printing === "promo" || !c.number || !c.marketUsd) continue;
    bySet.set(c.setId, [...(bySet.get(c.setId) ?? []), c]);
  }
  return cat.sets
    .filter((s) => (s.kind === "booster" || s.kind === "extra") && s.releasedOn && Date.parse(s.releasedOn) <= now)
    .flatMap((set): SetCost[] => {
      // "OP15-EB04" is two sets' numbers in one box. Whole codes only: a promo number, P-107, is no number of OP17.
      const codes = new Set(set.code.split(/(?<=\d)-/).map(squash));
      const cards = bySet.get(set.id) ?? [];
      const low = new Map<string, CardLite>();
      for (const c of cards) {
        const own = codes.has(squash(c.number!.split("-")[0]));
        const was = low.get(c.number!);
        if (own && (!was || c.marketUsd! < was.marketUsd!)) low.set(c.number!, c);
      }
      const list = [...low.values()].sort((a, b) => b.marketUsd! - a.marketUsd!);
      if (list.length < MIN_NUMBERS) return [];
      const sum = (xs: CardLite[], n: (c: CardLite) => number = () => 1) => xs.reduce((t, c) => t + c.marketUsd! * n(c), 0);
      const one = sum(list);
      return [{ set, numbers: list.length, one, playset: sum(list, (c) => (c.cardType === "Leader" ? 1 : 4)), master: sum(cards), top5: sum(list.slice(0, 5)) / one, top: list[0] }];
    })
    .sort((a, b) => a.one - b.one);
}
