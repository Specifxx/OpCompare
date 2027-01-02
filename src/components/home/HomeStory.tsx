import { COUNTRIES, MARKETS, type Country } from "@/lib/country";
import { getCatalog, getProductHistory, getSealedCatalog, getSealedDetail, type OfferRow, type SealedLite } from "@/lib/data";
import { money } from "@/lib/format";
import { rankSealed } from "@/lib/home-demand";
import { pickStory, storyLine, storyRows, tryWords, type Story, type StoryOffer } from "@/lib/price-story";
import { isRealStore } from "@/lib/set-wording";
import { SITE_NAME } from "@/lib/site";
import { sourceLabel } from "@/lib/stores";
import { MovingTiles, type TilePic } from "./MovingTiles";
import { PriceStory } from "./PriceStory";

/** Products read in a market before the scene settles for one whose price line never moved. */
const TRIES = 3;
const DAYS = 90;

/** What each store in the market asks today, in its own currency: never eBay, TCGplayer or an old price. */
const openOffers = (offers: readonly OfferRow[], m: Country): StoryOffer[] =>
  offers.filter((o) => o.market === m && o.currency === COUNTRIES[m].currency && o.inStock && !o.stale && isRealStore(o.source)).map((o) => ({ store: sourceLabel(o.source, m), cents: o.priceCents }));

const offersOf = async (s: SealedLite, m: Country): Promise<StoryOffer[]> => openOffers((await getSealedDetail(s.slug).catch(() => null))?.offers ?? [], m);

/** A box's name without its maker's file order: "The Dominance of God - Booster Box" is "The Dominance of God Booster Box". */
const plain = (name: string) => name.replace(/^Extra Booster:?\s+/i, "").replace(/\s+-\s+(Booster (?:Box|Case|Pack))$/i, " $1");
const thumb = (s: SealedLite) => s.imageUrl?.replace("_in_1000x1000", "_200w") ?? null;

/** Released sealed products with a set of their own, the ones people open most first. */
async function wanted(): Promise<{ list: SealedLite[]; setName: Map<number, string> }> {
  const [all, cat] = await Promise.all([getSealedCatalog(), getCatalog()]);
  const setName = new Map(cat.sets.filter((s) => s.kind === "booster" || s.kind === "extra").map((s) => [s.id, s.name]));
  return { list: rankSealed(all.filter((s) => !s.presale && s.imageUrl && s.setId != null && setName.has(s.setId))), setName };
}

async function storyOf(s: SealedLite, m: Country, all: SealedLite[], setName: Map<number, string>): Promise<Story | null> {
  const cash = (cents: number) => money(cents, m);
  const open = await offersOf(s, m);
  const rows = storyRows(open, cash);
  if (!rows) return null;
  const mates = all.filter((o) => o.setId === s.setId && o.id !== s.id && o.stores[m] > 0).slice(0, 6);
  const [others, history] = await Promise.all([Promise.all(mates.map(async (o) => ({ s: o, offers: await offersOf(o, m) }))), getProductHistory(s.id).catch(() => [])]);
  const at = MARKETS.indexOf(m);
  return {
    name: plain(s.name),
    img: thumb(s),
    href: `/sealed/${s.slug}`,
    query: plain(setName.get(s.setId!)!).toLowerCase(),
    hits: [{ s, offers: open }, ...others.filter((o) => o.offers.length > 0).slice(0, 4)].map((o) => ({ name: plain(o.s.name), img: thumb(o.s), price: cash(Math.min(...o.offers.map((x) => x.cents))) })),
    rows,
    stores: new Set(open.map((o) => o.store)).size,
    place: COUNTRIES[m].place,
    line: storyLine(history.slice(-DAYS).map((d) => d.lows?.[at] ?? null), cash),
  };
}

/** The products that drift past in the tiles: the ones people open most first. */
const tilePics = (list: SealedLite[]): TilePic[] => list.slice(0, 18).map((s) => ({ name: plain(s.name), img: thumb(s)! }));

/** The scroll story under the ads (owner, 2026-12-29): what the site does, on one real product a market. The page's own cached loaders only. */
export async function HomeStory({ lockCountry }: { lockCountry?: Country }) {
  const { list, setName } = await wanted().catch(() => ({ list: [] as SealedLite[], setName: new Map<number, string>() }));
  const stories: Partial<Record<Country, Story>> = {};
  await Promise.all(
    (lockCountry ? [lockCountry] : MARKETS).map(async (m) => {
      const found = await Promise.all(list.filter((s) => s.stores[m] >= 4).slice(0, TRIES).map((s) => storyOf(s, m, list, setName).catch(() => null)));
      const story = pickStory(found);
      if (story) stories[m] = story;
    }),
  );
  const first = stories.US ? "US" : Object.keys(stories)[0];
  if (!first) return null;
  return (
    <div>
      <PriceStory stories={stories} only={lockCountry} first={first} site={SITE_NAME} hint="Type a set, a box or a card. Matches show before you press Enter." />
      <MovingTiles
        stories={stories}
        only={lockCountry}
        first={first}
        pics={tilePics(list)}
        browse={{ href: "/sealed", label: "Browse everything" }}
        collection={{ href: "/portfolio", label: "Start a collection" }}
      />
    </div>
  );
}

/** The searches to try under the hero's box: the two sets people open most, then a card and a kind of product. */
export async function heroTries(): Promise<string[]> {
  const { list, setName } = await wanted().catch(() => ({ list: [] as SealedLite[], setName: new Map<number, string>() }));
  return tryWords([...tryWords(list.slice(0, 12).map((s) => plain(setName.get(s.setId!)!)), 2), "Luffy", "Booster box"]);
}
