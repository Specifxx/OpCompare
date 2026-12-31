// "See what's moving before you buy" (owner, 2026-12-28; components/home/HomeMoving.tsx): the home page's one section of moving prices,
// boards of real products. Pure: the page hands in the Gold tools' first rows (getHomePeek), its cached top deals and the sealed
// catalogue, and nothing here reads a file. What a visitor without a plan reads is what it was: two rows of a Gold tool (PremiumPeek),
// every price drop and climb; the savings list stays behind its server gate, so only its real count is here.
import { pickCases } from "./case-buy";
import type { SealedLite } from "./data";
import type { Country } from "./country";
import { money } from "./format";
import type { ToolId, ToolView } from "./gold-tools";
import { cardImage } from "./images";
import { headline } from "./price";
import type { HomeDeal, TopDeals } from "./top-deals";

export const MOVING_ROWS = 4;
/** A board with fewer real products than this is not drawn. */
export const MOVING_MIN = 3;

export type MovingId = "cases" | "boxes" | "movers" | "vanishing-stock" | "price-gaps" | "floor-finder" | "savings" | "drops" | "climbs";
export interface MovingRow {
  key: string;
  title: string;
  sub: string | null;
  /** /card/<slug> or /sealed/<slug>. */
  href: string;
  img: string | null;
  price: string;
  /** What moved, in two or three words: "+34%", "8 → 5 stores", "43% under typical". */
  badge: string;
  tone: "up" | "down" | "warn" | "good" | "plain";
}
export interface MovingBoard {
  id: MovingId;
  label: string;
  line: string;
  /** The plan that shows every row, and how many are readable without it; null = free. */
  plan: "gold" | null;
  free: number;
  all: { href: string; text: string };
  rows: MovingRow[];
}
type Meta = Omit<MovingBoard, "rows">;

/** The Gold boards say what the tool compares; the badge is the figure the tool itself shows. */
const GOLD: Partial<Record<ToolId, { meta: Meta; row: (cells: string[]) => Pick<MovingRow, "price" | "badge" | "tone"> }>> = {
  movers: {
    meta: { id: "movers", label: "Movers", line: "Store prices up the most in the last 7 days", plan: "gold", free: 2, all: { href: "/movers", text: "All movers" } },
    row: ([now, week]) => ({ price: now, badge: week, tone: "up" }),
  },
  "vanishing-stock": {
    meta: { id: "vanishing-stock", label: "Vanishing stock", line: "Selling out across stores in the last 14 days", plan: "gold", free: 2, all: { href: "/premium/vanishing-stock", text: "Open Vanishing Stock" } },
    row: ([stores, , now]) => ({ price: now, badge: `${stores} stores`, tone: "warn" }),
  },
  "price-gaps": {
    meta: { id: "price-gaps", label: "Price gaps", line: "One store far below all the others", plan: "gold", free: 2, all: { href: "/premium/price-gaps", text: "Open Price Gaps" } },
    row: ([now, , under]) => ({ price: now, badge: `${under} under typical`, tone: "good" }),
  },
  "floor-finder": {
    meta: { id: "floor-finder", label: "At their lowest", line: "At or near the lowest price we have seen", plan: "gold", free: 2, all: { href: "/premium/floor-finder", text: "Open Floor Finder" } },
    row: ([now, , high]) => ({ price: now, badge: `Was ${high}`, tone: "good" }),
  },
};
const GOLD_ORDER = ["movers", "vanishing-stock", "price-gaps", "floor-finder"] as const;

const dealRow = (d: HomeDeal, country: Country, tone: MovingRow["tone"]): MovingRow => ({
  key: d.slug,
  title: d.variant ? `${d.title} (${d.variant})` : d.title,
  sub: d.subtitle,
  href: `/card/${d.slug}`,
  img: d.hasImage ? cardImage.thumb(d.id) : null,
  price: `${d.approx ? "≈ " : ""}${money(d.priceCents, country)}`,
  badge: d.badge,
  tone,
});

/** A Silver member's own board, drawn in their browser from /api/top-deals/savings (the tier is checked there). */
export function savingsBoard(savings: HomeDeal[], country: Country): MovingBoard | null {
  const rows = savings.slice(0, MOVING_ROWS).map((d) => dealRow(d, country, "good"));
  return rows.length < MOVING_MIN
    ? null
    : { id: "savings", label: "Biggest savings", line: "Below the TCGplayer market price", plan: null, free: Infinity, all: { href: "/tools/deal-finder", text: "All deals" }, rows };
}

