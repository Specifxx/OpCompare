import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ToolByMarket } from "@/components/plans/ToolByMarket";
import { MARKETS } from "@/lib/country";
import { pageOg } from "@/lib/og/meta";
import { readGoldPreview } from "@/lib/gold-file";
import { toolById } from "@/lib/plan-tiers";
import { SITE_NAME } from "@/lib/site";

// /premium/<tool>: the Gold and Diamond tools (owner, 2026-12-25; DECISIONS.md "Bronze, Silver, Gold, Diamond"). One copy for every
// visitor, held six hours by the CDN (next.config.js): it carries the first rows of every market and the browser shows its own;
// a member's browser loads the full list. Noindex: tools, not search pages.
export const dynamic = "force-dynamic";

type Props = { params: { tool: string } };

export function generateMetadata({ params }: Props): Metadata {
  const t = toolById(params.tool);
  if (!t) return {};
  return {
    title: { absolute: `${t.name}: ${t.line} | ${SITE_NAME}` },
    description: `${t.intro} From independent stores' daily prices.`,
    robots: { index: false, follow: true },
    alternates: { canonical: `/premium/${t.id}` },
    openGraph: pageOg(`/premium/${t.id}`),
  };
}

export default async function GoldToolPage({ params }: Props) {
  const t = toolById(params.tool);
  if (!t) notFound();
  const file = await readGoldPreview();
  const views = Object.fromEntries(MARKETS.map((m) => [m, { view: file?.markets[m]?.tools[t.id] ?? null, through: file?.markets[m]?.through ?? null }]));
  return <ToolByMarket id={t.id} views={views} />;
}
