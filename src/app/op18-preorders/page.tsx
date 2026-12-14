import type { Metadata } from "next";
import { PreorderPage, preorderMetadata, type PreorderConfig } from "@/components/PreorderPage";

// /op18-preorders: the shared pre-order page (components/PreorderPage.tsx) for OP18.
export const revalidate = 21600; // six hours: Vercel cost ceiling (owner, 2026-11-02)

const CONFIG: PreorderConfig = {
  code: "OP18",
  path: "/op18-preorders",
  label: "OP18",
  fallbackName: "The Dominance of God",
  kindLine: "the next main booster set",
  explain: ["box", "case", "pack", "double"],
  title: "OP18 Booster Box Pre-Order Prices Compared",
  // Out since 20 Nov 2026: the searches are "op18 booster pack", "op-18 booster box" (2026-12-15).
  releasedTitle: "OP18 Booster Pack & Box Prices: OP-18 The Dominance of God",
  keywords: ["OP18 pre-order", "OP18 booster box price", "One Piece OP18 preorder", "The Dominance of God booster box", "cheapest OP18 booster box", "One Piece OP18 release date", "OP18 booster pack", "OP-18 booster pack", "OP-18 booster box"],
  ogTitle: "One Piece OP18 Pre-Order Prices: Compared Across Every Store",
  ogDescription: "Booster boxes, cases and packs: every tracked store's pre-order price beside TCGplayer and eBay, cheapest first.",
  eventCode: "OP18 RE",
};

export const generateMetadata = (): Promise<Metadata> => preorderMetadata(CONFIG);

export default function Op18PreordersPage() {
  return <PreorderPage cfg={CONFIG} />;
}
