"use client";

import Link from "next/link";
import { useCountry } from "@/components/CountryProvider";
import { InlineAds } from "@/components/InlineAds";
import { COUNTRIES, type Country } from "@/lib/country";
import type { BoxingPush } from "@/lib/boxing-push";
import type { TopDeals } from "@/lib/top-deals";

// The Boxing Day band (owner, 2026-12-25: "boxing day deals need to be more fancy and more ads to maximise our earning potential"):
// a bold red band with the visitor's market's real count from today's Deal Finder list (cards under TCGplayer's market price), a
// link to /boxing-day, then the eBay and TCGplayer tiles, labelled Ad, read under the page "boxing-home". In the page, never over
// it: no pop-up, nothing fixed, no "was" price.

export function BoxingDayBand({ push, dealsByCountry, className = "" }: { push: BoxingPush; dealsByCountry: Record<Country, TopDeals>; className?: string }) {
  const { country } = useCountry();
  const total = dealsByCountry[country]?.savingsTotal ?? 0;
  const where = COUNTRIES[country]?.adjective ?? "US";
  return (
    <section aria-label={`${push.label} deals`} data-boxing-deals="" className={`boxing-deals ${className}`}>
      <div className="boxing-band">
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
      <div className="boxing-body">
        <InlineAds page="boxing-home" boxing />
      </div>
    </section>
  );
}
