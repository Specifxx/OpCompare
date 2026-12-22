import Link from "next/link";
import { PostCover } from "@/components/blog/PostCover";
import { POSTS, postHref } from "@/lib/blog";
import { postContext } from "@/lib/blog/context";
import { postPhotoCards } from "@/lib/blog/photos";
import { DEFAULT_COUNTRY } from "@/lib/country";
import type { Catalog } from "@/lib/data";

// Guides with thumbnails on the home page (owner, 2026-11-09): the six newest posts, each with its real card photos
// (PostCover over postPhotoCards, never a drawn cover). Server-rendered, no script. Since 2026-12-20 (owner: guides are the biggest visitor
// lever) it sits right after the first product rows on "/" and every region home, not near the bottom.
const COUNT = 6;

export async function HomeGuides({ cat }: { cat: Catalog }) {
  const posts = [...POSTS].sort((a, b) => b.date.localeCompare(a.date)).slice(0, COUNT);
  if (!posts.length) return null;
  const ctx = await postContext(DEFAULT_COUNTRY);
  return (
    <section aria-labelledby="home-guides-h" data-home-guides="">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <h2 id="home-guides-h" className="text-xl font-extrabold text-white">
          One Piece guides & price analysis
        </h2>
        <Link href="/blog" className="text-sm font-semibold text-brand-300 hover:underline">
          All guides and news →
        </Link>
      </div>
      {/* On a phone the six guides are one sideways row (2026-11-23: stacked, they were about 2,000 px of the home page); the grid from sm up. */}
      <ul role="list" className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
        {posts.map((p) => {
          const href = postHref(p);
          const title = p.title({ cat });
          return (
            <li key={p.slug} className="w-[78%] shrink-0 snap-start sm:w-auto">
              <Link href={href} className="card-surface group flex h-full flex-col overflow-hidden transition-colors hover:border-brand-300/60">
                <PostCover cards={postPhotoCards(p, p.build(ctx), ctx.cat)} title={title} />
                <span className="flex flex-1 flex-col p-4">
                  <span className="font-bold leading-snug text-white group-hover:text-brand-300">{title}</span>
                  <span className="mt-1.5 line-clamp-2 text-sm leading-6 text-slate-400">{p.description}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
