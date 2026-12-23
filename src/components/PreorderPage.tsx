import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/ui";
import { HubFaq } from "@/components/HubFaq";
import { UsBoxBuy } from "./UsBoxBuy";
import { PreorderProduct } from "@/components/PreorderProduct";
import { ReleaseAlertSlot } from "@/components/ReleaseAlertSlot";
import { RelatedGuides } from "@/components/RelatedGuides";
import { SealedTile } from "@/components/SealedTile";
import { setOwnGuides } from "@/lib/content/catalogue-guides";
import { COUNTRIES, type Country } from "@/lib/country";
import { cheapestStoreOffer, isRealStore, searchCode } from "@/lib/set-wording";
import { sourceLabel, storesIn } from "@/lib/stores";
import { getCatalog, getEbayPanel, getSealedCatalog, getSealedDetail, type SealedLite, type SetLite } from "@/lib/data";
import { getCountry } from "@/lib/get-country";
import { faqPage, ldJson, webPage } from "@/lib/jsonld";
import { pageOgOwnImage } from "@/lib/og/meta";
import { codeSlug, daysUntil, groupForSet, longDateOf, preorderAnswer, preorderGroups, preorderRouteOf, preorderSummary, productBoard, releasedSetProducts, shortDateOf, type PreorderGroup, type PreorderItem } from "@/lib/preorders";
import { ebaySearchUrl, onePieceEbayQuery, outboundRel } from "@/lib/affiliate";
import { longDate, money } from "@/lib/format";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { FamilyCluster } from "./FamilyCluster";
import { CardGrid } from "@/components/blog/BlogBits";
import { chaseOrder, setCards } from "@/lib/blog/posts/set-reveal-shared";

/** Revealed cards shown on an upcoming set's pre-order page (the set-launch hubs plan, 2026-12-19). */
const REVEALED_SHOWN = 9;
/** The set's pre-release "card list" post, where one exists (lib/blog/posts/set-reveals.tsx). */
const CARD_LIST_POSTS: Record<string, string> = { EB05: "/blog/eb05-card-list", OP18: "/blog/op18-card-list", EB06: "/blog/eb06-card-list", OP19: "/blog/op19-card-list" };

// ─────────────────────────────────────────────────────────────────────────────
// One pre-order page per release (/op18-preorders, /eb05-preorders): the same
// box, at every store, before it ships.
// ─────────────────────────────────────────────────────────────────────────────
// RiftCompare's /radiance-preorders for One Piece. Before a set is out the
// product is identical at every seller (nobody has opened one), so price is the
// only variable, and the spread between stores is both large and unshopped.
//
// LAYOUT (owner, 2026-10-16: "the eBay links stay at the very top, alongside the
// TCG(player) ones, and everything else is priced in order"): a summary strip
// under the intro (stores checked in the visitor's market, how many are taking
// pre-orders, the cheapest store box, days to release, and the all-market
// total), then per product (components/PreorderProduct.tsx) a labelled
// "Marketplaces" block pinned at the top, eBay then TCGplayer, OUTSIDE the
// ranking (not numbered, never counted as a store, never "Cheapest"), and under
// it the stores' open pre-orders cheapest first by ITEM price, then the sold-out
// ones. The product's "From" price is still the cheapest open offer from anyone.
//
// EVERY PRICE HERE IS A PRE-ORDER and the page says so in the heading, on each row
// and in its structured data (schema.org PreOrder, never InStock).
//
// DATE-DRIVEN and self-retiring: it reads the catalogue's own release date and
// presale flags, so on release day it switches to a "released" state pointing at
// live prices, and the "also coming" section lists whatever else is not out yet.
// A route is a PreorderConfig and two exports (see app/eb05-preorders); the
// route file keeps `export const revalidate = 21600` itself (Next reads it statically).
// Since 2026-11-02 every other upcoming booster, extra or premium set gets the
// same page automatically at /preorders/<code> (autoPreorderConfig, below).

