"use client";

import SealedQuickLink from "@/components/SealedQuickLink";
import { useCountry } from "@/components/CountryProvider";
import { money } from "@/lib/format";
import type { HeroBox } from "@/lib/hero-cards";
import { headline } from "@/lib/price";

/**
 * The hero's five real boxes (owner, 2026-12-28: "cards are falling down and shifting and blurring in and out"): the ones buyers here open
 * most, fallen into place across the whole screen, each a link to its price page with the price in the visitor's market. Boxes, not single
 * cards: TCGplayer's One Piece card photos are stamped SAMPLE. All of the motion is CSS (globals.css, `show:start`); this is a client
 * component only for the price's market.
 */
export function HeroCards({ boxes }: { boxes: HeroBox[] }) {
  const { country } = useCountry();
  if (boxes.length < 3) return null;
  const mid = (boxes.length - 1) / 2;
  return (
    <ul className="show-hand" aria-label="Most popular boxes today">
      {boxes.map((s, n) => {
        const h = headline(s, country);
        return (
          <li key={s.id} style={{ "--i": n - mid, "--a": Math.abs(n - mid) } as React.CSSProperties}>
            <SealedQuickLink slug={s.slug} className="show-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.imageUrl!.replace("_in_1000x1000", "_400w")} alt={`${s.name} One Piece sealed product`} width={240} height={240} decoding="async" />
              <span className="show-name">{s.name}</span>
              <span className="show-price num">{h.kind === "none" ? "Compare" : `${h.kind === "reference" ? "≈ " : ""}${money(h.cents, country)}`}</span>
              {h.kind === "listing" && h.stores > 0 && (
                <span className="show-stores">
                  {h.stores > 1 && <span>lowest of </span>}
                  {h.stores} {h.stores === 1 ? "store" : "stores"}
                </span>
              )}
            </SealedQuickLink>
          </li>
        );
      })}
    </ul>
  );
}
