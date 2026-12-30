import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, InShort, SectionHeader } from "@/components/ui";
import {
  CARD_TYPES,
  PRINTINGS,
  PRINTING_KEYS,
  RARITIES,
  RARITY_KEYS,
} from "@/lib/constants";
import { getCardText, getCatalog } from "@/lib/data";
import { traitHubs } from "@/lib/traits";
import { printingFacetHref, rarityFacetHref, typeFacetHref } from "@/lib/facets";
import { fixedShortDate, int, money } from "@/lib/format";
import { median } from "@/lib/selectors";
import { pageOg } from "@/lib/og/meta";

export const metadata: Metadata = {
  title: "One Piece Cards by Type, Rarity & Printing",
  description:
    "One Piece Card Game cards by rarity (Secret Rare, Super Rare, Leader…), by printing (Parallel, Manga, SP, Treasure Rare) and by card type, with typical prices.",
  alternates: { canonical: "/cards" },
  openGraph: pageOg("/cards"),
};

const PRINTING_NOTES: Record<string, string> = {
  standard: "The regular print of a card — what most decks are built from.",
  alt: "Parallel and alternate-art prints: the same card with new art, usually foil, pulled far less often.",
  manga:
    "Manga rares: art drawn from the manga's own panels, usually the scarcest pull in a set.",
  sp: "SP (special) cards: earlier sets' cards reprinted with new art in later boxes.",
  treasure:
    "Treasure Rares (TR): a special rarity in recent sets, among the scarcest pulls.",
  foil: "Special foils — Jolly Roger, Pirate, Gold and textured finishes.",
  reprint: "Reprints, mostly from the Premium Booster “The Best” sets.",
  promo:
    "Promos and event prints: tournament, release-event, pre-release and product promos.",
  don: "DON!! cards — the resource cards, collected for their art.",
};

export default async function CardsHub() {
  const [cat, text] = await Promise.all([getCatalog(), getCardText()]);
  const traits = traitHubs(text);
  const stat = (f: (c: (typeof cat.cards)[number]) => boolean) => {
    const cs = cat.cards.filter(f);
    return {
      n: cs.length,
      med: median(
        cs.map((c) => c.marketUsd).filter((v): v is number => v != null),
      ),
    };
  };
  const mid = (k: (typeof PRINTING_KEYS)[number]) => money(stat((c) => c.printing === k).med, "US");
  return (
    <div>
      <Breadcrumbs trail={[{ name: "By type & rarity" }]} />
      <h1 className="text-2xl font-extrabold text-white sm:text-3xl">
        One Piece cards by type, rarity &amp; printing
      </h1>
      <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-slate-300">
        {cat.pricesAt
          ? `The median One Piece card costs ${mid("standard")} as a standard print, ${mid("alt")} as a parallel, ${mid("sp")} as an SP and ${mid("manga")} as a Manga rare (TCGplayer market prices, ${fixedShortDate(cat.pricesAt)}). `
          : null}
        Rarity is printed on the card; printing is which version of it you have,
        and it decides the price far more.
      </p>
      <TitleAds />
      <div className="mt-6">
        <InShort>
          Medians below are TCGplayer market prices in US dollars across every
          printing in the group, so they read the same in every market.
        </InShort>
      </div>
      <section className="mt-8">
        <SectionHeader title="By printing" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PRINTING_KEYS.map((k) => {
            const s = stat((c) => c.printing === k);
            return (
              <Link
                key={k}
                href={printingFacetHref(k)}
                className="card-surface p-4 hover:border-ink-600"
              >
                <p className="flex items-center gap-2 text-lg font-bold text-white">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ background: PRINTINGS[k].dot }}
                  />
                  {PRINTINGS[k].label}
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  {PRINTING_NOTES[k]}
                </p>
                <p className="num mt-2 text-xs text-slate-500">
                  {int(s.n)} printings · median {money(s.med, "US")}
                </p>
              </Link>
            );
          })}
        </div>
      </section>
      <section className="mt-8">
        <SectionHeader title="By rarity" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {RARITY_KEYS.map((k) => {
            const s = stat((c) => c.rarity === k);
            return (
              <Link
                key={k}
                href={rarityFacetHref(k)}
                className="card-surface p-4 hover:border-ink-600"
              >
                <p className={`text-lg font-bold ${RARITIES[k].tone}`}>
                  {RARITIES[k].label}{" "}
                  <span className="text-sm text-slate-500">({k})</span>
                </p>
                <p className="num mt-2 text-xs text-slate-500">
                  {int(s.n)} printings · median {money(s.med, "US")}
                </p>
              </Link>
            );
          })}
        </div>
      </section>
      <section className="mt-8">
        <SectionHeader title="By card type" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {CARD_TYPES.map((t) => {
            const s = stat((c) => c.cardType === t);
            return (
              <Link
                key={t}
                href={typeFacetHref(t)}
                className="card-surface p-4 hover:border-ink-600"
              >
                <p className="text-lg font-bold text-white">{t}</p>
                <p className="num mt-2 text-xs text-slate-500">
                  {int(s.n)} printings · median {money(s.med, "US")}
                </p>
              </Link>
            );
          })}
        </div>
      </section>
      <section className="mt-8">
        <SectionHeader title="By crew and faction" />
        <p className="mb-3 text-sm text-slate-400">The type printed under a card&apos;s name, such as Straw Hat Crew or Navy.</p>
        <ul className="flex flex-wrap gap-2">
          {traits.slice(0, 30).map((h) => (
            <li key={h.slug}>
              <Link href={`/cards/trait/${h.slug}`} className="chip border border-ink-700 bg-ink-850 text-slate-200 hover:border-ink-600">
                {h.name} <span className="text-slate-500">{int(h.numbers.size)}</span>
              </Link>
            </li>
          ))}
          <li>
            <Link href="/cards/trait" className="chip border border-ink-700 bg-ink-850 text-brand-400 hover:border-ink-600">
              All {traits.length} types →
            </Link>
          </li>
        </ul>
      </section>
      <p className="mt-8 text-sm text-slate-400">
        Want the whole list on one page?{" "}
        <Link href="/cards/all" className="text-brand-400 hover:underline">
          Every card, A–Z
        </Link>
        .
      </p>
    </div>
  );
}
