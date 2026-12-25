"use client";

import Link from "next/link";
import { useCountry } from "@/components/CountryProvider";
import { InlineAds } from "@/components/InlineAds";
import { COUNTRIES, type Country } from "@/lib/country";
import { pushForMarket, type BoxingPush } from "@/lib/boxing-push";
import type { TopDeals } from "@/lib/top-deals";
import { cardImage } from "@/lib/images";

// The Boxing Day band (owner, 2026-12-25: "boxing day deals need to be more fancy and more ads to maximise our earning potential"):
// a bold red band with the visitor's market's real count from today's Deal Finder list (cards under TCGplayer's market price), a
// link to /boxing-day, then the eBay and TCGplayer tiles, labelled Ad, read under the page "boxing-home". In the page, never over
// it: no pop-up, nothing fixed, no "was" price.

export function BoxingDayBand({ push: season, dealsByCountry, boxes = [], part = "all", className = "" }: { push: BoxingPush; dealsByCountry: Record<Country, TopDeals>; /** Sealed boxes with a photo: the band shows boxes first (card scans carry a SAMPLE mark). */ boxes?: { src: string; alt: string }[]; part?: "all" | "band" | "rest"; className?: string }) {
  const { country } = useCountry();
  const push = pushForMarket(season, country);
  const total = dealsByCountry[country]?.savingsTotal ?? 0;
  const where = COUNTRIES[country]?.adjective ?? "US";
  const d = dealsByCountry[country];
  // Today's deals' own card photos (hotlinked), fanned beside the words: real cards, never drawn art.
  const cardPhotos = d ? [...d.savings, ...d.drops, ...d.rising].filter((x) => x.hasImage).slice(0, 3).map((x) => ({ src: cardImage.thumb(x.id), alt: x.title })) : [];
  const photos = boxes.length >= 3 ? boxes.slice(0, 3) : cardPhotos;
  // The ad tiles alone, lower on the page, under the band at the top (owner, 2026-12-25: "it should go at the top").
  if (part === "rest")
    return (
      <div data-boxing-ads="" className={className}>
        <InlineAds page="boxing-home" boxing />
      </div>
    );
  return (
    <section aria-label={`${push.label} deals`} data-boxing-deals="" className={`boxing-deals ${className}`}>
      <div className="boxing-band">
        <div className="boxing-copy">
        <p className="boxing-kicker">
          {push.label} {push.year} · One Piece Card Game
        </p>
        {/* A <p>, not a heading: the page's h2 outline stays as it was. */}
        <p className="boxing-h">{push.label} deals</p>
        <p className="boxing-line">
          {total > 0 ? (
            <>
              <b>
                {total} {total === 1 ? "card" : "cards"}
              </b>{" "}
              at {where} stores under TCGplayer&apos;s market price today.{" "}
            </>
          ) : (
            "Every store's price in one look. "
          )}
          Compare before you spend those gift cards.
        </p>
        <Link href="/boxing-day" prefetch={false} className="boxing-cta">
          See every {push.label} deal →
        </Link>
        </div>
        {photos.length > 0 && (
          <div className="boxing-photos" aria-hidden="true">
            {photos.map((ph) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={ph.src} src={ph.src} alt={ph.alt} width={200} height={280} decoding="async" />
            ))}
          </div>
        )}
      </div>
      {part === "all" && (
        <div className="boxing-body">
          <InlineAds page="boxing-home" boxing />
        </div>
      )}
    </section>
  );
}
