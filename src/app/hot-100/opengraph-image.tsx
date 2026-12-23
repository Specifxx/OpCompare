import { hotOg } from "@/lib/og/images";

// /hot-100's own share image (2026-12-22): the top five cards of the chart, with their art.
export const runtime = "nodejs";
export const revalidate = 86400;
export const alt = "The top five cards of the One Piece Hot 100 on OP Compare, with their price and this week's rise";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return hotOg();
}
