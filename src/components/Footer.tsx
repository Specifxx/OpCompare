import Link from "next/link";
import { CONTACT_EMAIL, DISCORD_URL, INSTAGRAM_URL, SITE_NAME } from "@/lib/site";
import { FooterNav } from "./FooterNav";
import { ShareRow } from "./ShareRow";
import { FeedbackAsk } from "@/components/FeedbackAsk";
import { DiscordCta } from "@/components/DiscordCta";
import { RegionLine } from "@/components/RegionLine";

// The site footer — RiftCompare's footer markup (inline in its layout.tsx),
// moved into one component. The rail reservation sits on the <footer> itself
// and the inner box is a plain content container, so footer content lines up
// with <main> at every width and border-t still spans under the fixed rail.
//
// Order: the newsletter slot (collection-alerts' NewsletterSignup, rendered
// only while getEmailStatus() is "on" — never an email field while nothing
// sends), the site map, the share band, the always-visible link row, the
// Our sites link, the site line, the affiliate disclosure, the trademark
// notice and the copyright. No "·" separators: items are spaced by the row's
// own gap, so nothing dangles at a line end on a phone.
export function Footer({ newsletter = null }: { newsletter?: React.ReactNode }) {
  return (
    <footer className="border-t border-ink-800 py-8 text-center text-xs text-slate-500">
      {/* "Was this page useful?" (owner, 2026-11-18: more feedback). One inline line, never a pop-up. */}
      <div className="container-app mb-6 flex justify-center text-left text-sm text-slate-300"><FeedbackAsk email={CONTACT_EMAIL} /></div>
      <div className="container-app">
        {newsletter}
        <DiscordCta className="mx-auto mb-6 max-w-2xl" />
        <FooterNav />
        <RegionLine place="footer" className="mb-5 justify-center" />
        <div className="mb-5 flex flex-col items-center gap-2 border-y border-ink-800/70 py-4">
          <span className="text-xs text-slate-400">Find OP Compare useful? Send it to someone who plays One Piece.</span>
          <ShareRow source="footer" size="sm" className="justify-center" />
        </div>
        <div className="mb-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm sm:gap-x-6">
          <Link href="/" className="tap-link text-slate-300 hover:text-brand-400">Home</Link>
          <Link href="/blog" className="tap-link text-slate-300 hover:text-brand-400">Blog</Link>
          <Link href="/guides" className="tap-link text-slate-300 hover:text-brand-400">Guides</Link>
          <Link href="/tools" className="tap-link text-slate-300 hover:text-brand-400">Tools</Link>
          <Link href="/compare-one-piece-card-prices" className="tap-link text-slate-300 hover:text-brand-400">Compare card prices</Link>
          <Link href="/about" className="tap-link text-slate-300 hover:text-brand-400">About us</Link>
          <Link href="/advertise" prefetch={false} className="tap-link text-slate-300 hover:text-brand-400">Advertise</Link>
          <Link href="/advertise#use-our-prices" prefetch={false} className="tap-link text-slate-300 hover:text-brand-400">Use our prices</Link>
          <Link href="/editorial-policy" className="tap-link text-slate-300 hover:text-brand-400">Editorial policy</Link>
          <Link href="/methodology" className="tap-link text-slate-300 hover:text-brand-400">Methodology</Link>
          <Link href="/authors" className="tap-link text-slate-300 hover:text-brand-400">Who writes this</Link>
          <Link href="/creators" className="tap-link text-slate-300 hover:text-brand-400">Creators</Link>
          <Link href="/contact" className="tap-link text-slate-300 hover:text-brand-400">Contact &amp; feedback</Link>
          {/* Suggest a store (owner, 2026-12-04: "make sure suggest a store is visible"). */}
          <Link href="/stores/suggest" prefetch={false} className="tap-link text-slate-300 hover:text-brand-400">Suggest a store</Link>
          <Link href="/feedback" className="tap-link text-slate-300 hover:text-brand-400">Send feedback</Link>
          <Link href="/privacy" className="tap-link text-slate-300 hover:text-brand-400">Privacy policy</Link>
          <Link href="/terms" className="tap-link text-slate-300 hover:text-brand-400">Terms of service</Link>
          {DISCORD_URL ? (
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className="tap-link text-slate-300 hover:text-[#5865F2]">
              Discord
            </a>
          ) : null}
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="tap-link text-slate-300 hover:text-[#E1306C]">
            Instagram
          </a>
          <a href={`mailto:${CONTACT_EMAIL}`} className="tap-link text-gold hover:underline">{CONTACT_EMAIL}</a>
        </div>
        {/* One link to the page that lists our other sites (2026-11-08, DECISIONS.md "One Our sites page instead
            of footer cross-links"): the other card sites named on every page were thousands of site-wide links
            between our own sites, the pattern Google's link-spam policy warns about. */}
        <p className="mb-2">
          <Link href="/our-sites" prefetch={false} className="tap-link font-semibold text-brand-400 hover:underline">
            Our other price comparison sites →
          </Link>
        </p>
        <p>
          {SITE_NAME} · One Piece Card Game database &amp; price comparison for the US, Australia, the UK, Singapore, Canada and
          the EU. Prices are sourced from public store listings and may be out of date — always confirm on the retailer&apos;s site.
        </p>
        <p className="mt-2">
          Affiliate links: as an eBay Partner Network affiliate and a TCGplayer affiliate, {SITE_NAME} earns from qualifying
          purchases — at no extra cost to you. As an Amazon Associate I earn from qualifying purchases. Amazon and the Amazon logo are
          trademarks of Amazon.com, Inc. or its affiliates.
        </p>
        <p className="mt-2">
          {SITE_NAME} is an independent fan-made price comparison site. It is not affiliated with, endorsed or sponsored by
          Bandai, Eiichiro Oda, Shueisha or Toei Animation. ONE PIECE and the One Piece Card Game are trademarks of their
          respective owners. This product uses TCGplayer data but is not endorsed or certified by TCGplayer.
        </p>
        <p className="mt-2">&copy; {new Date().getFullYear()} {SITE_NAME}. All rights reserved.</p>
      </div>
    </footer>
  );
}