export interface PreorderConfig {
  /** Catalogue set code, e.g. "OP18". */
  code: string;
  /** Route, e.g. "/op18-preorders" (also the canonical URL). */
  path: string;
  /** Short label used in copy, e.g. "OP18". */
  label: string;
  /** Fallback set name until the catalogue has one. */
  fallbackName: string;
  /** What kind of release it is, for the FAQ ("the next main booster set"). */
  kindLine: string;
  /** Sealed kinds that get a "what is it" explainer (keys of EXPLAINERS). */
  explain: ("box" | "case" | "pack" | "double")[];
  title: string;
  keywords: string[];
  ogTitle: string;
  ogDescription: string;
  /** The title once the set is out (searchers then type "op18 booster pack", not "pre-order"); else derived from `title`. */
  releasedTitle?: string;
  /** Catalogue code of the set's release-event promo cards, if it has one. */
  eventCode?: string;
}

/** What each automatic kind is called in copy (lib/preorders.ts AUTO_PREORDER_KINDS). */
const AUTO_KIND: Record<string, { line: string; product: string; explain: PreorderConfig["explain"] }> = {
  booster: { line: "a main booster set", product: "Booster Box", explain: ["box", "case", "pack"] },
  extra: { line: "an extra booster set", product: "Booster Box", explain: ["box", "case", "pack"] },
  premium: { line: "a premium booster set", product: "Premium Booster Box", explain: ["box", "pack"] },
};

/**
 * The config of an automatic page (/preorders/<code>, app/preorders/[code]):
 * everything from the catalogue's set row, so a new TCGplayer group needs no
 * edit. Only what the row says is used; nothing about the set is invented.
 */
export function autoPreorderConfig(set: Pick<SetLite, "code" | "name" | "kind">): PreorderConfig {
  const k = AUTO_KIND[set.kind] ?? AUTO_KIND.booster;
  const c = set.code;
  return {
    code: c,
    path: `/preorders/${codeSlug(c)}`,
    label: c,
    fallbackName: set.name,
    kindLine: k.line,
    explain: k.explain,
    title: `${c} ${k.product} Pre-Order Prices Compared`,
    keywords: [`${c} pre-order`, `${c} ${k.product.toLowerCase()} price`, `One Piece ${c} preorder`, `${set.name} booster box`, `cheapest ${c} booster box`, `One Piece ${c} release date`],
    ogTitle: `One Piece ${c} Pre-Order Prices: Compared Across Every Store`,
    ogDescription: "Booster boxes, cases and packs: every tracked store's pre-order price beside TCGplayer and eBay, cheapest first.",
  };
}

const EXPLAINERS = {
  box: (packs: number | null) => ({ n: "Booster box", d: `A sealed box of booster packs${packs ? ` (${packs} packs)` : ""}. The usual way to open a set.` }),
  case: () => ({ n: "Booster case", d: "A sealed carton of several booster boxes. Priced as a case, so compare it with other cases, not with a single box." }),
  pack: () => ({ n: "Booster pack", d: "One pack of cards. Pre-order pack prices are listed where a store or marketplace has them." }),
  double: () => ({ n: "Double Pack Set", d: "A two-pack set released alongside the booster. Listed here when it is a pre-order, with its display." }),
};

const todayIso = () => new Date().toISOString().slice(0, 10);

