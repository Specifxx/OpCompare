import { LaunchGallery } from "@/components/launch-gallery/LaunchGallery";
import { COLORS } from "@/lib/constants";
import type { RevealGalleryData } from "@/lib/reveal-gallery";

const SWATCHES = Object.fromEntries(Object.entries(COLORS).map(([k, v]) => [k, v.hex]));

/** Every card of a set shown so far, full width above its card-list post. */
export function RevealGallery({ gallery }: { gallery: RevealGalleryData }) {
  const { code, cards, pictures } = gallery;
  return (
    <section id="gallery" className="wide not-prose mt-10 scroll-mt-24">
      <h2 className="text-[22px] font-extrabold leading-tight text-white sm:text-2xl">{code} card gallery: {cards.length} cards shown so far</h2>
      <p className="mb-5 mt-2 max-w-[65ch] text-[15px] leading-relaxed text-slate-300">
        Tap a card for its full text and where it was shown.
        {pictures < cards.length ? " A card without a clean picture yet is drawn from its own words; the picture takes its place once one is published." : ""}
      </p>
      <LaunchGallery cards={cards} swatches={SWATCHES} colourLabel="Colour" altSuffix={`One Piece ${code} card`} givenLabel="Rarest first" kindLabel="All rarities" />
    </section>
  );
}
