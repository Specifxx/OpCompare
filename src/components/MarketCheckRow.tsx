// A marketplace's row with no price on it (owner, 2027-01-02: "EVEN IF THERE ISNT A PRICE - THE TOP THREE ROWS SHOULD BE 1. TCGPLAYER,
// 2. EBAY, 3. AMAZON - AND IF THERE IS NO PRICE JUST MAKE THE BUTTON SAY "CHECK ON XXX""). A tagged search and nothing else: no price, no
// stock, no rank, no API call. Drawn by the board (size "page") and both quick views, in the priced rows' own layout.
import { outboundRel } from "@/lib/affiliate";
import { AMAZON_REL } from "@/lib/amazon";
import { buyButtonClass, checkButtonLabel } from "@/lib/buy-button";
import { COUNTRIES, type Country } from "@/lib/country";
import { CartAddButton } from "./cart/CartAddButton";

export function MarketCheckRow({
  shop,
  label,
  note,
  href,
  productUrl,
  country,
  title,
  image = null,
  retailer,
  page,
  card,
  surface,
  size = "compact",
}: {
  shop: "tcgplayer" | "ebay" | "amazon";
  /** The row's name: "TCGplayer", "eBay US", "Amazon US". */
  label: string;
  note: string;
  /** Affiliate-tagged search or product page. */
  href: string;
  /** The same address without our tag, for the cart's line. */
  productUrl?: string;
  country: Country;
  title: string;
  image?: string | null;
  /** data-retailer / data-page / data-card / data-surface of the click. */
  retailer: string;
  page: string;
  card?: string;
  surface: string;
  size?: "compact" | "page";
}) {
  const board = size === "page";
  return (
    <li data-market-check={shop} className={`flex flex-wrap items-center gap-x-3 gap-y-2 sm:flex-nowrap ${board ? "px-4 py-3 sm:px-5" : "py-2"}`}>
      {board ? <span className="w-5 shrink-0" /> : null}
      <div className="min-w-0 flex-1">
        <p className={`truncate font-semibold text-white ${board ? "text-[15px] leading-snug" : "text-sm"}`}>{label}</p>
        <p className={`text-xs text-slate-400 ${board ? "mt-1" : ""}`}>
          {note} <span className="rounded bg-ink-800 px-1 text-[11px] text-slate-400">Paid link</span>
        </p>
      </div>
      <div className="order-last flex w-full basis-full items-stretch gap-2 sm:order-none sm:w-auto sm:basis-auto">
        <CartAddButton href={href} productUrl={productUrl ?? href} storeName={label} title={title} detail="Search results" priceCents={0} currency={COUNTRIES[country].currency} image={image} className="text-slate-300" />
        <a
          href={href}
          target="_blank"
          rel={shop === "amazon" ? AMAZON_REL : outboundRel()}
          data-retailer={retailer}
          data-page={page}
          data-card={card}
          data-surface={surface}
          className={`${buyButtonClass(shop)} flex-1 whitespace-nowrap ${board ? "px-3 sm:w-48 sm:flex-none" : "min-h-10 px-3 py-1.5 text-xs sm:flex-none"}`}
        >
          {checkButtonLabel(shop)}
        </a>
      </div>
    </li>
  );
}
