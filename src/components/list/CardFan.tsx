import { CardImage } from "@/components/CardImage";
import type { CardLite } from "@/lib/data";

/** The first cards of a list, held as a hand beside its title (wide windows only). The same pictures as their tiles below, so no extra download. */
export function CardFan({ cards }: { cards: Pick<CardLite, "id" | "hasImage">[] }) {
  const hand = cards.filter((c) => c.hasImage).slice(0, 5);
  if (hand.length < 5) return null;
  return (
    <div aria-hidden className="db-fan">
      {hand.map((c) => (
        <span key={c.id}>
          <CardImage id={c.id} hasImage alt="" />
        </span>
      ))}
    </div>
  );
}
