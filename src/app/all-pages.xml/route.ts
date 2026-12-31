import { allPages } from "@/lib/all-pages";

// Every address, for IndexNow (scripts/indexnow-submit.ts: Bing, and so Copilot, DuckDuckGo and Yahoo). Google is given /sitemap.xml, the
// short list, and is never told of this one (lib/google-core.ts, 2026-12-31).
export const revalidate = 86400;

export async function GET(): Promise<Response> {
  const urls = (await allPages()).map((e) => `<url><loc>${e.url.replace(/&/g, "&amp;")}</loc></url>`).join("\n");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "X-Robots-Tag": "noindex" },
  });
}
