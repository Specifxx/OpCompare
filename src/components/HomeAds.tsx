"use client";
// The home page's ads (owner, 2026-12-28: "move the ad positions to the very, very top … right under the hero", "ads in the hero ... that
// actually look really really cool"). This site's half: which products, which links. HomeAdsKit.tsx and home-ads.css draw them, the SAME
// files on RiftCompare, DexCompare and MTG Compare: copy a change across, never fork it.
//   HeroAd    inside the hero: a TCGplayer and an eBay display case either side of the headline on a wide screen, one slim strip below it.
//   BrowseAds right under the hero: "Browse One Piece on TCGplayer" beside "Live One Piece listings on eBay", real boxes, real prices.
// Browser only: the server draws an empty place of the same height, so no server text and no layout shift. Products from
// /api/home-picks (CDN-held; no eBay call), chosen in lib/home-ads.ts. Links are tagged, rel sponsored, labelled Ad.
// Placements: tcg_hero / hero_<market>, tcg_browse / browse_<market>. Shown to everyone (owner, 2026-12-02). Never Amazon.
import { useEffect, useMemo, useState } from "react";
import { affiliateUrl, ebayAffiliateUrl, ebaySearchUrl, outboundRel } from "@/lib/affiliate";
import type { Country } from "@/lib/country";
import { adPriceUsd } from "@/lib/fx";
import { homeAdTiles, type HomePick, type HomePicks } from "@/lib/home-ads";
import { loadHomePicks } from "@/lib/home-picks-client";
import { ADS_ON } from "@/lib/traffic-gate";
import { useCountry } from "./CountryProvider";
import { BrowseAdsView, HeroAdView, type AdLink, type AdTile } from "./HomeAdsKit";
import { TCG_SEARCH, fmt } from "./PhoneDockAds";

const GAME = "One Piece";
type Where = "hero" | "browse";

function useHomeAds() {
  const { country } = useCountry();
  const [picks, setPicks] = useState<{ of: Country; data: HomePicks } | null>(null);
  useEffect(() => {
    let live = true;
    loadHomePicks(country).then((data) => live && setPicks({ of: country, data }));
    return () => {
      live = false;
    };
  }, [country]);
  return { country, tiles: picks?.of === country ? homeAdTiles(picks.data) : null };
}

const placement = (shop: "tcg" | "ebay", where: Where, country: Country) => (shop === "tcg" ? `tcg_${where}` : `${where}_${country.toLowerCase()}`);
const tile = (p: HomePick, shop: "tcg" | "ebay", country: Country, where: Where): AdTile => ({
  key: p.key,
  name: p.name,
  img: p.imageUrl,
  href: shop === "tcg" ? affiliateUrl(p.url, placement(shop, where, country), "/") : ebayAffiliateUrl(p.url, placement(shop, where, country)),
  price: shop === "tcg" ? adPriceUsd(p.priceCents) : fmt(p.priceCents, p.currency),
});

/** The kit's link: a tagged anchor whose data-* the buy-click listener reads. `slugs` names the product behind each address. */
const linkFor = (where: Where, slugs: Map<string, string>): AdLink =>
  function A({ shop, href, className, label, children }) {
    return (
      <a href={href} target="_blank" rel={outboundRel()} data-retailer={`${shop === "tcg" ? "tcgplayer" : "ebay"}_${where}`} data-page="home" data-card={slugs.get(href)} data-surface={where === "hero" ? "home_hero_ad" : "home_browse_ads"} className={className} aria-label={label}>
        {children}
      </a>
    );
  };
const slugsOf = (tiles: (AdTile | null)[]) => new Map(tiles.flatMap((t) => (t ? [[t.href, t.key] as const] : [])));

function HeroAdOn() {
  const { country, tiles } = useHomeAds();
  const tcg = tiles?.hero.tcg ? tile(tiles.hero.tcg, "tcg", country, "hero") : null;
  const ebay = tiles?.hero.ebay ? tile(tiles.hero.ebay, "ebay", country, "hero") : null;
  // The link is a component: it must keep its identity between renders.
  const A = useMemo(() => linkFor("hero", slugsOf([tcg, ebay])), [tcg?.href, ebay?.href]); // eslint-disable-line react-hooks/exhaustive-deps
  return <HeroAdView tcg={tcg} ebay={ebay} A={A} />;
}

function BrowseAdsOn() {
  const { country, tiles } = useHomeAds();
  const tcg = tiles?.browse.tcg.map((p) => tile(p, "tcg", country, "browse")) ?? [];
  const ebay = tiles?.browse.ebay.map((p) => tile(p, "ebay", country, "browse")) ?? [];
  const A = useMemo(() => linkFor("browse", slugsOf([...tcg, ...ebay])), [country, tiles != null]); // eslint-disable-line react-hooks/exhaustive-deps
  // The place holds its height until the picks are in.
  if (!tiles) return <div className="ha-browse" />;
  return (
    <BrowseAdsView
      A={A}
      tcg={{
        title: `Browse ${GAME} on TCGplayer`,
        sub: country === "US" ? "Market prices today" : "Prices in US$",
        cta: "Shop TCGplayer",
        href: affiliateUrl(TCG_SEARCH, placement("tcg", "browse", country), "/"),
        tiles: tcg,
      }}
      ebay={{
        title: `Live ${GAME} listings on eBay`,
        sub: "Buy It Now prices",
        cta: "Shop eBay",
        href: ebaySearchUrl(country, "One Piece card game booster box", placement("ebay", "browse", country)),
        tiles: ebay,
      }}
    />
  );
}

export const HeroAd = () => (ADS_ON ? <HeroAdOn /> : null);
export const BrowseAds = () => (ADS_ON ? <BrowseAdsOn /> : null);
