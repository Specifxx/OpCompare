"use client";
import { POPUPS_ON } from "@/lib/traffic-gate";
// OP Compare's takeover pop-up (owner, 2026-12-16: "apply the optimal recommendation to all our other sites too", "All sites should
// have popups"; "opcompare has TCGPlayer and eBay"). The rules are lib/takeover-kit.ts, shared with the other sites. Each browser
// gets TCGplayer or eBay, 50/50, kept.
//   • TCGplayer arm: the side rails' sealed products (/api/rail-sealed, most popular first), US$ shown ≈ in the visitor's currency;
//     Impact sub id oc-<page>-tcgplayer_takeover.
//   • eBay arm: a tagged eBay search on the visitor's own eBay for each of those products (no eBay call of ours, no price claimed);
//     EPN customid takeover_<market>.
import { useCountry } from "./CountryProvider";
import { NoPopupsForPremium } from "./NoPopupsForPremium";
import { TakeoverKit, type KitConfig, type KitTile } from "./TakeoverKit";
import { firePlanClick } from "@/lib/nudge-surface";
import { POPUP_UPSELL_SURFACE } from "@/lib/popup-upsell";
import { CORE_QUIET } from "@/lib/core-quiet";
import { affiliateUrl, ebaySearchUrl, impactUrl } from "@/lib/affiliate";
import { adPriceFromUsd } from "@/lib/fx";
import type { Country } from "@/lib/country";
import type { RailSealed } from "@/lib/rail-sealed";
import { casesFirst } from "@/lib/sealed-tier";
import type { KitStore } from "@/lib/takeover-kit";

// Off since 19 Dec 2026 (owner: "Tone it down"; the pop-up retention read found weak tile clicks here). Kit k3.
export const SITE_TAKEOVER_ON = (false) && POPUPS_ON; // traffic gate (owner, 19 Dec 2026)

let pool: Promise<RailSealed[]> | null = null;
function loadPool(): Promise<RailSealed[]> {
  pool ??= fetch("/api/rail-sealed?k=takeover")
    .then((r) => (r.ok ? r.json() : []))
    .then((d: unknown) => (Array.isArray(d) ? (d as RailSealed[]) : []))
    .catch(() => []);
  return pool;
}

export function opTakeoverTiles(items: readonly RailSealed[], store: KitStore, country: Country, path: string): KitTile[] {
  // Boxes, cases and collections, cases first (owner, 2026-12-18; lib/sealed-tier.ts).
  return casesFirst(items.filter((s) => s.imageUrl && s.tcgplayerUrl))
    .slice(0, 12)
    .map((s) =>
      store === "tcgplayer"
        ? { key: String(s.id), href: affiliateUrl(s.tcgplayerUrl, "tcgplayer_takeover", path), image: s.imageUrl, name: s.name, price: adPriceFromUsd(s.marketUsd, country) }
        : { key: String(s.id), href: ebaySearchUrl(country, s.name, `takeover_${country.toLowerCase()}`), image: s.imageUrl, name: s.name, price: null },
    );
}

function OpTakeover() {
  const { country } = useCountry();
  const cfg: KitConfig = {
    on: SITE_TAKEOVER_ON,
    quiet: CORE_QUIET,
    // TCGplayer only from 19 Dec 2026 (owner, 18 Dec: "the pop-up ads should be more focused around TCG player"). Takeover tags
    // 12-18 Dec across the network: TCGplayer tiles A$191.56 (14 orders) against eBay tiles A$29.98 (4); clicks per browser shown
    // 16-18 Dec: Rift 3.5% against 1.4%, OP 3.2% against 2.6%. The 10% holdout stays; a browser that kept "ebay" is dealt again.
    stores: ["tcgplayer"],
    holdout: 0,
    siteName: "OP Compare",
    what: "sealed One Piece",
    converted: country !== "US",
    allHref: (s) =>
      s === "ebay"
        ? ebaySearchUrl(country, "One Piece card game booster box", `takeover_${country.toLowerCase()}`)
        : impactUrl("https://www.tcgplayer.com/search/one-piece-card-game/product?productLineName=one-piece-card-game&view=grid&ProductTypeName=Sealed+Products", "oc-takeover-tcgplayer_all"),
    // OP Compare's Premium is its own (it covers this site only), so the line says so (owner, 2026-12-17); the surface rides into checkout.
    premium: { href: "/premium", text: "Get Premium to remove pop-up ads", onClick: () => firePlanClick(POPUP_UPSELL_SURFACE) },
  };
  return <TakeoverKit cfg={cfg} load={(s, path) => loadPool().then((d) => opTakeoverTiles(d, s, country, path))} />;
}

/** Never for Premium members (owner, 2026-12-13). */
export function SiteTakeover() {
  return (
    <NoPopupsForPremium>
      <OpTakeover />
    </NoPopupsForPremium>
  );
}
