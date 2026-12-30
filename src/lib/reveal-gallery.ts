import type { LaunchCard } from "@/components/launch-gallery/LaunchGallery";
import { PRINTINGS, rarityLabel } from "./constants";
import type { CardLite, Catalog } from "./data";
import { cardImage } from "./images";
import { REVEALS } from "./reveals";

// A set's cards as the launch gallery draws them: the catalogue's own rows (so a picture appears the day TCGplayer has one), Bandai's post
// for each, and the cards shown in public that TCGplayer has not listed yet. Pure: tests/reveal-gallery.test.ts.

export interface RevealGalleryData {
  code: string;
  cards: LaunchCard[];
  pictures: number;
}

const key = (code: string) => code.replace(/[^a-z0-9]/gi, "").toUpperCase();
const RANK = ["SEC", "L", "SR", "R", "UC", "C"];
const rank = (r: string | null) => (RANK.indexOf(r ?? "") + 1 || RANK.length + 1);
/** Six cards make a gallery; fewer is an empty page with a filter on it. */
const MIN_CARDS = 6;

const stats = (c: CardLite) =>
  [
    c.cost != null ? `Cost ${c.cost}` : null,
    c.life != null ? `Life ${c.life}` : null,
    c.power != null ? `Power ${c.power}` : null,
    c.counter ? `Counter +${c.counter}` : null,
  ].filter(Boolean);

/** Cards of a set shown in public that TCGplayer has not listed yet. */
export const notListedYet = (code: string, cards: readonly CardLite[]) => {
  const listed = new Set(cards.map((c) => c.number));
  return (REVEALS[key(code)]?.extra ?? []).filter((x) => !listed.has(x.number));
};

export function revealGallery(code: string, cat: Catalog, text: Record<string, { effect: string; types: string }>): RevealGalleryData | null {
  const set = cat.sets.find((s) => key(s.code) === key(code));
  const own = set ? cat.cards.filter((c) => c.setId === set.id && c.printing !== "don" && c.number) : [];
  const shown = REVEALS[key(code)];
  const rows = [
    ...own.map((c) => {
      const post = c.printing === "standard" ? shown?.posts[c.number!.split("-")[1]] : undefined;
      const t = text[c.number!];
      const card: LaunchCard = {
        id: String(c.id),
        name: c.name,
        number: c.number!,
        line: [c.printing === "standard" ? rarityLabel(c.rarity) : (c.variant ?? PRINTINGS[c.printing]?.label), c.cardType === "Leader" ? null : c.cardType, ...stats(c), t?.types].filter(Boolean).join(" · "),
        // TCGplayer breaks lines in the middle of a sentence; a new line starts only at an effect's own [tag].
        text: t?.effect.replace(/\s*\n(?!\[)/g, " ") || undefined,
        colours: c.colors,
        kind: c.printing === "standard" ? rarityLabel(c.rarity) : (PRINTINGS[c.printing]?.label ?? undefined),
        ...(c.hasImage ? { img: cardImage.large(c.id), credit: post ? shown!.shownBy : "Card image: TCGplayer" } : { credit: post ? shown!.shownBy : "Listed by TCGplayer" }),
        ...(post ? { creditUrl: post } : {}),
        href: `/card/${c.slug}`,
        hrefLabel: "Card page and prices",
      };
      return { card, rank: rank(c.rarity) + (c.printing === "standard" ? 0.5 : 0) };
    }),
    ...notListedYet(code, own).map((x) => ({
        card: {
          id: x.number.toLowerCase(),
          name: x.name,
          number: x.number,
          line: x.rarity ? rarityLabel(x.rarity) : undefined,
          colours: x.colors,
          kind: x.rarity ? rarityLabel(x.rarity) : undefined,
          note: "Named in public; its text is not published in English yet.",
          credit: x.shownBy,
          creditUrl: x.url,
        } satisfies LaunchCard,
        rank: rank(x.rarity) + 0.5,
      })),
  ];
  if (rows.length < MIN_CARDS) return null;
  rows.sort((a, b) => a.rank - b.rank || (a.card.number ?? "").localeCompare(b.card.number ?? "") || a.card.id.localeCompare(b.card.id));
  return { code: key(code), cards: rows.map((r) => r.card), pictures: rows.filter((r) => "img" in r.card).length };
}
