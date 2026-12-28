"use client";
// OP Compare's tiles for "Suggested for you" (components/SuggestPanel.tsx; rules in lib/suggest-panel.ts, both the same file as on
// RiftCompare, DexCompare and MTG Compare; owner, 2026-12-28: every visitor who isn't Premium, TCGplayer and eBay together). The sealed
// products of /api/home-picks (CDN-held per market, no eBay call), the sets this visitor opened first (a card's page names its set in its
// address), never the product whose page this is. TCGplayer in US$; eBay only listings the daily pass stored, with their own price.
import { usePathname } from "next/navigation";
import { affiliateUrl, ebayAffiliateUrl, outboundRel } from "@/lib/affiliate";
import { trackEvent } from "@/lib/analytics";
import { adPriceUsd } from "@/lib/fx";
import type { HomePick } from "@/lib/home-ads";
import { loadHomePicks } from "@/lib/home-picks-client";
import { claimPromptSlot } from "@/lib/prompt-slot";
import { mixStores, suggestOrder, withoutThisPage } from "@/lib/suggest-panel";
import { POPUPS_ON } from "@/lib/traffic-gate";
import { useCountry } from "./CountryProvider";
import { NoPopupsForPremium } from "./NoPopupsForPremium";
import { fmt } from "./PhoneDockAds";
import { SuggestPanel, useSuggest } from "./SuggestPanel";

function Suggested() {
  const { country } = useCountry();
  const path = usePathname() || "/";
  const s = useSuggest(path);
  if (!s) return null;
  return (
    <SuggestPanel
      key={`${path}:${country}`}
      site="op"
      path={path}
      view={s.view}
      claim={() => claimPromptSlot("suggest")}
      load={async () => {
        const d = await loadHomePicks(country);
        // Boxes and bundles first, cases after them: whoever looks at a US$100 box is not shown a US$1,500 case first.
        const order = (rows: HomePick[]) => {
          const pool = withoutThisPage(rows.map((p) => ({ ...p, slug: p.key })), path);
          const boxes = suggestOrder(pool.filter((p) => !p.isCase), s.seen);
          return { personal: boxes.personal, items: [...boxes.items, ...suggestOrder(pool.filter((p) => p.isCase), s.seen).items] };
        };
        const tcg = order(d.tcg);
        const ebay = order(d.ebay);
        return {
          personal: tcg.personal || ebay.personal,
          items: mixStores(tcg.items, ebay.items).map((p) => ({
            key: p.key,
            store: p.store,
            href: p.store === "tcgplayer" ? affiliateUrl(p.url, "tcg_suggest", path) : ebayAffiliateUrl(p.url, `suggest_${country.toLowerCase()}`),
            image: p.imageUrl,
            name: p.name,
            price: p.store === "tcgplayer" ? adPriceUsd(p.priceCents) : fmt(p.priceCents, p.currency),
          })),
        };
      }}
      renderLink={(t, _i, className, children) => (
        <a href={t.href} target="_blank" rel={outboundRel()} data-retailer={`${t.store}_suggest`} data-card={t.key} data-surface="suggest" className={className}>
          {children}
        </a>
      )}
      onEvent={(k, v) => trackEvent("suggest", { k, v })}
    />
  );
}

/** Never for Premium members (owner, 2026-12-13): see NoPopupsForPremium. */
export function SuggestedForYou() {
  if (!POPUPS_ON) return null;
  return (
    <NoPopupsForPremium>
      <Suggested />
    </NoPopupsForPremium>
  );
}
