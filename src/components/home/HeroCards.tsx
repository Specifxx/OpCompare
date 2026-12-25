"use client";

import CardQuickLink from "@/components/CardQuickLink";
import { useCountry } from "@/components/CountryProvider";
import { money } from "@/lib/format";
import type { HeroCard } from "@/lib/hero-cards";
import { cardImage } from "@/lib/images";
import { headline } from "@/lib/price";

/**
 * The hero's hand of cards (owner, 2026-12-25: "one massive screen … much better scroll animations"): today's most wanted cards, real scans,
 * fanned in 3D under the headline, each a link to its price page with the price in the visitor's market. The hand opens as the page
 * scrolls. All of the motion is CSS (globals.css, `show:start`); this is a client component only for the price's market.
 */
export function HeroCards({ cards }: { cards: HeroCard[] }) {
  const { country } = useCountry();
  if (cards.length < 3) return null;
  const mid = (cards.length - 1) / 2;
  return (
    <ul className="show-hand" aria-label="Most wanted cards today">
      {cards.map((c, n) => {
        const h = headline(c, country);
        return (
          <li key={c.id} style={{ "--i": n - mid, "--a": Math.abs(n - mid) } as React.CSSProperties}>
            <CardQuickLink slug={c.slug} className="show-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cardImage.tile(c.id)} alt={`${c.name}${c.number ? ` ${c.number}` : ""}`} width={300} height={419} decoding="async" />
              {h.kind !== "none" && (
                <span className="show-price num">
                  {h.kind === "reference" ? "≈ " : ""}
                  {money(h.cents, country)}
                </span>
              )}
            </CardQuickLink>
          </li>
        );
      })}
    </ul>
  );
}
