import { cardImage } from "@/lib/images";

/** A set's three dearest cards fanned beside its title: wide windows only, and nothing narrower downloads them. The dearest is in front. */
export function SetFan({ cards }: { cards: { id: number; name: string }[] }) {
  if (cards.length < 3) return null;
  return (
    <div className="page-fan">
      {[cards[1], cards[0], cards[2]].map((c, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={c.id} src={cardImage.tile(c.id)} alt={c.name} width={144} height={201} loading="lazy" decoding="async" style={{ "--i": i - 1 } as React.CSSProperties} />
      ))}
    </div>
  );
}
