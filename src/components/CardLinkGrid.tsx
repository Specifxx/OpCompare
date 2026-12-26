import { CardTile } from "./CardTile";
import type { Country } from "@/lib/country";
import type { CardLite, Catalog } from "@/lib/data";
import { tileCard } from "@/lib/tile-card";

// A wall of card tiles for the SEO landing pages (printing, rarity, type, trait, keyword and Leader pages): the card database's own tile
// (2026-12-25; a second, boxed one before). A plain click opens the card's QuickView where it is mounted and every tile stays a real
// /card/<slug> link for crawlers.
export function CardLinkGrid({ cards, cat, country, note }: { cards: CardLite[]; cat: Catalog; country: Country; note?: (c: CardLite) => React.ReactNode }) {
  return (
    <div className="card-wall wall-lists grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {cards.map((card, i) => (
        <CardTile key={card.id} card={tileCard(card, country)} setCode={cat.setById.get(card.setId)?.code ?? ""} country={country} priority={i < 4} note={note?.(card)} />
      ))}
    </div>
  );
}