const BOX_KINDS = ["Booster Box", "Booster Case", "Display", "Display Case"];
/** Boxes and cases whose TCGplayer market price moved most this week. Over 50% in a week is one odd sale, not the market. */
export function movingBoxes(sealed: readonly SealedLite[], country: Country): MovingRow[] {
  return sealed
    .filter((s) => BOX_KINDS.includes(s.kind) && !s.presale && s.imageUrl && s.change7d != null && Math.abs(s.change7d) >= 1 && Math.abs(s.change7d) <= 50 && headline(s, country).cents != null)
    .sort((a, b) => Math.abs(b.change7d!) - Math.abs(a.change7d!) || a.id - b.id)
    .slice(0, MOVING_ROWS)
    .map((s) => {
      const h = headline(s, country);
      return {
        key: s.slug, title: s.name, sub: s.kind, href: `/sealed/${s.slug}`, img: s.imageUrl!.replace("_in_1000x1000", "_400w"),
        price: `${h.kind === "reference" ? "≈ " : ""}${money(h.cents!, country)}`,
        badge: `${s.change7d! > 0 ? "+" : "−"}${Math.abs(s.change7d!).toFixed(1)}%`, tone: s.change7d! > 0 ? "up" : "down",
      };
    });
}

/** Sealed cases to buy (owner, 2026-12-31: "a big push for big ticket items worth $600+ like cases"), the US$600 ones first. */
export function movingCases(sealed: readonly SealedLite[], country: Country): MovingRow[] {
  return pickCases(sealed.filter((s) => s.imageUrl && headline(s, country).cents != null), MOVING_ROWS).map((s) => {
    const h = headline(s, country), n = s.stores[country];
    return {
      key: s.slug, title: s.name, sub: s.kind, href: `/sealed/${s.slug}`, img: s.imageUrl!.replace("_in_1000x1000", "_400w"),
      price: `${h.kind === "reference" ? "≈ " : ""}${money(h.cents!, country)}`, badge: n > 0 ? `${n} ${n === 1 ? "store" : "stores"}` : "On TCGplayer", tone: "plain",
    };
  });
}

export function movingBoards(gold: { id: ToolId; view: ToolView }[] | undefined, deals: TopDeals | undefined, sealed: readonly SealedLite[], country: Country): MovingBoard[] {
  const out: MovingBoard[] = [
    { id: "cases", label: "Cases", line: "Sealed cases, and how many stores have them", plan: null, free: Infinity, all: { href: "/sealed?kind=Booster+Case", text: "All booster cases" }, rows: movingCases(sealed, country) },
    { id: "boxes", label: "Boxes", line: "Boxes and cases: TCGplayer's price over 7 days", plan: null, free: Infinity, all: { href: "/sealed?kind=Booster+Box", text: "All booster boxes" }, rows: movingBoxes(sealed, country) },
  ];
  for (const id of GOLD_ORDER) {
    const g = GOLD[id]!;
    const view = gold?.find((x) => x.id === id)?.view;
    const rows = (view?.rows ?? []).filter((r) => r.href).slice(0, MOVING_ROWS)
      .map((r) => ({ key: r.key, title: r.title, sub: r.sub === r.title ? null : r.sub, href: r.href!, img: r.img?.replace("_200w", "_400w") ?? null, ...g.row(r.cells.map((c) => c.v)) }));
    out.push({ ...g.meta, rows });
  }
  const drops = (deals?.drops ?? []).slice(0, MOVING_ROWS).map((d) => dealRow(d, country, "down"));
  out.push({ id: "drops", label: "Price drops", line: "Biggest 7-day falls in TCGplayer's market price", plan: null, free: Infinity, all: { href: "/movers", text: "All price drops" }, rows: drops });
  const climbs = (deals?.rising ?? []).slice(0, MOVING_ROWS).map((d) => dealRow(d, country, "up"));
  out.push({ id: "climbs", label: "Climbing cards", line: "Biggest 7-day rises in TCGplayer's market price", plan: null, free: Infinity, all: { href: "/movers", text: "All climbing cards" }, rows: climbs });
  return out.filter((b) => b.rows.length >= MOVING_MIN);
}

/** Which board stands in the middle for how far the section has travelled up the window: 0 as it comes into view, 1 as it leaves. */
export function boardAt(progress: number, count: number): number {
  return Math.max(0, Math.min(count - 1, Math.floor(progress * count)));
}
