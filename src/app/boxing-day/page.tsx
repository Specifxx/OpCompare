import type { Metadata } from "next";
import { BoxingLanding } from "@/components/boxing/BoxingLanding";
import "@/components/boxing/boxing.css";
import { withLivePrices, type BoxingItem } from "@/components/boxing/types";
import { SaleSeasonPage, saleMetadata } from "@/components/SaleSeasonPage";
import content from "@/content/boxing-day.json";
import type { Country } from "@/lib/country";
import { getSealedCatalog } from "@/lib/data";
import { pageOg } from "@/lib/og/meta";

// One URL kept every year (DECISIONS.md, "Seasonal sale pages", 2026-11-02). Six hours, the floor for pages buyers act on. It opens with
// every region's Boxing Day prices beside Black Friday's (components/boxing, owner 2026-12-26), and its link picture says Boxing Day.
export const revalidate = 21600;

const ITEMS = content.items as unknown as BoxingItem[];
const PICTURE = { url: "/bd26/share.jpg", width: 1200, height: 630, type: "image/jpeg", alt: "One Piece on Boxing Day: today against Black Friday" };

export const generateMetadata = (): Metadata => ({
  ...saleMetadata("boxing-day"),
  openGraph: pageOg("/boxing-day", { images: [PICTURE] }),
  twitter: { card: "summary_large_image", images: [PICTURE] },
});

export default async function Page() {
  const bySlug = new Map((await getSealedCatalog()).map((s) => [s.slug, s]));
  return (
    <SaleSeasonPage
      slug="boxing-day"
      lead={
        <BoxingLanding
          game={content.game}
          items={withLivePrices(ITEMS, (slug, r) => {
            const cents = bySlug.get(slug)?.low[r as Country];
            return cents ? cents / 100 : null;
          })}
          poster={content.poster}
          lights={content.lights as [string, string, string]}
          href={(i) => `/sealed/${i.slug}`}
        />
      }
    />
  );
}
