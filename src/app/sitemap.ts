import type { MetadataRoute } from "next";
import { allPages } from "@/lib/all-pages";

// THE SHORT LIST: the pages Google is asked to read (lib/google-core.ts, 2026-12-31). Every address is in /all-pages.xml.
export const revalidate = 86400;

export default function sitemap(): Promise<MetadataRoute.Sitemap> {
  return allPages(true);
}