export async function preorderMetadata(cfg: PreorderConfig): Promise<Metadata> {
  const [cat, sealed] = await Promise.all([getCatalog().catch(() => null), getSealedCatalog().catch(() => null)]);
  const set = cat?.sets.find((s) => s.code === cfg.code);
  const when = set?.releasedOn ? ` Out ${longDateOf(set.releasedOn)}.` : "";
  const name = set?.name ?? cfg.fallbackName;
  // Same test as the page body: out when the date has passed and no pre-order group is left for the set.
  const today = todayIso();
  const stillPreorder = cat && sealed ? Boolean(groupForSet(preorderGroups(sealed, cat.sets, today), cfg.code)) : true;
  const released = Boolean(set?.releasedOn && set.releasedOn <= today && !stillPreorder);
  if (released) {
    // After release the searches are "OP18 booster box price", not "pre-order": same URL, honest title.
    return {
      // (The old replace turned "OP18 Booster Box Pre-Order Prices Compared" into "OP18 Booster Box Booster Box ...".)
      title: { absolute: cfg.releasedTitle ?? cfg.title.replace(/ Pre-Order Prices Compared$/, " Prices Compared: Now Out") },
      description: `One Piece ${hy(cfg.label)} ${name} is out.${await answerSentence(cfg.code, sealed, cat?.sets.find((x) => x.code === cfg.code)?.id)} Booster box, pack and case prices from every tracked store, TCGplayer and eBay, refreshed daily.${when}`,
      keywords: cfg.keywords,
      alternates: { canonical: cfg.path },
      openGraph: pageOgOwnImage(cfg.path, { title: cfg.ogTitle.replace(/ Pre-Order Prices/, " Prices"), description: cfg.ogDescription.replace("pre-order price", "price") }),
    };
  }
  return {
    title: { absolute: cfg.title },
    description: `One Piece ${cfg.label} ${name} booster box, case and pack pre-order prices from every tracked store, TCGplayer and eBay, in your currency, refreshed daily.${when}`,
    keywords: cfg.keywords,
    alternates: { canonical: cfg.path },
    openGraph: pageOgOwnImage(cfg.path, { title: cfg.ogTitle, description: cfg.ogDescription }),
  };
}

/** "OP18" as the box prints it ("OP-18"); anything else unchanged. */
const hy = (code: string) => searchCode(code)?.hyphen ?? code;

/** A released set's cheapest in-stock STORE box and pack, from the products the page lists (never eBay, TCGplayer or Amazon). */
async function cheapestBoxAndPack(products: SealedLite[], market: Country): Promise<{ box: { cents: number; where: string; readAt: string } | null; pack: { cents: number; where: string; readAt: string } | null; stores: number }> {
  const pick = async (kind: string) => {
    const p = products.find((x) => x.kind === kind);
    const d = p ? await getSealedDetail(p.slug).catch(() => null) : null;
    const o = d ? cheapestStoreOffer(d.offers, market) : null;
    const stores = d ? new Set(d.offers.filter((x) => x.market === market && x.inStock && !x.stale && isRealStore(x.source)).map((x) => x.source)).size : 0;
    return { hit: o ? { cents: o.priceCents, where: sourceLabel(o.source, market), readAt: o.updatedAt } : null, stores };
  };
  const [box, pack] = await Promise.all([pick("Booster Box"), pick("Booster Pack")]);
  return { box: box.hit, pack: pack.hit, stores: Math.max(box.stores, pack.stores) };
}

/** The US answer sentence for the description (the CDN page renders the US baseline). */
async function answerSentence(code: string, sealed: SealedLite[] | null, setId: number | undefined): Promise<string> {
  if (!sealed || setId == null) return "";
  const a = await cheapestBoxAndPack(releasedSetProducts(sealed, setId), "US");
  const parts = [a.box ? `booster box from ${money(a.box.cents, "US")}` : "", a.pack ? `booster pack from ${money(a.pack.cents, "US")}` : ""].filter(Boolean);
  return parts.length ? ` Cheapest in-stock ${code} today: ${parts.join(", ")} at US stores.` : "";
}

async function boardsFor(products: SealedLite[], country: ReturnType<typeof getCountry>, page: string, now: number): Promise<(PreorderItem & { s: SealedLite })[]> {
  return Promise.all(
    products.map(async (s) => {
      const [detail, panel] = await Promise.all([getSealedDetail(s.slug).catch(() => null), getEbayPanel(s.id).catch(() => ({ listings: [], graded: [] }))]);
      const offers = detail?.offers ?? [];
      return { s, offers, board: productBoard(offers, panel.listings, country, `/${page}`, now) };
    }),
  );
}

