import { blogOg } from "@/lib/og/images";

// A guide's share image: the same composition as a post's (its title beside its
// three hero cards), through the one loader-and-draw function.
export const runtime = "nodejs";
export const revalidate = 86400;
// Drawn on its first request, never at build, then served from the ISR cache for
// a day (lib/og/respond.ts). Without this EMPTY list Next 14 treats a [slug]
// route as dynamic and draws the image on every request, whatever `revalidate` says.
export function generateStaticParams() {
  return [];
}
export const alt = "OP Compare guide: the guide title and its featured One Piece cards";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image({ params }: { params: { slug: string } }) {
  return blogOg(params.slug);
}
