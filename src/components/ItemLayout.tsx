import { PremiumLine } from "@/components/plans/PremiumLine";
import type { ReactNode } from "react";
import { RegionLine } from "@/components/RegionLine";

/**
 * The card page's and the sealed page's top (owner, 2026-12-30: "I want that structure for our item pages as well"; DECISIONS.md), in the
 * quick view's order (QuickView.tsx). Computer (from lg): the photo, the name
 * and TCGplayer's listings on the left; eBay's listings, the price history, then the price rows on the right. Narrower, one column:
 * product, eBay, TCGplayer, history, alerts, rows. No best-price box. A block that draws nothing leaves no gap.
 */
export function ItemLayout({ head, tcg, actions, ebay, history, rows }: { head: ReactNode; tcg?: ReactNode; actions?: ReactNode; ebay?: ReactNode; history?: ReactNode; rows: ReactNode }) {
  return (
    <div data-item-page="" className="flex flex-col gap-5 lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start lg:gap-8">
      <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
        <div data-item="head" className="order-1 min-w-0">{head}</div>
        <div data-item="tcg" className="order-2 min-w-0 empty:hidden">{tcg}</div>
        <div data-item="actions" className="order-5 min-w-0 empty:hidden">{actions}</div>
      </div>
      <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
        <div data-item="ebay" className="order-3 min-w-0 empty:hidden lg:order-1">{ebay}</div>
        <div data-item="history" className="order-4 min-w-0 scroll-mt-40 xl:scroll-mt-36 empty:hidden lg:order-2">{history}</div>
        <div data-item="rows" className="order-6 min-w-0">
          <RegionLine place="prices" className="mb-3" />
          {rows}
          <PremiumLine at="item" />
        </div>
      </div>
    </div>
  );
}
