import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui";
import { HubFaq } from "@/components/HubFaq";
import { ebayLabel, ebaySearchUrl, onePieceEbayQuery, outboundRel } from "@/lib/affiliate";
import { printedCode, type AnnouncedSet } from "@/lib/announced-sets";
import { getCountry } from "@/lib/get-country";
import { getCatalog } from "@/lib/data";
import { faqPage, ldJson, webPage } from "@/lib/jsonld";
import { pageOgOwnImage } from "@/lib/og/meta";
import { codeSlug, daysUntil, longDateOf, upcomingPreorderPages } from "@/lib/preorders";

// The early page of a set Bandai has announced and TCGplayer does not list yet (lib/announced-sets.ts). It states what the
// publisher has published, says plainly what nobody knows yet, and shows no price as a store's: the automatic pre-order page
// (PreorderPage) takes this address over, with every store's price, once the catalogue has the set.

const usd = (cents: number) => `US$${(cents / 100).toFixed(2)}`;
const pathOf = (a: AnnouncedSet) => `/preorders/${codeSlug(a.code)}`;

export function announcedMetadata(a: AnnouncedSet): Metadata {
  const title = `${printedCode(a.code)} ${a.name}: Release Date and Price`;
  const description = `One Piece ${printedCode(a.code)} ${a.name} is out ${longDateOf(a.releasedOn)}. Bandai lists the ${a.cardsPerPack}-card pack at ${usd(a.packUsdCents)}. What is confirmed, what is not, and when store pre-order prices appear here.`;
  return {
    title: { absolute: title },
    description,
    keywords: [`${printedCode(a.code)}`, `${a.code} release date`, `${a.code} pre-order`, `One Piece ${a.name}`, `${a.line} One Piece`],
    alternates: { canonical: pathOf(a) },
    openGraph: pageOgOwnImage(pathOf(a), { title, description }),
  };
}

export async function AnnouncedSetPage({ set: a }: { set: AnnouncedSet }) {
  const country = getCountry();
  const today = new Date().toISOString().slice(0, 10);
  const others = upcomingPreorderPages((await getCatalog()).sets, today);
  const code = printedCode(a.code);
  const day = longDateOf(a.releasedOn);
  const days = daysUntil(a.releasedOn, today);
  const facts: [string, string][] = [
    ["Release date", day],
    ["Product", `${a.line} (${code})`],
    ["Pack", `${a.cardsPerPack} cards`],
    ["Bandai's list price", `${usd(a.packUsdCents)} a pack`],
    ["Card types", `${a.types} in total`],
    ["Packs in a box", "Not published yet"],
  ];
  const faqs = [
    { q: `When does One Piece ${code} come out?`, a: `${day}, on Bandai's own product page for ${a.name}.` },
    { q: `How much is a ${code} pack?`, a: `Bandai lists it at ${usd(a.packUsdCents)} for a pack of ${a.cardsPerPack} cards, which is about ${Math.round(a.packUsdCents / a.cardsPerPack)} US cents a card. Shops set their own prices, so expect them to differ.` },
    { q: `How much is a ${code} booster box?`, a: "Nobody can say yet. Bandai has not published how many packs are in a box, so any box price you see worked out from the pack price is a guess." },
    { q: `When can I compare ${code} pre-order prices here?`, a: `As soon as TCGplayer adds the set to its catalogue. This page then turns into a price list with each store's pre-order price, at the same address.` },
  ];
  const query = onePieceEbayQuery(`${code} booster box English`);

  return (
    <div className="mx-auto max-w-4xl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(webPage({ name: `One Piece ${code} ${a.name}`, href: pathOf(a), description: `Release date, pack price and what is still unknown about One Piece ${code} ${a.name}.` }), faqPage(faqs)) }} />
      <Breadcrumbs trail={[{ href: "/sealed", name: "Sealed" }, { href: "/preorders", name: "Pre-orders" }, { name: `${code} ${a.name}` }]} />
      <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">
        {code} {a.name}: release date and price
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200 [font-feature-settings:'lnum'_1]" data-answer-line>
        One Piece {code} {a.name} {days > 0 ? `comes out on ${day}, ${days} ${days === 1 ? "day" : "days"} from now` : `was announced for ${day}`}. Bandai lists the {a.cardsPerPack}-card pack at {usd(a.packUsdCents)}. We have no store prices for it yet.
      </p>
      <TitleAds />

      <h2 className="mt-8 text-xl font-extrabold text-white">What Bandai has confirmed</h2>
      <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {facts.map(([k, v]) => (
          <div key={k} className="card-surface min-w-0 p-3">
            <dt className="text-xs font-semibold text-slate-400">{k}</dt>
            <dd className="mt-1 break-words font-bold text-white [font-feature-settings:'lnum'_1]">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-slate-400">
        From{" "}
        <a href={a.source} target="_blank" rel="noopener" className="text-brand-300 hover:underline">
          Bandai&apos;s product page
        </a>
        , read {longDateOf(a.readOn)}.
      </p>

      <h2 className="mt-8 text-xl font-extrabold text-white">Before you pre-order</h2>
      <ul className="mt-3 max-w-2xl list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300">
        <li>Check how many packs the listing says you get. Bandai has not published a box size, so two listings called a box may not hold the same.</li>
        <li>Check the language. Japanese and English copies are sold side by side, and this page is about the English release.</li>
        <li>Check when you are charged and what happens if the shop&apos;s allocation is cut.</li>
      </ul>
      <p className="mt-4 text-sm">
        <a href={ebaySearchUrl(country, query, "preorders-announced")} target="_blank" rel={outboundRel()} data-retailer="ebay_search" data-page={codeSlug(a.code)} data-surface="announced_set" className="btn-ghost">
          Search {ebayLabel(country)} for early {code} listings
        </a>{" "}
        <span className="text-xs text-slate-500">Ad</span>
      </p>

      {others.length ? (
        <section className="mt-8">
          <h2 className="text-xl font-extrabold text-white">Sets you can compare pre-orders for now</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {others.map((l) => (
              <li key={l.code}>
                <Link href={l.href} className="card-surface block p-4 hover:border-brand-400/40">
                  <span className="block font-bold text-white">
                    {l.code} {l.name}
                  </span>
                  <span className="block text-sm text-slate-400 [font-feature-settings:'lnum'_1]">Out {longDateOf(l.releasedOn)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <HubFaq faqs={faqs} />
      <div className="mt-8 flex flex-wrap gap-2 text-sm">
        <Link href="/release-dates" className="btn-ghost">Release dates</Link>
        <Link href="/sealed" className="btn-ghost">All sealed prices</Link>
      </div>
    </div>
  );
}
