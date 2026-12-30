import type { ReactNode } from "react";
import type { Country } from "../country";
import type { Catalog, CardLite, CardTextIndex, IndexPoint, SealedLite, SiteStats } from "../data";

// Every post is built from OP Compare's own price database at request time
// (through the same cached loaders as the price pages), so a figure in a post
// always matches the card page it links to. A sentence that needs a fact prints
// only when the fact exists.
export interface PostContext {
  cat: Catalog;
  sealed: SealedLite[];
  stats: SiteStats;
  index: IndexPoint[];
  country: Country;
  /** Card types and keywords per number (getCardText). Pages only: the share images' day-old context leaves it out, so a post must cope without it. */
  text?: CardTextIndex;
}

export interface PostSection {
  id: string;
  title: string;
  body: ReactNode;
}

export interface PostBody {
  /** 3–5 short statements. The first stands under the title, so it answers the title's question; the rest are "The short version". */
  summary: ReactNode[];
  /** Opening paragraph(s), above the table of contents. */
  lede: ReactNode;
  sections: PostSection[];
  /** Up to three cards for the hero strip and share image. */
  heroCards: CardLite[];
}

export interface Post {
  slug: string;
  /** May include the current month ("… (October 2026)") — computed per render. */
  title: (ctx: Pick<PostContext, "cat">) => string;
  description: string;
  tags: string[];
  date: string; // YYYY-MM-DD published
  /** "blog" (news and set reviews, dated) or "guide" (evergreen, served at /guides/[slug]). Default "blog". */
  category?: "blog" | "guide";
  /** Visible FAQ and FAQPage JSON-LD from one array (ArticleFaq). */
  faq?: { q: string; a: string }[];
  /** A set in reveal season: its cards as a full-width gallery above the article (components/blog/RevealGallery.tsx). The set's code, "EB06". */
  gallery?: string;
  /** Show the live per-market store counts (ArticleMarketData) after the lede: where-to-buy and cheaper-abroad. */
  marketData?: boolean;
  minutes: number;
  /** Related site pages for the "data behind this post" strip. */
  related: { href: string; label: string }[];
  build: (ctx: PostContext) => PostBody;
}