export async function PreorderPage({ cfg }: { cfg: PreorderConfig }) {
  const { code: SET_CODE, path: PATH, label: L } = cfg;
  const PAGE = PATH.slice(1);
  const country = getCountry();
  const info = COUNTRIES[country];
  const today = todayIso();
  const [cat, sealed] = await Promise.all([getCatalog(), getSealedCatalog()]);
  const set = cat.sets.find((s) => s.code === SET_CODE) ?? null;
  const groups = preorderGroups(sealed, cat.sets, today);
  const main = groupForSet(groups, SET_CODE);
  const others = groups.filter((g) => g !== main);
  const stillUpcoming = Boolean(main) || Boolean(set?.releasedOn && set.releasedOn > today);
  const released = Boolean(set?.releasedOn && set.releasedOn <= today && !main);
  const releaseIso = main?.releasedOn ?? set?.releasedOn ?? null;
  const days = releaseIso ? daysUntil(releaseIso, today) : null;
  const setName = set?.name ?? cfg.fallbackName;
  const eventSet = cfg.eventCode ? cat.sets.find((s) => s.code === cfg.eventCode) : undefined;
  // Released: the set's own sealed products with their live prices (2026-11-20), so the
  // page its "Now Out" title promises is a price list, not a link to /sealed.
  const outProducts = released ? releasedSetProducts(sealed, set?.id) : [];
  // The dated one-line answer once the set is out (2026-12-15): cheapest in-stock store box and pack here, and where.
  const answer = outProducts.length ? await cheapestBoxAndPack(outProducts, country) : null;

  // The set-launch reveal block (2026-12-19): every card TCGplayer lists for the set, while it is upcoming.
  const revealed = stillUpcoming && !released && set ? setCards(cat, set) : [];
  const now = Date.now();
  const [mainBoards, otherBoards] = await Promise.all([main ? boardsFor(main.products, country, PAGE, now) : Promise.resolve([]), Promise.all(others.map((g) => boardsFor(g.products, country, PAGE, now)))]);
  const boxPacks = mainBoards.find((x) => x.s.kind === "Booster Box")?.s.packCount ?? null;
  const priced = mainBoards.filter((b) => b.board.rows.length);
  // The summary strip: computed from the same products the page draws below.
  const summary = mainBoards.length ? preorderSummary(mainBoards, country, now) : null;
  // The US buy-row A/B (components/UsBoxBuy.tsx): the same store row the box tile names, US market only.
  const usBox = country === "US" ? mainBoards.find((x) => x.s.kind === "Booster Box")?.board.stores[0] ?? null : null;

  const faqs = [
    {
      q: `How much does a ${L} booster box cost to pre-order?`,
      a: "Pre-order prices vary between sellers because nothing has shipped and each one sets its own opening price. For each product this page shows eBay's and TCGplayer's cheapest listing in your market first, then every tracked store taking pre-orders, cheapest first by item price, so you see the real spread rather than the first price you find.",
    },
    {
      q: `When does One Piece ${L} release?`,
      a: releaseIso
        ? `${longDateOf(releaseIso)}. ${L} is "${setName}", ${cfg.kindLine}.${eventSet?.releasedOn ? ` TCGplayer lists its release-event promo cards separately as ${eventSet.code}, dated ${longDateOf(eventSet.releasedOn)}.` : ""}`
        : `${L} is "${setName}", ${cfg.kindLine}. This page fills in the date as soon as it is in the catalogue.`,
    },
    {
      q: "Is it cheaper to pre-order or to wait until release?",
      a: "It depends on the product. Sealed boxes often sit at or near the list price during pre-order and can rise at launch if demand outruns allocation, while singles are usually cheapest a few weeks after release once supply settles. If you want to open product, pre-ordering at a good price is reasonable; if you want specific cards, waiting and buying singles is usually cheaper.",
    },
    {
      q: "Are these pre-order prices final?",
      a: "No. A pre-order price is what the seller is asking today, and sellers change them before release, up or down, as allocation firms up. We refresh these daily; nothing here is a commitment from the seller or from us. Always confirm the price and the seller's pre-order terms at checkout.",
    },
    {
      q: "Do the prices include postage?",
      a: "They are item prices, ranked as listed. Each store's postage is measured from its own checkout and shown on the row where it is known; a sealed box usually ships as a parcel, so check the checkout for it. eBay listings show the postage the seller states.",
    },
    {
      q: "Why are eBay and TCGplayer shown above the stores?",
      a: "They are marketplaces, not stores: before release their prices are individual sellers' asking prices for stock they expect to receive, not a store's list price. So each product shows them first in their own labelled Marketplaces block, outside the store ranking: they are never numbered among the stores, never counted as one and never marked cheapest. The stores below are ranked by item price alone, and the price at the top of each product is the cheapest open offer from anyone, a marketplace included.",
    },
    {
      q: "What is the difference between a booster box and a case?",
      a: `A booster box is a sealed box of booster packs${boxPacks ? ` (${L}'s box holds ${boxPacks} packs)` : ""}. A case is a sealed carton of several boxes, which is why its price is many times a single box's. Compare like with like: this page lists each separately.`,
    },
    {
      q: "How do you earn money from this page?",
      a: "Links to TCGplayer and eBay are affiliate links, so OP Compare earns a commission on qualifying purchases at no extra cost to you. Those two sit in the labelled Marketplaces block at the top of each product. Store rows are not paid placements and no store can buy a better position: the stores are ranked by item price alone.",
    },
  ];

  const ld = ldJson(
    webPage({ name: released ? `One Piece ${L} ${setName} Booster Box & Pack Prices` : `One Piece ${L} Pre-Order Prices`, href: PATH, description: `Pre-order price comparison for One Piece ${L} sealed products across every tracked store, TCGplayer and eBay, updated daily.`, type: "CollectionPage" }),
    outProducts.length
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: `One Piece ${L} sealed products`,
          url: `${SITE_URL}${PATH}`,
          itemListElement: outProducts.slice(0, 12).map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: `${SITE_URL}/sealed/${s.slug}` })),
        }
      : priced.length
      ? {
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: `One Piece ${L} pre-orders`,
          url: `${SITE_URL}${PATH}`,
          itemListElement: priced.slice(0, 20).map(({ s, board }, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: {
              "@type": "Product",
              name: s.name,
              ...(s.imageUrl ? { image: s.imageUrl } : {}),
              offers: {
                "@type": "AggregateOffer",
                // Never InStock: none of this has shipped.
                availability: "https://schema.org/PreOrder",
                priceCurrency: info.currency,
                lowPrice: ((board.rows[0]?.priceCents ?? 0) / 100).toFixed(2),
                offerCount: board.rows.length,
              },
            },
          })),
        }
      : null,
    faqPage(faqs),
  );

  const boxQuery = onePieceEbayQuery(`${setName} booster box English`).replace(/\bbooster box\b/i, "booster (box,display)");

  return (
    <div className="mx-auto max-w-4xl">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ld }} />
      <Breadcrumbs trail={[{ href: "/sealed", name: "Sealed" }, { name: released ? `${L} ${setName}` : `${L} pre-orders` }]} />

      <span className="chip mb-3 inline-flex bg-gold/15 text-[11px] font-bold uppercase tracking-wide text-gold [font-feature-settings:'lnum'_1]">
        {released ? "Now out" : `Pre-order${releaseIso ? ` · releases ${longDateOf(releaseIso)}` : ""}${days != null && days > 0 ? ` · ${days} ${days === 1 ? "day" : "days"} to go` : ""}`}
      </span>
      <h1 className="font-display text-2xl font-extrabold text-white sm:text-3xl">{released ? `One Piece ${L}${hy(L) !== L ? ` (${hy(L)})` : ""} booster box & booster pack prices` : `One Piece ${L} pre-order prices`}</h1>
      {answer && (answer.box || answer.pack) ? (
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200 [font-feature-settings:'lnum'_1]" data-answer-line>
          As of {longDate([answer.box?.readAt, answer.pack?.readAt].filter(Boolean).sort()[0])} in {info.place}:{" "}
          {answer.box ? (
            <>
              the cheapest {L} booster box in stock is <strong className="text-white">{money(answer.box.cents, country)}</strong> at {answer.box.where}
            </>
          ) : null}
          {answer.box && answer.pack ? "; " : ""}
          {answer.pack ? (
            <>
              {answer.box ? "a" : "the cheapest"} booster pack is <strong className="text-white">{money(answer.pack.cents, country)}</strong> at {answer.pack.where}
            </>
          ) : null}
          . {SITE_NAME} checks {storesIn(country).length} {info.adjective} stores. {releaseIso ? `Released ${longDateOf(releaseIso)}.` : ""}
        </p>
      ) : summary && stillUpcoming && !released ? (
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200 [font-feature-settings:'lnum'_1]" data-answer-line>
          {preorderAnswer({ label: L, country, summary, now })}
        </p>
      ) : null}
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
        {released
          ? outProducts.length
            ? `${setName} is out. Every ${L} sealed product below shows its cheapest price at the stores we track in ${info.place}, in ${info.currency}; open one for every store, TCGplayer and eBay side by side. Prices refresh daily.`
            : `${setName} is out, so its products are priced alongside every other set. Live prices are on the sealed page.`
          : `${L} is "${setName}", ${cfg.kindLine}${releaseIso ? `, out ${longDateOf(releaseIso)}` : ""}. Nothing has shipped yet, so every seller sets its own opening price. Each product below shows eBay's and TCGplayer's cheapest listing first, then every ${info.adjective} store taking pre-orders, cheapest first, in ${info.currency}.`}
      </p>

      {summary && stillUpcoming && !released ? (
        <section aria-label={`${L} pre-orders at a glance`} className="mt-4">
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="card-surface min-w-0 p-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Stores checked</dt>
              <dd className="num mt-1 text-xl font-extrabold text-white">{summary.checked}</dd>
              <dd className="text-xs text-slate-400">in {info.place}</dd>
            </div>
            <div className="card-surface min-w-0 p-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Taking pre-orders</dt>
              <dd className="num mt-1 text-xl font-extrabold text-white">{summary.taking}</dd>
              <dd className="text-xs text-slate-400">{summary.taking === 1 ? "store" : "stores"} with an open {L} pre-order</dd>
            </div>
            <div className="card-surface min-w-0 p-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Cheapest box at a store</dt>
              {summary.box ? (
                <>
                  <dd className="num mt-1 text-xl font-extrabold text-accent">{money(summary.box.priceCents, country)}</dd>
                  <dd className="break-words text-xs text-slate-400">{summary.box.label}</dd>
                  {usBox ? <UsBoxBuy href={usBox.href} retailer={usBox.retailer} label={usBox.label} page={PAGE} /> : null}
                </>
              ) : (
                <>
                  <dd className="mt-1 text-base font-bold text-slate-300">None open</dd>
                  <dd className="text-xs text-slate-400">at a store in {info.place}</dd>
                </>
              )}
            </div>
            <div className="card-surface min-w-0 p-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Release</dt>
              {days != null && days > 0 ? (
                <dd className="num mt-1 text-xl font-extrabold text-white">
                  {days} {days === 1 ? "day" : "days"}
                </dd>
              ) : (
                <dd className="mt-1 text-base font-bold text-white">{days === 0 ? "Today" : "Date to come"}</dd>
              )}
              {releaseIso ? <dd className="text-xs text-slate-400">{longDateOf(releaseIso)}</dd> : null}
            </div>
          </dl>
          {summary.all.listing ? (
            <p className="mt-2 text-xs text-slate-400 [font-feature-settings:'lnum'_1]">
              Across all six markets: {summary.all.listing} {summary.all.listing === 1 ? "store" : "stores"}
              {summary.all.markets > 1 ? ` in ${summary.all.markets} markets` : ""} {summary.all.listing === 1 ? "lists" : "list"} {L}, and {summary.all.taking} of them {summary.all.taking === 1 ? "is" : "are"} taking pre-orders now. TCGplayer and eBay are not counted as stores.
            </p>
          ) : null}
        </section>
      ) : null}

      {stillUpcoming && !released ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#0064d2]/30 bg-[#0064d2]/[0.06] px-4 py-3">
          <span className="min-w-0 flex-1 text-sm text-slate-300">
            <span className="font-semibold text-white">Prefer a marketplace?</span> Search eBay for {L} booster boxes and displays. Not part of the store ranking below.
          </span>
          <a href={ebaySearchUrl(country, boxQuery, "preorders-strip")} target="_blank" rel={outboundRel()} data-retailer="ebay_search" data-page={PAGE} data-surface="preorder_strip" className="btn-ghost">
            Search eBay →
          </a>
        </div>
      ) : null}

      {outProducts.length ? (
        <section className="mt-5">
          <h2 className="mb-3 text-xl font-extrabold text-white">{L} sealed prices now</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {outProducts.slice(0, 12).map((s) => (
              <SealedTile key={s.id} s={s} country={country} setCode={L} />
            ))}
          </div>
          <p className="mt-3 text-sm text-slate-400">
            {set ? (
              <>
                <Link href={`/sets/${set.slug}`} className="font-semibold text-brand-300 underline-offset-2 hover:underline">Every {L} card, priced →</Link>
                <span className="mx-2 text-slate-600">·</span>
              </>
            ) : null}
            <Link href="/sealed" className="font-semibold text-brand-300 underline-offset-2 hover:underline">All sealed prices →</Link>
          </p>
        </section>
      ) : mainBoards.length ? (
        <div className="mt-5 space-y-4">
          <h2 className="sr-only">{L} pre-order prices by product</h2>
          {mainBoards.map(({ s, board }) => (
            <PreorderProduct key={s.id} s={s} board={board} country={country} page={PAGE} />
          ))}
        </div>
      ) : (
        <div className="card-surface mt-5 p-6">
          <h2 className="font-bold text-white">{released ? `${L} is out: see live prices` : `No ${L} pre-orders tracked yet`}</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
            {released ? (
              <>
                {L} has released, so its products are priced alongside every other set: <Link href="/sealed" className="text-brand-300 underline-offset-2 hover:underline">see live sealed prices</Link>
                {set ? (
                  <>
                    {" "}or <Link href={`/sets/${set.slug}`} className="text-brand-300 underline-offset-2 hover:underline">browse every {L} card</Link>
                  </>
                ) : null}
                .
              </>
            ) : (
              "We list pre-orders as the stores we track publish them, and none have appeared yet. This page fills in on its own as they do: nothing here is ever an estimate or a placeholder price."
            )}
          </p>
        </div>
      )}

      {set && stillUpcoming ? <ReleaseAlertSlot setSlug={set.slug} setName={set.name} releasedOn={set.releasedOn} source="sealed" unreleasedOnly className="mt-6 max-w-lg" /> : null}

      {stillUpcoming && !released ? (
        <section className="card-surface mt-8 p-6">
          <h2 className="text-xl font-extrabold text-white">What each {L} product is</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            {cfg.explain.map((k) => EXPLAINERS[k](boxPacks)).map((p) => (
              <div key={p.n} className="rounded-lg border border-white/5 bg-white/[0.02] p-4">
                <dt className="font-bold text-white">{p.n}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-slate-400">{p.d}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      {stillUpcoming && !released && revealed.length ? (
        <section id="revealed" className="mt-10">
          <h2 className="text-xl font-extrabold text-white">
            {L} spoilers: {revealed.length} card{revealed.length === 1 ? "" : "s"} revealed so far
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Every {L} card TCGplayer lists is in our catalogue, read again on every price import, so new reveals show up here on their own. The most valuable first, then the chase
            printings; a card with no sale yet has no price.
          </p>
          <CardGrid cards={chaseOrder(revealed).slice(0, REVEALED_SHOWN)} setById={new Map(set ? [[set.id, set]] : [])} country={country} />
          <p className="text-sm">
            {CARD_LIST_POSTS[SET_CODE] ? (
              <Link href={CARD_LIST_POSTS[SET_CODE]} className="font-semibold text-brand-300 underline-offset-2 hover:underline">
                The full {L} card list, by rarity →
              </Link>
            ) : set ? (
              <Link href={`/sets/${set.slug}/gallery`} className="font-semibold text-brand-300 underline-offset-2 hover:underline">
                Every revealed {L} card →
              </Link>
            ) : null}
          </p>
        </section>
      ) : null}

      {stillUpcoming && !released ? (
        <section className="card-surface mt-6 p-6">
          <h2 className="text-xl font-extrabold text-white">When to pre-order {L}, and when to wait</h2>
          <ul className="mt-3 grid gap-2 text-sm leading-relaxed text-slate-400 [font-feature-settings:'lnum'_1]">
            <li>
              <strong className="text-slate-200">Want to open product?</strong> Pre-ordering is reasonable, because allocation, not price, is what runs out. The spread between the cheapest and dearest seller above is the whole argument for comparing first: it is the same box either way, since nobody has opened one.
            </li>
            <li>
              <strong className="text-slate-200">Want specific cards?</strong> Waiting is usually cheaper. Singles are most volatile in the first days after release and typically settle a few weeks later once supply catches up. {set ? <Link href={`/sets/${set.slug}`} className="text-brand-300 underline-offset-2 hover:underline">Revealed {L} cards</Link> : `Revealed ${L} cards`} can be watched one by one.
            </li>
            <li>
              <strong className="text-slate-200">Not sure a box is worth opening?</strong> That needs real singles prices, which an unreleased set does not have yet. The <Link href="/tools/box-ev" className="text-brand-300 underline-offset-2 hover:underline">box EV calculator</Link> answers it for every set that is out and will cover {L} once it is.
            </li>
          </ul>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            We do not forecast prices here and we will not tell you a number is going up. What this page can tell you is what every tracked seller is charging right now, in your currency.
          </p>
        </section>
      ) : null}

      {others.length ? (
        <section className="mt-10">
          <h2 className="text-xl font-extrabold text-white">Also coming soon</h2>
          <p className="mt-1 text-sm text-slate-400">Other One Piece products that are not out yet, with the same comparison.</p>
          {others.map((g: PreorderGroup, gi) => (
            <div key={g.releasedOn} className="mt-6">
              <h3 className="mb-3 text-base font-bold text-slate-200">
                {g.set && preorderRouteOf(g.set) ? (
                  <Link href={preorderRouteOf(g.set)!} className="hover:underline">{g.set.code} {g.set.name}</Link>
                ) : g.set ? (
                  `${g.set.code} ${g.set.name}`
                ) : (
                  "Collections"
                )}{" "}
                <span className="font-normal text-slate-500">· {shortDateOf(g.releasedOn)}</span>
              </h3>
              <div className="space-y-4">
                {otherBoards[gi].map(({ s, board }) => (
                  <PreorderProduct key={s.id} s={s} board={board} country={country} page={PAGE} />
                ))}
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {/* The set's own guides (lib/content/catalogue-guides.ts SET_GUIDES): nothing for a set without any. */}
      <RelatedGuides guides={setOwnGuides(SET_CODE)} heading={`${L} guides`} className="card-surface mt-8 p-5" />

      <div className="mt-8 flex flex-wrap gap-2 text-sm">
        <Link href="/sealed" className="btn-ghost">All sealed prices</Link>
        <Link href="/tools/box-ev" className="btn-ghost">Is a box worth opening?</Link>
        <Link href="/sets" className="btn-ghost">Every set</Link>
        <Link href="/price-guide" className="btn-ghost">Price guide</Link>
      </div>

      <p className="mt-6 text-center text-xs text-slate-500">
        Affiliate links: as an eBay Partner Network affiliate and a TCGplayer affiliate, OP Compare earns from qualifying purchases, at no extra cost to you.{" "}
        <Link href="/methodology" className="underline hover:text-slate-300">How we compare prices</Link>
      </p>

      <div className="mt-8"><FamilyCluster kind="preorder" /></div>

      <HubFaq faqs={faqs} />
    </div>
  );
}
