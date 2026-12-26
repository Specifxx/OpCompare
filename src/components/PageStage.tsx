/**
 * The light behind a card or box page (owner, 2026-12-25: "change the design of like the homepage and all the other pages as well"): the
 * page's own picture, enlarged and blurred across the top, so every page takes its colour from what it is about. Decorative: hidden from
 * readers, behind the content, and it takes no space. Styles: globals.css, `show:start`.
 */
export function PageStage({ src }: { src?: string | null }) {
  if (!src) return null;
  return (
    <div className="page-stage" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" aria-hidden="true" width={320} height={447} loading="lazy" decoding="async" className="show-glow" />
    </div>
  );
}
