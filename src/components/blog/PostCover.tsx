import type { CardLite } from "@/lib/data";
import { cardImage } from "@/lib/images";

// A post's thumbnail on the home page and /blog: its real card photos side by side (postPhotoCards, owner 2026-12-18: an actual
// card, never a drawn cover). Until 2026-12-22 the thumbnail was the post's whole 1200x630 share image, a ~500 KB PNG each: 3 MB of
// the desktop home page and far more on /blog. Three card scans are about 60 KB, and the title is already printed under them.
export function PostCover({ cards, title, eager = false }: { cards: Pick<CardLite, "id" | "name">[]; title: string; eager?: boolean }) {
  return (
    <span className="flex aspect-[1200/630] w-full items-center justify-center gap-[3%] overflow-hidden border-b border-ink-800 bg-ink-850 px-[6%]" data-post-cover="">
      {cards.slice(0, 3).map((c, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={c.id}
          src={cardImage.tile(c.id)}
          alt={i === 0 ? `${c.name}, from ${title}` : ""}
          width={300}
          height={419}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="h-[86%] w-auto max-w-[30%] rounded object-contain transition-transform duration-300 motion-safe:group-hover:-translate-y-1"
        />
      ))}
    </span>
  );
}
