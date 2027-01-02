# Decisions

Non-obvious choices, newest at the bottom.

## 2026-10-03 — A purpose-built port, not a fork of RiftCompare

The owner asked for "an identical website except everything is One Piece".
RiftCompare is ~880 source files, most of them Riftbound-specific (domains,
champions, runes, Riftle, the blog and guides, Riot's card formats), wired to
two rotating Neon projects. Forking it and renaming would have carried all of
that into a game it does not describe. Instead OP Compare reproduces the
*experience* — the side rail and header, the market switcher, the card database
with filters, the card page's cheapest-first board, sets, sealed, price guide,
movers, index, deal finder, stores, watchlist — on a smaller codebase built for
One Piece's data, and copies RiftCompare's rules verbatim where they are about
running the site rather than about Riftbound: the deploy gate, the egress rules,
"understated, never wrong" matching, affiliate tagging, FX references marked ≈.

## 2026-10-03 — TCGplayer via TCGCSV is the catalogue

TCGCSV mirrors TCGplayer's One Piece category (68) daily as one static JSON per
group: 87 groups, ~7,300 card printings and ~420 sealed products with card
number, rarity, colour, cost, power, counter, life, attribute, types and card
text. It is the source RiftCompare's Pokémon section uses, needs no key, and an
entire import of it takes seconds. A Card row is ONE TCGplayer product, i.e. one
printing; ids are TCGplayer's.

## 2026-10-03 — No eBay API at all

The Browse API allows 5,000 calls a day for the owner's app and RiftCompare uses
most of them. OP Compare shows eBay only as a tagged search link on the
visitor's own eBay (`ebaySearchUrl`), which costs no quota, and a test fails if
any API host or credential appears in the code.

Superseded by "2026-10-03 — eBay Browse API with OP Compare's own keyset" (below):
OP Compare now has its own eBay application and quota.

## 2026-10-03 — Printings are told apart by tokens, event stamps and set

TCGplayer names a printing with parenthesised tokens ("(Parallel)", "(Manga)",
"(SP)", "[Winner]"). Event groups (Pre-Release, Release Event, Anniversary
Tournament) list stamped reprints under the SAME name and number as the main
set card, so the importer adds the stamp as a token ("Release Event"); without
it 1,500 number+name pairs were ambiguous and a store's "Curiel OP16-004" could
not be placed. Premium Booster and Demo Deck reprints are told apart by their
SET instead: the matcher prefers the set a title names, then the card number's
home set. Ambiguity left after that is skipped.

## 2026-10-03 — A second match path: TCGplayer's exact name + set

BinderPOS-style stores title singles exactly as TCGplayer does, with the set in
place of the number ("Arlong (Alternate Art) [A Fist of Divine Speed]"). Exact
name + set is as unambiguous as a number, and it took one Canadian store from
1,179 matched cards to 4,429. It is a strict lookup — any name+set pair that
names two products is dropped.

## 2026-10-03 — Stores

The first registry was the 114 RiftCompare stores that also list One Piece
singles with card numbers (probed 2026-10-03: ≥20 numbered One Piece listings on
the first page of their One Piece collections). The owner pointed out One Piece
needs its own stores, so 121 One Piece specialists and large One Piece retailers,
found by search and through regional store directories and verified the same
way (English, ungraded, numbered, priced in the market's currency), were added
on top: 235 stores — US 73, CA 57, AU 50, UK 30, EU 24, SG 1. Only Shopify
stores are read (that is the scraper). Stores were left out when their One
Piece stock is Japanese or French behind English titles, when their singles
are graded slabs, or when they charge a currency other than their market's.

Singapore stays thin on purpose. Its One Piece shops mostly sell Japanese
cards, or sell through Instagram and Carousell, or don't run Shopify, so SG
visitors get TCGplayer's price as the ≈ reference and an eBay search link. The
big non-Shopify retailers (TCGplayer's own marketplace aside: Troll and Toad,
CoolStuffInc, Chaos Cards, Magic Madhouse, Cardmarket and others) would each
need a scraper of their own.

## 2026-10-03 — Cardmarket is not an EU source (yet)

Cardmarket's public price files carry no card numbers, and One Piece has many
same-name printings (a card, its Parallel, its Manga, its SP, its event stamps),
so name-only matching would price the wrong printing. RiftCompare's written
permission to use the files was also asked for Riftbound. EU prices come from
eurozone stores; TCGplayer's market price is the ≈ reference.

## 2026-10-03 — Box value, not box EV

Bandai does not publish pull rates. An expected-value number built on guessed
odds would look precise and not be, so `/tools/box-value` puts the box price
beside the set's card value and how concentrated it is — facts a buyer can check.

## 2026-10-03 — Price history starts with the first import

TCGCSV's daily price archive answered 403 from here, so there is no backfill:
history, weekly movers and the index start on the first import, and those pages
say when they will fill in.

## 2026-10-03 — Blog posts are computed, not typed

The owner wants an SEO blog like RiftCompare's. Every post here is a function of
the price database: tables, counts, medians and the sentences that quote them
are built when the page renders (`src/lib/blog/posts/`), and a sentence that
needs a fact prints only when the fact exists. That keeps posts accurate as
prices move and avoids publishing hand-typed figures nobody has checked.
Explanations of the game stay to what the cards and TCGplayer's catalogue show.

## 2026-10-03 — Analytics and search engines

GA4 needs its own property (`NEXT_PUBLIC_GA_ID`; nothing renders without it),
with Consent Mode defaults that deny storage in the EEA/UK/CH. Search Console
reuses RiftCompare's service account (`GSC_SA_KEY`) on a new property; a daily
workflow submits the sitemap and reports indexing. IndexNow reuses
RiftCompare's public key (keys are verified per host). Social-media marketing
was explicitly left out.

## 2026-10-03 — The domain is opcompare.app, and the code defaults to it

The owner's domain is `opcompare.app`. It is the default `SITE_URL` in
`src/lib/site.ts` and in every workflow (`vars.SITE_URL || 'https://opcompare.app'`,
`GSC_PROPERTY` defaulting to `sc-domain:opcompare.app`), so a missing or
mistyped variable can never publish canonical URLs, the sitemap or JSON-LD on
another host. The env vars still override it. The apex is canonical and
`next.config.js` redirects `www.opcompare.app` to it whatever the Vercel domain
settings say. `.app` is on the HSTS preload list, so the site exists only over
HTTPS. Vercel's automatic certificate covers that.

## 2026-10-03 — A title that names another printing rules the plain one out

The matcher asked a title for the words a printing's tag carries, but never
the reverse, so a title naming a printing TCGplayer doesn't list fell through
to the plain card: "Koala (3rd Anniversary Stamp) OP13-081", "Rayleigh
(OP14-108) - Unnumbered Promos", "Boa Marigold [OP07 PRE …] Pre-Release Cards"
and "Baby 5 (OP04-032) (V.2) PRB01" were all priced as the base print. Now a
title's stamp, promo, event and reprint words (`PRINTING_WORDS` in
`src/lib/match.ts`) must also appear in the printing's name, tag or set, a
"(V.2)" is never the plain print, and a PRB code names that Premium Booster. A
Premium Booster title with no printing words means the booster's "(Reprint)".
Replayed over the 328k listings then stored, 99.5% were unchanged, 967 moved to
the printing their title names (mostly PRB reprints and Pre-Release / Super
Pre-Release / Anniversary stamps) and 758 that name a printing TCGplayer doesn't
list are skipped. "(Non-English)" titles are now foreign.

## 2026-10-03 — The set a title names decides; aliases are names (review fixes)

A correctness review replayed every stored offer and found:

- **Mangas:** TCGplayer writes the original-set Mangas "(Alternate Art) (Manga)"
  and the Premium Booster ones "(Manga)". So a store's "Zoro OP06-118 Manga
  Rare" fitted only the PRB-01 print and put OP06 listings on a €2,000 PRB page.
  "Manga" now implies the alternate art on both sides, and the set decides.
- **Named sets:** when a title names a set (by code, with an event suffix like
  "OP03 PRE", or by name) that holds a printing of the card, only printings in
  a named set fit. With no printing words, the named set's "(Reprint)" is the
  printing. "[ST-27-OP09-083]" is the ST-27 reprint, not OP09's card.
- **Untagged strays:** a single plain fit outside the number's own set, in a
  set the title doesn't name, is skipped when the number has other printings.
  ("Monkey.D.Luffy (P-001)" is not the Demo Deck card.)
- **Phrases:** "Red Super Alternate Art" and "Super Leader Alternate Art" are
  keys, and a title must say each as one phrase. A stray "Red" (colour) or
  "Leader" (type) no longer picks a $1,700 printing.
- **Slabs and accessories:** TAG/AGS slabs are graded. Acrylic, magnetic and
  protector cases are accessories. A booster case must be written as a case
  ("Booster Box Case", "Case (12 Boxes)"), so "Booster Box (Case Fresh)" is a
  box and an acrylic box case is never a $25 "Booster Case".
- **Aliases:** "(Galdino)", "(Zala)", "(Grandma Nyon)", "(Navy)" and 30-odd
  more character aliases were read as printing tags, which made base cards
  "promos". `foldNameAliases` puts them back in the name. It only folds a token
  that every printing of the number in its own set carries and that stands
  alone on one of them, so "(Box Topper)" beside its untagged twin stays a
  tag. 97 printings change.
- `/market`'s index loaded the OLDEST 730 days, so it would have frozen after
  two years. 401 Games failed every run on a 5,300-product collection past the
  20-page cap; the cap is now 30 pages.

## 2026-10-03 — Plus & Premium: RiftCompare's model, minus the trial

The owner wants subscriptions "similar to RiftCompare", especially for Deal
Finder. Ported as-is:

- **Sign-in:** Google and Discord OAuth only, with a JWT cookie.
- **Tiers and prices:** Plus $2.99/mo or $23.99/yr; Premium $4.99/mo or
  $39.99/yr.
- **Stripe:** hosted Checkout, the webhook (six events, both payload
  generations, extend-only, `past_due` never entitles), the billing portal, a
  daily reconcile, and no Stripe calls on page loads.
- **Deal Finder:** gated in the query. Signed out sees nothing, a free account
  sees the top 3, a member sees everything.
- **Ad-free:** Plus and Premium hide every `[data-ad-placement]`.

What differs:

- **Premium's tool.** It is the Buy List Planner, RiftCompare's Best Basket
  idea: the cheapest single store and cheapest split for the watchlist, per
  market. OP Compare has no deck watch or demand finder to sell.
- **No paid trial or intro offer.** RiftCompare's $1-for-30-days trial is only
  honest with its trial-ending reminder emails, and OP Compare sends no email.
  The trial is the first thing to add once there is a mailer.
- **Prices live in one place.** They live in `src/lib/plans.ts`, and
  `scripts/stripe-setup.ts` creates the Stripe Prices from that table with
  lookup keys, so there are no price-id env vars to drift. Each Price carries
  `site=opcompare` and its tier, so a plan switch in the portal re-reads the
  tier and an old Price keeps its own.
- **Its own Stripe account.** RiftCompare's reconcile matches every
  subscription in its account by email. An OP Compare subscriber in that account
  who also has a RiftCompare login would be granted RiftCompare Premium. OP
  Compare also ignores any subscription not marked `site=opcompare`, and never
  matches by email.
- **The watchlist stays in the browser** for everyone, so there are no free
  limits to enforce.

## 2026-10-03 — History lives in GitHub, not in a history database

RiftCompare keeps price history in a second Neon project whose transfer
allowance it keeps exhausting. The owner wants OP Compare's public history in
GitHub instead. The import now writes it as JSON (`src/lib/history.ts`):

- one append-only file per day,
- 256 bucket files with each product's last two years (what a chart reads),
- `index.json`.

The import workflow commits these to the `data` branch of the public repo with
its own token. The 7/30-day changes and 90-day high are computed from the files
and stored on the Card rows.

Pages fetch the files from raw.githubusercontent.com, pinned to the commit the
import recorded (`Meta.historyRef`). A pinned URL never changes, so the fetch
cache keeps each file for a month, and GitHub's CDN lag on branch names can't
cache a stale file. Postgres keeps only today's prices: no `PriceDay` or
`IndexDay`, and no second database. The `data` branch carries a `vercel.json`
with deployments off, and main's `vercel.json` repeats it, so history pushes
never trigger a Vercel build. The files are also open data, linked from
/methodology.

## 2026-10-03 — Admin: RiftCompare's tools that fit, and mastermisclick@gmail.com as admin

The owner asked for admin features "the same" as RiftCompare's, with
`mastermisclick@gmail.com` flagged as an admin. Ported what OP Compare has data
for: `/admin` (home counts), `/admin/accounts` (search, sign-ups, CSV, manual
grant/revoke, "sync with Stripe now"), `/admin/subscriptions` (metrics for
`site=opcompare` subscriptions only), `/admin/store-health` and `/admin/inbox`
(price reports, store suggestions, feedback, contact), plus the public forms
that feed the inbox.

- **Who is an admin.** `SessionUser.isAdmin` = `User.isAdmin` or
  `isAdminEmail()`. `src/lib/admin-emails.ts` has `mastermisclick@gmail.com`
  built in, so a fresh deploy with no env var already works, and the address
  isn't something a Vercel typo can lose. `ADMIN_EMAILS` REPLACES the default
  when set (`ADMIN_EMAILS=""` removes every address-based admin), so a set
  value must include the owner's address. Read per call, not at module load.
- **One gate, fail closed.** `requireAdminPage()` / `requireAdminApi()` in
  `src/lib/admin.ts` are the only checks, called first by every page and route;
  `tests/admin.test.ts` walks the tree to prove it. Pages answer outsiders with
  the site's ordinary 404 (and empty metadata, so the title doesn't name the
  area); APIs answer 401/403. Session mutations are POST, same-origin
  (canonical origin only in production, plus `ADMIN_EXTRA_ORIGINS`) and JSON,
  and every one is logged with `adminLog`.
- **`ADMIN_TOKEN` is for scripts, header-only.** RiftCompare's `?key=` links put
  a long-lived secret in URLs, history, logs and Referer, and its two gates
  disagreeing caused bugs. Here the token is accepted only as
  `Authorization: Bearer`, needs 32+ characters, and is unset by default.
- **`/admin` is disallowed in robots,** unlike RiftCompare (which feared a
  Disallow hides the noindex and advertises the path). Outsiders get a 404,
  which is never indexed anyway; the path is guessable; and OP Compare already
  disallows `/account`. Admin pages are also noindex (meta and
  `X-Robots-Tag`), never in the sitemap, and send no GA page views.
- **Uncached reads in `src/lib/admin*.ts`.** Owner-only traffic; no
  `unstable_cache`, nothing under `src/app` imports `@/lib/db`.
- **Store health from `ImportRun.summary`.** The per-store results the import
  already records are the history; no snapshot table, no new cron. The same
  pure rules (`src/lib/store-health.ts`) print a report as a step of every
  *Import prices* run (never failing it).
- **Manual grant and revoke amend the entitlement-writer rule.** Besides the
  webhook and the reconcile, `src/lib/admin-billing.ts` may write
  `premiumUntil`, from an admin session only and audited. A grant only extends;
  a revoke is the one explicit exception to extend-only. Neither calls Stripe,
  so a live subscription re-grants itself, and the UI says so.
  `ADMIN_GRANTS` switches both off if the owner wants.
- **The inbox stores no IP and sends no email.** Rate limits key on a salted
  hash of the IP (or the account), never stored; there is no FK to `User` and
  an email only on contact messages. OP Compare has no mailer, so no copy
  promises a reply.

Skipped, and why: `?key=` admin links (above); delete-any moderation (no user
content beyond the inbox); tier floor (no grandfathered cohort); `/admin/premium`
interest clicks, `/admin/clicks` (GA4 covers them); demand, rising snapshots and
`/rising/[token]` (no counters, and snapshots freeze eBay API data); price
alert, deck and free-limit re-derivation (those features don't exist); email
audiences, win-back, price-drop consoles, support tickets and "report fixed"
thank-yous (no email); the feedback Premium reward (a pricing call for the
owner); the public reviews strip and floating feedback widget (deferred); the
store-health snapshot table and Discord cron (the import step replaces it);
consulting, decks, loyalty and store-partner pages (no such product or data);
the `close-inbox-items` script (the admin UI covers it); zod (validation is
hand-written in `src/lib/inbox-rules.ts`).

## 2026-10-03 — Link thumbnails feature the price guide

The owner wants link thumbnails that are "very good featuring the website and
mainly the price guide", and the launch post goes to Reddit, which shows the
homepage's `og:image`. The old root image was an edge-runtime logo card, every
share image rendered in Noto Sans Regular (next/og's only bundled font, so every
bold weight was ignored), and the card image was never served.

- **The default image is the price guide.** `/` and every page without its own
  image show the lockup, "ONE PIECE PRICE GUIDE", "7,255 cards · 231 stores ·
  6 markets" and five real top cards: art, printing, cheapest US price
  (sorted, as on the page), TCGplayer market, number, and store count.
  `/price-guide` has its own file with the same composition, so it survives a
  change to the default. Sets get their own top five (or the release date
  when unpriced), sealed products the box on a white plate with its price,
  cards their art with printing, rarity and per-market prices, blog posts
  their title beside three hero cards.
- **Rows a reader would call wrong are filtered out.** Unfiltered, the top of
  the guide is a US$50,000 single listing and championship promos.
  `pickGuideRows` keeps $10+ standard/alt/manga/SP/treasure printings from
  booster, extra and premium sets with art, no serial/championship/judge/
  prerelease/stamp/signature variants, at least two US stores, and a cheapest
  price within 0.5–1.2× of market (tighter than the site's 1.5× outlier rule,
  because the first row is what a scroller sees), deduped by name; it relaxes step by step
  and draws the fallback below three rows.
- **STORES until the 7-day column means something.** History started
  2026-10-03, so a "7 DAYS" column would read 0.0% everywhere. The last column
  switches to 7-day change on its own once three of the five rows really moved.
- **Real data, cheaply, and never a 500.** Images read only the cached
  `src/lib/data.ts` loaders (`getCatalog`, `getSiteStats`, `getSealedCatalog`):
  no Offer query, nothing prewarmed. `runtime = "nodejs"`, `revalidate =
  21600`, a 6 h CDN header, US prices (an image has no visitor). Any error,
  empty database or unknown slug draws a data-free fallback with a one-minute
  cache, so a blip doesn't stick.
- **Metadata fixes.** Card and sealed pages set `openGraph.images`, which
  blocked their image files; pages now build `openGraph` with `pageOg()` /
  `pageOgOwnImage()` (`src/lib/og/meta.ts`). The root's `og:url` made every
  page claim to be the homepage on Facebook and LinkedIn; each page now sets
  its own canonical path. Share PNGs get `X-Robots-Tag: noindex`, as on
  RiftCompare.
- **Brand fonts bundled.** Luckiest Guy, Archivo 900, Inter 600/700 and
  JetBrains Mono 700 TTFs (OFL/Apache) in `src/lib/og/fonts/`, traced into
  every image function by `next.config.js`, with a magic-byte check and a Noto
  fallback. Layout keeps a safe area (nothing essential below ~575 px, where
  Reddit and X overlay the domain).

Skipped: share images for `/movers` and `/tools/deal-finder` (phase 2, once a
week of history exists, about 2026-10-10), `/premium`, `/stores` and `/market`
(the default fits for now); per-card alt text; a `scripts/render-og.tsx`
renderer script. Known limits: TCGplayer serves "SAMPLE"-watermarked art for
recent sets (the site shows the same), and platforms cache thumbnails
themselves (Reddit forever per post), so check the live image before posting.

## 2026-10-03 — eBay Browse API with OP Compare's own keyset (reverses 'No eBay API at all')

The owner: "I'm planning to create a new eBay API for opcompare so when that
variable is set we have a new 5000 API quota which we can split by region and
allocate based on card price like riftcompare".

- **A separate eBay application.** Browse quota is per application, so OP
  Compare's own app has its own 5,000 calls a day and nothing is shared with
  RiftCompare. The secret names are RiftCompare's (`EBAY_CLIENT_ID`,
  `EBAY_CLIENT_SECRET`) but live only as GitHub secrets on `Specifxx/OpCompare`.
  Pasting RiftCompare's keys would fail silently, so each run compares eBay's
  used count with our own last-24h spend and warns ("another app is spending
  this keyset") when the gap exceeds 300. Everything is off — a green no-op —
  until both secrets exist; keys set but refused fail the run red after zero
  Browse calls, so a revoked keyset can't hide behind green runs.
- **Budget.** Each run spends `min(EBAY_MAX_CALLS = 2200, liveRemaining −
  EBAY_QUOTA_RESERVE = 600)`; two runs (05:37, 17:37 UTC) is at most 4,400 a
  day, leaving the reserve whatever time eBay's day resets — when the live
  count was read. When it can't be (Developer Analytics fails), the run
  assumes `dailyLimit − our own last-24h spend` remains (see "eBay pass review
  fixes" below), so a third run in one eBay day can't pass the limit either. `spendable` starts
  at 0 (RiftCompare's `Infinity` left un-primed callers unmetered). Numeric
  variables go through `envInt`, so an empty GitHub variable is unset, not 0.
- **Value tiers and floors.** TCGplayer's market price decides: singles of
  US$100+ every 24h, singles from US$20 (US$50 in the EU) every 48h, sealed of
  US$30+ every 48h (kinds `matchSealedTitle` can recognise, never loose packs),
  unpriced products only in a 60-day launch window. RiftCompare's US$5 floor
  would cost ~2,490 calls a day per market. Modelled (×1.25 retry for singles):
  US/UK/AU 910 + 120 sealed each, EU 654 + 120, CA 120 sealed, SG 0 — 3,984 a
  day against 4,400 spendable (`tests/ebay-plan.test.ts` pins it; re-counted
  from the OP Compare database: 388 / 409 + 199 / 76 unpriced / ~140 sealed).
- **Region split.** Fixed shares of each run: US 26%, UK 26%, AU 26%, EU (eBay
  Spain; no pan-EU marketplace) 19%, CA 3%. A market's unused share spills to
  the next-highest-priority pairs anywhere, and the market execution order
  rotates daily so no market is always last when eBay's count runs out.
- **Per-pair writes, not RiftCompare's wholesale replace.** A completed search
  upserts (match) or deletes (no match) that pair's `Offer` row and stamps
  `EbayCheck`; anything else touches nothing, so the pair stays due. A run cut
  short can't remove a live price, which is why ~90% of the quota can be
  planned (RiftCompare needs half its quota as headroom because a truncated
  market is discarded). The alarm is S2 slipping past 60h; the fix is a higher
  `EBAY_MIN_VALUE_CENTS`.
- **CA derived, SG 0%.** A native EBAY_CA singles programme would cost ~910 a
  day; CA singles copy the US listing (`ebay_us`, converted to CAD, postage
  unknown) only when the seller is in the US or Canada. EPN has no Singapore
  programme, so SG keeps its search link.
- **Wider seller-location filter than RiftCompare's.** CN, HK, TW, KR and JP
  sellers are rejected: Japanese One Piece dominates eBay and is often titled in
  English. Count the English listings this costs on the first runs.
- **Matching.** Identity is `matchCardTitle` over the FULL index (or
  `matchSealedTitle`), then plausibility, then RiftCompare's cheap-outlier prune;
  the eBay-only filters (junk words, number ranges, sealed words on a single
  unless its own printing or set names them — Judge Pack, Box Topper, Premium
  Booster) live in `ebay-match.ts`. Queries are the number and one name word,
  with a server-side price floor 5% under our plausibility floor in the market
  currency.
- **Aggregation and UI.** `low<M>` includes eBay; `stores<M>`, homepage stats,
  the Buy List Planner and "hot store" inbox flags don't. A stale eBay row is
  dropped, not shown as sold out. eBay rows rank by item price among the stores,
  with an eBay button, the postage eBay states ("postage at checkout" when
  unknown, never "delivered") and the EPN tag `oc-<mkt>-ebay-<page>-product`.
- **History step.** `lowUS` in the history series steps down on the day eBay
  starts, as RiftCompare's did.
- **Setup order.** The schema sync (`Offer.shippingCents`, `EbayCheck`) runs
  by hand before the release that carries this code: the card and sealed
  loaders select the new column even with eBay off, and only the store import
  syncs the schema while the eBay workflow is gated off. The Marketplace
  Account Deletion route ships first; its two Vercel variables must be set
  before the release that carries it; then the eBay app, its notification
  test, the production keys as GitHub secrets, and a `only_market=US
  max_calls=50` smoke run (docs/SETUP.md §6a). The route must stay deployed
  while the keyset exists.

## 2026-10-03 — eBay pass review fixes (before the keys exist)

A review of the eBay pass (the entry above) found ways to spend the quota for
nothing and ways to show a wrong price. Fixed before any key exists:

- **A failure breaker.** A search that fails without a 429 (4xx, 5xx,
  timeout, network) is charged and its pair stays due, so one broken thing (an
  outage, a keyset not approved for Browse, a filter eBay rejects) would have
  spent the whole 2,200-call budget twice a day on a green run. Ten failed
  searches in a row, or more than half of 50+, now stop the run, which goes
  red (`FailureBreaker`, `ebayRunVerdict` in `lib/ebay-plan.ts`). So does a run
  that spent calls and completed nothing.
- **Spend is always recorded.** A run that throws records `spent` too, and a
  running pass saves it every 100 pairs, so a timeout kill can't hide spend
  from the next run's foreign-spend check.
- **Bounds on the variables.** A negative `EBAY_QUOTA_RESERVE` is 0. An
  `EBAY_MAX_CALLS` above `(liveLimit − reserve) / 2` is lowered to it, so the
  first run after eBay's reset can't take the second run's share. With the
  live count unknown, the budget is `min(cap, dailyLimit − reserve − our
  last-24h spend)`: eBay's current day began less than 24h ago, so our spend
  in it is in that window. This can skip a run when Analytics fails right
  after two full runs; that is the safe direction.
- **Foreign spend is loud.** The warning is a GitHub `::warning` annotation,
  and such a run spends at most 50 calls. It still cannot fire before
  RiftCompare's own pass has spent that day.
- **The plan's real shape.** Simulated over two weeks, the 24h and 48h tiers
  settle into a 4-run cycle of 2,200 / 2,200 / 2,200 / ~800 modelled calls
  (`tests/ebay-plan.test.ts`, "steady state"). The daily average fits, but
  three runs in four plan exactly the cap, so if the real retry rate is above
  25% S1/S2/P1 pairs slip in those runs before the model says. Expected in
  week one; the alarm stays S2 past 60h.
- **Unpriced products need a reference.** With no TCGplayer market price, a
  launch-window product had no price guard at all: a US$3 "Orica" was the
  eBay price of an unpriced OP18 Manga. Now it is searched only when a non-eBay
  offer exists (the cheapest in any market, in USD — RiftCompare's
  `trustedRef`) at or above the tier's floor; that reference sets the server
  floor and the 0.3× (singles) / 0.5× (sealed) guard, and at least 3 listings
  must survive, with a head under half their median dropped.
- **Sibling sets.** A Premium Booster "Manga" or "Alternate Art" has the same
  printing keys as the original set's, so a title naming neither set went to
  the number's home set — and on eBay that is often the cheaper reprint
  (US$1,300 for a US$3,999 OP01-120 Manga). eBay titles must now name the
  target's set when a same-tag printing exists in another set. 53 of the 996
  searched singles are affected; their canonical titles still match.
- **Delivered price.** A US$4.50 item with US$25 postage was "Cheapest" at
  US$4.50. A listing is rejected when postage exceeds max(item price, US$15)
  or the delivered price fails the plausibility ceiling. On equal delivered
  prices, known postage wins.
- **eBay-only wording filters** (`lib/ebay-match.ts`; `match.ts` unchanged):
  country names (Japan, China, Korea, Thai), French (VF, FR, Version
  Française), fakes (Orica, Fan Art, Reproduction, Metal Card, Unofficial);
  slabs without a space or from other graders (PSA10, BGS9.5, ARS 10, ACE 10)
  and eBay's "Graded" condition; lots and quantities; "U Pick"/"Choose";
  damaged, creased, signed and misprinted copies. A word the product's own
  name, printing or set carries is allowed, which is what lets the 12 Wanted
  Posters match at all.
- **Never search what can't match.** A printing whose own canonical title
  ("One Piece {name} {number} ({printing}) {set} {code}") fails the eBay
  screen is skipped at plan time and counted in the log: the Japanese-version
  anniversary promos, Playmat/Binder/PSA Magazine promos and same-tag twins in
  one set (52 printings, ~200 calls a day across four markets).
- **Copy follows the data.** The eBay sentences on the methodology, home FAQ,
  about and editorial pages appear only after a successful eBay run in the
  last 3 days (`getSiteStats().ebayLive`), and the price board's only when it
  shows an eBay row. With no keys the site reads as it did before.
- **Workflow.** The gate is its own job outside the import's concurrency
  group, so an unconfigured run never enters it; the secrets are on the two
  steps that need them, not the job (`npm ci` never sees one).
- **Guards.** `tests/no-ebay-api.test.ts` also covers `svcs.`/`apiz.ebay.com`
  and `SECURITY-APPNAME`, and fails on any import of an eBay module from
  outside `src/lib/ebay*.ts` in any form (dynamic, re-export, require).

## 2026-10-03 — Store matching: SKU numbers, canonical set names, strict DON!!, and the store count

A coverage study replayed every product of today's 235 stores (473,810
listings, variant SKUs included) through the matcher and listed what it missed
and what it got wrong. Each fix below was measured on that replay before it was
adopted, each has its real titles in `tests/match.test.ts`, and none loosens a
rule: every new path still needs exactly one printing to fit.

- **SKU card numbers** (`skuCardNumber`, `matchCardBySku`). BinderPOS-style
  stores title singles "Shanks [Legacy of the Master]" and keep the number in
  the variant SKU ("OP12-007-EN-NF-1", "op17-105-Normal-707116"). A
  numberless title borrows it only when every SKU agrees on one number and no
  SKU is marked JP/CN/KR/FR, and the title must still pick one printing.
  Strict: a title ending in a `[Set]` the catalogue doesn't know is skipped,
  and the matched printing's set must canon-equal it. Without that, 7% of SKU
  matches were wrong ("Helmeppo [Starter Deck: Black Smoker]" priced as the
  OP card, "Blast Breath [Best Selection Vol.1]" as the plain ST04 print).
- **Canonical set names** (`canonSet`). Stores carry TCGplayer's older set
  names: "Starter Deck: Black Marshall.D.Teach", "… Release Event" without
  "Cards", "Super Pre-Release" first or last. The canonical form drops the
  "ST-nn:" prefix and the deck number, puts "super pre release" first and
  drops a trailing "cards"; the name path tries it as a fallback, and a
  title's trailing `[Set]` names a set when the canon forms agree (which also
  stops "Monkey.D.Luffy (ST21-001) [Starter Deck EX: Gear 5]" going to the
  Learn Together deck). A key naming two products is still no key.
- **Strict DON!!** (`matchDonTitle`). A DON!! title must name the set (code or
  name, the longest name winning: "Vol. 2" is PRB-02), say every word of the
  printing's TCGplayer name with Gold both ways, and say nothing the printing
  lacks: "(V.n)", Alternate Art, Manga, Special Foil, Double Pack, or a
  promo/event word. "DON!! Card (Alternate Art) - Romance Dawn" was the
  prototype's one wrong-printing pattern (OP01 has no plain AA DON!!); the
  reverse rule skips it. Exactly one printing must fit.
- **Smaller rules.** "Alternative Art"/"Alt. Art" is the alt key; Full Art
  against Alternate Art is decided by the phrase the title says (only when it
  says one of them, and a Parallel is never dropped); "Binder Set" is a promo,
  not a binder; "(OP07 Special)" and "Special Rare" are SP; a rarity glued to
  the number ("OP06-085UC") and a lone "(112)" beside one set code ("(OP17)")
  are numbers; "OP15 Release Event" is the RE set code.
- **Wrong prices fixed.** "OP08P" (a store's promo/stamp code), "Best
  Selection", "Box Topper" and "Extended Art" are printing words: a printing
  must say them too, so "Robson (OP08-013) OP08P" and "Izo (OP01-033)
  (Extended Art)" are no longer the plain card (~200 listings, now skipped). A
  "Dash Pack" single is not a Booster Pack. The PRB DON!! "<30% of market"
  drop is policy and stays.
- **One pipeline, truthful misses.** `matchStoreProduct` runs number → name →
  DON!! → SKU → sealed for the import and `scripts/probe-stores.ts` alike. A
  miss names the path that got furthest (`sealed-ambiguous`, `don-no-set`,
  `sku-unknown-set`, `name-unmatched`, `not-sealed`) instead of filing sealed
  and name-path misses under the card reason `no-number`, so admin store
  health shows what actually failed. `implausible-price` is unchanged.
- **`stores<M>` counts real stores only.** The aggregate counted every
  non-eBay row, TCGplayer included, while its comment said real stores, and
  the card and sealed pages counted eBay rows as stores. Now `stores<M>` is
  `store:` rows only and the pages count the same (`isStoreSource`). `low<M>`
  is still the cheapest listing of any source, so a tile, the booster-box
  table and the share images say nothing about stores when the low is
  TCGplayer's or eBay's ("Cheapest US listing" rather than "Cheapest of 0
  stores"). The homepage, the where-to-buy table and the share image's
  header count TCGplayer as one of the sellers we track, on purpose, and
  still do.

Measured on the replay (in-stock card printings priced per market, old → new):
US 6,112 → 6,269, AU 5,545 → 5,737, UK 3,651 → 3,845, CA 5,923 → 6,012,
EU 3,609 → 3,646; +672 (printing, market) pairs, of which 169 are over US$20,
203 US$5–20, 166 US$1–5, 130 under US$1. In-stock store offers 162.2k →
175.2k. 356 previously matched listings moved printing, all to the printing
the title names (mostly "Alternative Art" titles that had been priced as the
base card, older starter-deck names, Full Art vs Alternate Art and Dash Pack
singles); 251 were dropped, 199 of them "OPnnP" titles and the rest Best
Selection, Box Topper, Extended Art and Dash Pack listings.

A local full import with the old code and then the new (same stores, an hour
apart) priced in stock: US 6,112 → 6,269, AU 5,545 → 5,736, UK 3,651 →
3,846, CA 5,923 → 6,009, EU 3,609 → 3,646 printings; in-stock store offers
162.2k → 175.1k. With the new count, 703 US printings have a low (TCGplayer)
and no store: `storesUS` is 6,269 where it had read 6,969.

## 2026-10-03 — Plus/Premium surfaces at RiftCompare parity: dialog, header Pricing, nudges, beacons

The owner asked for full functional parity with RiftCompare and "pricing at the
very top". Ported, adapted to One Piece:

- **One dialog, opened from every wall.** `PlanProvider` (root layout) +
  `PlanDialog` + `PlanButton({surface, tier})`. The dialog opens on the LOWEST
  tier that unlocks the wall (Deal Finder: Plus; Buy List Planner: Premium),
  uses the shared `TierComparisonTable`, and its button follows the visitor:
  member → billing portal / tools; Stripe unconfigured → the same "Opening
  soon" /premium shows (unchanged owner state); signed out → `/login?next=
  /premium?go=<tier>-<interval>`, which PricingCards' existing `?go=` logic
  turns into checkout; signed in → the one checkout path (`startCheckout`,
  shared with PricingCards). `checkoutOpen` reaches the layout as
  `stripeEnabled()`, an environment read, never a session read: the root
  layout still never reads the session.
- **Pricing in the header from 400px**, hidden for members (the `oc_adfree`
  hint hides it at first paint, `useMe()` after). To fit, the header shows the
  hat mark without the wordmark below `sm` (390px already overflowed by 25px
  before this change), the right cluster's gap is 2px below `sm`, and the
  desktop links don't wrap. The rail's foot link and the phone menu's pinned
  link are hidden for members too; the avatar menu keeps its entry.
- **/premium:** pricing cards directly under a one-line H1, two columns at
  every width (both buttons in the first 390×844 screen), "Cancel anytime ·
  secure checkout by Stripe", the proof line (renders nothing until the Deal
  Finder track's `/api/premium/proof` answers with ≥ 5), a member view in
  place of the cards (subscription from `/api/premium/subscription`, read
  client-side so the page stays static), "What you get" from `PLAN_FEATURES`,
  the comparison table, a visible FAQ with FAQPage JSON-LD, and Product JSON-LD
  with one Offer per tier. Prices, features and trial policy untouched; no $1
  month, no price-rise banner.
- **Nudges: RiftCompare's rules, unchanged numbers** (`lib/nudge-gate.ts`,
  `nudge-timing.ts`, `nudge-runtime.ts`): the slide-in is for signed-in
  non-members only, while checkout is open, from the 3rd page view, on an
  account ≥ 48 h old (`/api/me` now returns `createdAt`), 12 s after
  eligibility at a quiet moment (no open dialog — `body[data-oc-dialog]` or any
  `[aria-modal=true]` —, no scrolling, no typing), once per session, 7-day
  snooze after a dismissal, 14 days after a click, never after two dismissals.
  Skipped on /login /premium /tools /watchlist /account /admin. The annual
  offer needs a monthly subscription ≥ 2 months old with the yearly Price set
  up. Signed-out visitors get only in-page `InlineSignupPrompt`s (card pages,
  /movers, /price-guide), never a corner card.
- **Switch to yearly** (`/api/premium/switch-to-annual`): same-origin POST,
  Stripe `subscriptions.update` to the tier's yearly lookup-key Price with
  `proration_behavior: "always_invoice"`. It never writes entitlement; the
  webhook/reconcile stamp the new period, extend-only, as for every change.
  503 with a plain message while Stripe isn't configured.
- **CardConversionCta promises only what OP does.** RiftCompare's says "we'll
  email you when it drops"; OP's watchlist is browser-only with no email, so
  the copy says the card joins the watchlist. No `PremiumNudgeCard` ("4 cards
  you watch are underpriced"): it needs a server-side watchlist.
- **Beacons are live, unlike RiftCompare's.** RiftCompare switched its click
  beacon off to save history-DB egress; OP's two tables (`ClickEvent`,
  `PremiumClick`) are one small insert per click into the operational DB and
  are read only by `/admin/clicks` and `/admin/premium` (uncached,
  `lib/admin-clicks.ts`). One global listener (`OutboundBeacon`) reports any
  `a[data-retailer]` click, so new shop links are counted without wiring.
  Rows hold the retailer key, page type, card/sealed slug, market and the
  account id if signed in — never an IP, URL or user agent. Both routes are
  rate-limited per hashed IP, validate against fixed patterns
  (`lib/click-event.ts`, `lib/nudge-surface.ts`) and always answer 204.
  Since "Fixes after the parity integration" below: same-origin only, and
  rows are kept 90 days (the import prunes them).

## 2026-10-03 — Plus/Premium review: Keep, yearly switch in the member card, no year billed to a leaver

A review of the Plus/Premium parity work against RiftCompare changed:

- **The member card on /premium gets RiftCompare's one-click actions.** A
  subscription set to end shows "Keep Plus/Premium" (`/api/premium/resume`:
  same-origin POST, clears `cancel_at_period_end`/`cancel_at`, charges nothing,
  never writes entitlement — the webhook does). An active monthly one with the
  yearly Price set up shows "Switch to yearly" (the existing
  `/api/premium/switch-to-annual`). RiftCompare's intro-coupon branch on Keep
  is not ported: OP Compare has no intro offer.
- **A year is never billed to someone who chose to leave.** The annual offer
  (`annualOfferEligible`) now needs an ACTIVE subscription that is not set to
  end, and `switch-to-annual` answers 409 for one that is. Before, a monthly
  member who had cancelled could be nudged into paying twelve months up front.
- **The annual nudge keeps its timer across navigation** (it depends on "past
  the 1st page", not the view count, as in RiftCompare), and skips /premium
  and /account, which carry the same switch in the page.
- **"Upgrade to Premium" for a Plus member only where it can work:** the
  member card shows it only for a Stripe subscription, and the dialog's Plus
  branch says "Plan changes open when subscriptions do" while Stripe is not
  configured, instead of a billing-portal button that can only fail.
- **/browse gets the signed-out InlineSignupPrompt** (RiftCompare has one on
  its card list), after the pagination; the card page's conversion box is
  hidden at first paint for a returning member (the `oc_adfree` hint).

## 2026-10-03 — Card QuickView and the card page's affiliate layout (RiftCompare parity)

The owner wants RiftCompare's interactions one to one. RiftCompare opens most
card taps in a QuickView popup, highlights eBay and TCGplayer directly under the
price comparison, and pins a buy bar on phones; OP Compare linked every card to
its page, showed TCGplayer's market price as one grey footer sentence with no
link, and sent the card-details TCGplayer link out untagged (no commission).

- **QuickView: one provider, one link component, one cached JSON.**
  `QuickViewProvider` is mounted in the root layout inside `CountryProvider`
  and reads no session and no cookie (the layout rule stands). Every card
  surface links through `CardQuickLink` (`CardTile`, `MoverList`, the price
  guide's rows and stats, set pages, `/cards/all`, the card page's related
  tiles): a real `/card/<slug>` href for crawlers, new tabs and modifier
  clicks; a plain left click opens the dialog; with no provider it is a link.
  Data comes from `GET /api/card/[slug]`, which reads only the self-cached
  `getCardDetail` (the card page's own loader — an open costs a Data Cache
  read, never a query) and is shaped by `quickViewPayload`
  (`src/lib/quick-view.ts`): every market's top five open rows, already
  affiliate-tagged on the server (the partner-id env vars never reach the
  browser), every market's eBay search and the TCGplayer link; ~10 KB, CDN
  10 minutes, market-independent so one response serves everyone and a market
  switch needs no second request. Hover/focus prefetches it.
- **The dialog has an address.** `history.pushState` puts `/card/<slug>` in
  the URL bar without navigating (Next 14.2 patches pushState and copies its
  own state in, so the page underneath is untouched): the link can be shared,
  Back closes, Forward reopens, and visiting the URL renders the full page.
  An open that arrives while a close's `history.back()` is still pending is
  queued until the popstate lands — otherwise that popstate would close the
  new dialog, the "open it again quickly and nothing happens" bug. Links
  inside the dialog are plain anchors (full loads), so no client navigation
  leaves a stray `/card/` entry; any other route change closes it.
- **`Dialog.tsx` (RiftCompare's ui/Dialog, ported)**: portal, refcounted scroll
  lock (with scrollbar-gutter compensation) and `body[data-oc-dialog]`,
  Escape closes the topmost layer only, Tab trap, focus returned to the
  opener, and a click on the empty space around the panel closes it
  (RiftCompare's backdrop sits under the centring wrapper and never got it).
- **Card page order, top to bottom** (RiftCompare's "Pushing eBay clicks"):
  phones get `CardTopBuy` (cheapest open listing + Buy) under the name; the
  board; the **eBay fallback block directly under the board** whenever the
  market has no eBay row ("Search eBay for <card>" in eBay blue, RiftCompare's
  copy, pre-release copy for an unreleased set), else the board's own "More
  listings on eBay" strip; then **`TcgMarketPrice`** ("TCGplayer market price
  · reference", local ≈ figure with the US$ beside it, "Check on TCGplayer →"
  through Impact) in place of the footer sentence; then **`EbayCardBanner`**,
  a card-contextual "Find <card> on eBay" house banner labelled Ad with
  `data-ad-placement`, so ad-free members never see it. The fallback and the
  TCGplayer block are buy paths, not ads, and stay for members. Sealed pages
  get the same fallback and TCGplayer block. A card from an unreleased set or
  with no listing in any market also gets `EbayBuyCta` above the board.
- **One ranking for every buy surface.** `marketRows`/`cheapestBuyRow` are the
  board's rule (in stock, the market's currency, item price first), used by
  the board, the QuickView, `CardTopBuy` and `CardStickyBuyBar`, so the bar
  can never name a different store from the board's #1 row. The sticky bar
  shows only once the top block has scrolled above the viewport and hides
  while the board is on screen; hidden, it is `inert`.
- **Price guide rows** get a TCGplayer button (the card's product page —
  ids are TCGplayer product ids — with its US market price in US$) and an eBay
  search button, built in a small client island from the row's raw fields so
  the long affiliate URLs are not serialised twice per row. The table is
  fixed-layout and drops columns by width instead of scrolling sideways.
- **Click tracking.** Every outbound link on these surfaces carries
  `data-retailer`, `data-page`, `data-card` (slug) and `data-surface`; the GA
  `buy_click` beacon now sends `card` and `surface` too. The Buy List
  Planner's links are tagged on the way out (`tagPlanLinks`), so its TCGplayer
  picks earn like the board's.
- **Price history in the popup** (RiftCompare shows it there too): the API
  adds the card's last 90 days from `getProductHistory` — the card page's own
  series, read from the GitHub history file through the fetch cache, so no
  database — trimmed by `quickViewHistory` to a few hundred bytes. The shared
  `LineChart` gained a `width` (a narrower viewBox draws its labels legibly
  in the popup) and a left gutter sized to its longest label (four-figure
  US$ values were clipped), and stops keying two x labels alike when there
  are only two days (a React duplicate-key warning).
- **Search opens the popup, like RiftCompare's.** A card hit in `CardSearch`
  (click or ArrowDown + Enter) opens its QuickView, so the visitor keeps the
  page and the results; modifier clicks and sealed hits stay links. Card
  links on the leaders, colour, Box Value and blog pages go through
  `CardQuickLink` too.
- **TCGplayer banner** (RiftCompare's `TcgplayerAd`) under the eBay banner on
  the card page: "Shop One Piece singles & sealed" through Impact, labelled
  Ad, `data-ad-placement`. While the phone buy bar shows, `body[data-oc-buybar]`
  adds bottom room so the bar never covers the footer's last lines.
- **Not ported:** RiftCompare's live eBay listing carousel and Graded tab
  (OP's eBay pass stores one listing per pair; more would cost Browse calls
  from OP's own quota — the owner's decision), RiftCompare's one-click
  price-drop alert in the popup (OP has no server-side alerts; the popup's
  Watch button is OP's equivalent), "Add to collection" (OP has no
  collection), and a sealed QuickView.
  `tests/quick-view.test.ts` pins the payload, the ranking and the wiring.

## 2026-10-03 — Deal Finder: RiftCompare's three views; TCGplayer is the reference, never the buy side

The owner wants one-to-one parity with RiftCompare. The parity audit found OP's
Deal Finder broken in the US: `biggestSavings` ranked `Card.low<M>` against
TCGplayer's market price, and `lowUS` is usually the `tcgplayer` Offer row —
TCGCSV's `lowPrice`, TCGplayer's lowest listing of ANY condition. 988 of 1,115
US "deals" (89%) were TCGplayer measured against itself, 40 of the top 60 were
thin promo printings, and the % sort with a 60% ceiling pinned the list to the
ceiling. Ported RiftCompare's Deal Finder (its `lib/arbitrage.ts` rules) instead:

- **Three views, one URL builder.** `?view=` tcg (default, "Underpriced vs
  TCGplayer"), ebay ("Cheapest on eBay", free for everyone, signed out
  included) and vs-ebay ("Underpriced vs eBay"). Every link goes through
  `hrefFor` (`src/lib/deal-finder-href.ts`, ported as is; `mine` has only
  "watch" because OP has no binder).
- **TCGplayer is the reference, never the buy side.** The buy side is each
  market's stores plus eBay (`dealFinderSources`); a URL naming `tcgplayer` is
  dropped (`resolveBuyKeys`). In the US the `tcgplayer` row is used only as a
  VETO: a store or eBay price at or above TCGplayer's own lowest listing is not
  a deal (`scoreVsTcg`). Floors: buy ≥ 300 minor units, ≥ 100 below market,
  ≤ 75% below (a mismatch, not a deal). Sorted by money below market (then %),
  with % as the option. Same data, US: 189 cards instead of 1,115, led by real
  store listings (Kaido OP17-062 Manga at Hobbiesville, US$699 vs US$1,081.63).
  OP's `tcgplayer` row is any-condition (RiftCompare's is cheapest English NM),
  so the veto can drop a store a played TCGplayer copy undercuts; that errs on
  the side of listing fewer deals.
- **eBay on delivered cost.** Deal Finder compares an eBay row on item + stated
  postage, on the item price alone ("+ postage") when none is stated, and a
  stated postage wins a tie. This is Deal Finder's own comparison; the card
  page's price board still ranks every row, eBay included, by item price.
  Canada's eBay rows (`ebay_us`) are US listings with unquoted international
  postage: off the default buy side (selectable, labelled "eBay US + intl
  postage"), and Canada has no eBay comparison. Singapore has no eBay singles
  feed. eBay views explain themselves when eBay isn't being collected
  (`getSiteStats().ebayLive`) and offer eBay searches instead.
- **Cheapest on eBay / Underpriced vs eBay** guards: eBay (or store) ≥ 100,
  gap ≥ 50, gap < 80% of the reference. In the US the Cheapest on eBay
  alternative includes TCGplayer's own lowest listing (buyable there).
- **Data.** `getDealInputs(country)` — one raw query per market, reduced in
  Postgres to `[id, storeMin, tcgLow, ebayCents, ebayKnown]` tuples (US 6,969
  rows ≈ 160 KB), same 72 h freshness as `aggregate()`; `getStoreMins` for a
  picked store subset (Plus); `getDealOffers(country, ≤25 ids)` for the page's
  live listings. Every row shows the LIVE listing's own price, condition and
  link, re-scored with the same predicate and dropped if it no longer
  qualifies. `low<M>` stays the browse/card headline; it is no longer a deal
  input. `biggestSavings`, `DEAL_MAX_SAVING_PCT`, `MAX_GAP_PCT`,
  `savingVsMarket` and `DealList` are gone.
- **Access unchanged** (`dealAccess`): signed out — no query on the gated
  views, a locked preview with eBay searches beside it; free account — the
  first 3 rows of the default ranking and "N more cards on this list" with the
  real total; Plus — every row, store picker, sort, paging, "only my cards".
- **Only my cards** needs the watchlist, which lives in the browser: the
  `?mine=watch` chip renders a client island that POSTs the watched slugs to
  `/api/deal-finder` (Plus only, uncached), which runs the same ranking with the
  filter applied before paging.
- **Homepage** "Today's Top Deals" is RiftCompare's: Biggest savings (the
  default ranking sorted by %, 4 rows + the real total; non-members see 1 and
  "Unlock N more with Plus"; the page carries only that one row and members
  fetch the rest from `/api/top-deals/savings`, see "Fixes after the parity
  integration" below), Price drops
  and — with no demand signal to build Rising Cards from — "Biggest 7-day
  climbs", free. Budget tabs use RiftCompare's per-market thresholds.
- **/market/records** is the free cross-market board: cheapest in-stock STORE
  prices (never TCGplayer's listing or an eBay ask) compared across markets at
  the reference FX rate, ranked by money saved (≥ 5 units, 20–80%), plus 90-day
  TCGplayer-market records (a "high" needs a month of history and a rise).
  `/api/premium/proof` returns `{ country, dealCount }` from the same ranking.

## 2026-10-03 — Tools parity: /tools, the deck price calculator, selling fees and the landing pages

RiftCompare's free tools and SEO pages, ported to One Piece (parity audit §3.5
and §6). What is not obvious:

- **The deck pricer reads the catalogue, not the database.** `/api/deck/price`
  parses (`lib/deck.ts`, pure, `tests/deck.test.ts`) and resolves every line
  against the cached `getCatalog()`; only the resolved printings' offers are
  read, through the cached per-card `getCardDetail()` (at most 80 per request,
  rate-limited per IP). No new query sits on a request path.
- **A number means its standard print.** `4xOP01-120` prices the base print
  (lowest TCGplayer id among standard prints); a Parallel, Manga or SP is chosen
  with the line's printing switch, which writes `#<productId>` into the list so
  the share link and the Buy List Planner get the same printing. `_p1`/`_p2`
  (deck-builder exports) pick the Nth parallel. A name without a number is
  matched to the number with the most printings and shown as a guess; an
  unmatched line is listed, never dropped.
- **Copies are assumed available.** Stores publish in-stock, not quantities, so
  a line of four is four times the store's price, and both /deck and the
  planner say so. eBay rows never fill a deck line (the Buy List Planner's
  rule): many sellers behind one `source`.
- **/deck's "buy each card where it's cheapest" is free; the planner stays
  Premium.** The per-card cheapest store is what every card page already
  shows; the planner's value is the best single-store orders and the condition
  floor. A free account now gets its planner TOTAL (RiftCompare's free Best
  Basket taste): `/api/buy-list` returns only the total and counts unless the
  account is Premium, so no store name, pick or link leaves the server.
- **Minimum condition.** `lib/buy-list-condition.ts`: store rows by their
  recorded grade (unstated = Near Mint, as a store's headline price means);
  TCGplayer's row is its lowest listing across every condition, so it is left
  out at "NM only" and "LP or better" instead of being assumed mint.
- **Selling fees are dated and sourced, or blank.** Rates checked on
  2026-10-03 on the marketplaces' own pages where they loaded: eBay US (13.25%
  of the whole sale to $7,500, 2.35% above, $0.30/$0.40 per order), eBay UK
  private sellers (no final value fee). TCGplayer's help page refused the fetch;
  its 10.75% / $75 cap / 2.5% + $0.30 comes from a 2026 fee comparison citing
  the February 10, 2026 change, and links to TCGplayer's page. Cardmarket, eBay
  Australia and eBay Canada are left for the seller to enter (RiftCompare's
  rule: a stale percentage is worse than none).
- **Keywords come from card text.** `Card.effect` is real (6,674 of 7,255
  printings), so `/keywords` exists: `getCardText()` reads one row per card
  number (DISTINCT ON) and caches only keyword slugs and types, never the text.
  A card "has" a keyword when the bracket appears in its text, including cards
  that gain it; the page says "whose text has". Definitions are short
  paraphrases of the Comprehensive Rules with no rule numbers cited.
- **Store pages count "cheapest" in SQL.** `getStoreStats()` aggregates every
  store row against the market's `low` in one query (live = in stock and
  refreshed in 72 h). Store pages under 10 live listings are noindex and left
  out of the sitemap.
- **Leader pages** link "cards for this deck" by shared type within the
  Leader's colours (every colour of the card is one of the Leader's), a safe
  subset; they are a starting point, not a decklist, and the page says so.

## 2026-10-03 — Tools review: deck prices from store listings, condition floor is Premium

- **A deck line is priced from its store listings, not the catalogue's low.**
  `Card.low<M>` folds in eBay asks (lib/import.ts), so /deck could show an eBay
  price beside a link to a dearer store and count an eBay ask in a "buy at the
  cheapest store" total. `lib/deck.ts storeLows()` takes each market's cheapest
  in-stock store or TCGplayer offer from the card's cached offers; the shared
  link's unfurl prices the same way, so the og:title and the page agree. The
  printing switch's option prices still read the catalogue's low (loading
  every printing's offers per line would multiply the per-card reads).
- **The minimum condition is a Premium control, as on RiftCompare.** A free or
  Plus account's total is any condition (the API ignores a floor it sends) and
  says how many of its cheapest copies are played or TCGplayer's any-condition
  low (`cheapestGrades`). Premium starts on "LP or better" and the last choice
  is remembered in the browser. /api/buy-list is rate-limited per account.
  RiftCompare's "5 free totals a day" is not ported: OP's rate limiter is
  per-instance memory, so a daily cap would not hold.
- **/deck gained RiftCompare's search-to-add and "find it" for unmatched
  lines**, through /api/search's hits and an `add: {slug}` on /api/deck/price
  (the server turns the slug into the canonical list line).
- Paged facet and keyword pages carry their own `?page=N` canonical and og:url;
  a store page with nothing matched is noindex like a thin one; fee deductions
  and losses read "−$1.50", never "$-1.50".

## 2026-10-03 — Search, recently viewed, chart, filter chips, watch drawer and blog shop strip (RiftCompare parity)

Ported from RiftCompare's SearchBar, RecentlyViewedRail, PriceChart/Sparkline,
Filters/ActiveFilters, WatchlistDrawer and ArticleShopStrip, adapted where OP
Compare's data or rules differ.

- **Search matching** (`lib/search.ts`, pinned by `tests/search.test.ts`).
  Punctuation is a space and quotes split words, so "Monkey.D.Luffy",
  "monkey d luffy" and `Eustass"Captain"Kid` → "captain kid" all match; a
  squashed query ("monkeydluffy") matches the squashed name. A query word must
  match the START of a word in the card's text (name, number, printing,
  rarity, type, set); four letters or more may also match inside a word. This
  is stricter than the old substring rule on purpose: "nami sp" used to hit
  every name with "sp" inside it. A card number anywhere in the query narrows
  by the remaining words ("OP05-119 manga"). Nicknames (big mom, blackbeard,
  doffy, akainu …) are tried IN ADDITION to the typed words, mapped to one
  distinctive printed-name word ("big mom" → "linlin" finds Charlotte Linlin
  and Kaido & Linlin), so an alias can add results but never remove one.
  Ranking weights are unchanged (value still beats print type), with a bonus
  for words that hit the name. A query with no match gets up to three real
  names within a small edit distance ("Did you mean"), closest first, then the
  name with most printings — never invented names.
- **No match → eBay search.** As on RiftCompare: an affiliate eBay SEARCH for
  the typed words on the visitor's own eBay, labelled as a search with a
  paid-link line. No listing is claimed.
- **Recently viewed and recent searches** are localStorage only
  (`lib/recently-viewed.ts`, 12 cards, 5 searches, defensive parsing). The
  card page records through ONE island (`<RecentlyViewed record>`), which also
  shows the rail; the search box shows both when empty, the watchlist page the
  rail. QuickView should also record (integrator: call `pushRecentCard` from
  QuickView's open, as RiftCompare does).
- **Interactive chart without breaking LineChart's props.** Pages pass a
  `format` function, which cannot cross into a client component, so the
  server half formats every point and each range's axis ticks and the client
  island (`LineChartInteractive`) only draws. Range tabs are offered only when
  the history is longer than the range. History holds US market and US low
  only, so there are no per-market series to show; the chart does not invent
  them.
- **Sparklines read history files, not the database.** `getSparklines` (the ux
  block at the end of `lib/data.ts`) reads the same GitHub bucket files as the
  card chart, one per distinct bucket, capped at 48 ids, through the fetch
  cache; no `unstable_cache`, no Prisma. Used on /movers (hidden in the
  three-column layout between lg and 2xl, where it would crush names) and in
  the watchlist page and drawer.
- **Filters apply instantly, URL is the state.** `BrowseFilters` is a client
  form with an optimistic copy of the query string (RiftCompare's pattern);
  `FilterChips` removes one filter per tap. Both write the one canonical query
  from `lib/filter-chips.ts` (fixed key order, CSV multi-values, defaults and
  `page` dropped; old repeated-key links still parse). It stays a real GET
  form, so without JavaScript the bottom button submits it; with JavaScript
  that button is the phone's "Show results". Price boxes apply on Enter or
  blur. /cards is a hub of links into /browse, so the chips live on /browse.
- **Watch drawer, no sign-in wall.** OP Compare's watchlist is browser-only,
  so the drawer (header heart with a count, `WatchDrawer.tsx`) shows the list
  directly, where RiftCompare's asks to sign in; the copy promises no
  price-drop email because OP Compare sends none. It is self-contained (no
  provider in the root layout, which still reads no session); anything can
  open it with `openWatchDrawer()`. /watchlist stays the deep link.
- **Blog shop strip from the post itself.** Posts are built from data, so the
  strip reads the post's unrendered React tree (`components/blog/mentions.ts`)
  for the cards and products it names — CardLite props and /card or /sealed
  links — in order of first mention, hero cards first, capped at six cards.
  Each row shows the live cheapest price in the reader's market and an
  affiliate eBay search ("Search eBay", never "Buy"). No list to maintain.
- **/search?q=** redirects to /browse?q=, the results page the WebSite
  SearchAction already names.

## 2026-10-03 — UX parity review fixes

- **Enter in a /browse price box now applies it.** With JavaScript the filter
  form has no submit button (the bottom bar becomes a `type="button"` "Show
  results"), and a form with two text boxes and no submit button gets no
  implicit submission, so Enter did nothing. The price boxes now handle Enter
  themselves; blur still applies too.
- **Market adjectives take the right article.** "a Australian listing" read
  wrong in the filter panel, its chip and on /sets. `withArticle()`
  (`lib/filter-chips.ts`) gives "an Australian" and "a US / UK / European".
  The price chip reads "From A$5", "Up to A$20" or "A$5–A$20" instead of an
  infinity sign or a zero.
- **The blog shop strip finds products in tables and the summary.** The box
  post names its boxes in the summary and in `SimpleTable` rows (arrays of
  cells holding links), which the first walk skipped, so a post about boxes
  showed only singles. Every prop is now walked for links and card objects,
  and the strip is titled "Shop this post" when it lists products.
- Small fixes: tabbing out of the search box closes its list; the watch
  drawer's focus trap pulls focus back in after an unwatched row disappears;
  the watchlist puts the printing on the sub-line so a long name cannot hide
  it on a phone; chart range tabs are 44px tall on touch screens, as on
  RiftCompare.

## 2026-10-03 — Integrating the five parity tracks

The premium, quickview, deals, tools and ux branches were merged in that order,
keeping both sides of every conflict. The calls that were not mechanical:

- **Layout nesting:** CountryProvider > QuickViewProvider > PlanProvider, so a
  QuickView's buttons can open the plan dialog and every corner nudge still
  yields to the QuickView's `aria-modal`. No session read was added.
- **/leaders rows** open each Leader's own page (tools), not a QuickView;
  the card links on `/leaders/[slug]` are CardQuickLinks instead.
- **Card search** keeps the ux rewrite: each card row is a CardQuickLink and
  Enter clicks the row's anchor, so QuickView opens with no search-specific
  QuickView code.
- **The chart** keeps the ux interactive chart (it already measures real
  pixels and sizes its gutter); QuickView's `width` is only the width drawn
  before the wrapper is measured.
- **Buy List route** keeps the tools version (it tags links with the planner's
  `tagPlanLinks` and adds each basket's store label); its rows
  carry quickview's `data-card`/`data-surface` and PlanButton's
  `gate:buy-list` surface.
- **Premium proof:** `/api/premium/proof` answers `{country, deals, dealCount}`
  (one number, two names) and PremiumProofLine reads `deals`, falling back to
  `dealCount`. The default list counts eBay listings too, so the proof line no
  longer says "at a real store".
- **Deal Finder's "N more cards"** goes through Upsell's MoreWithPlan with the
  real count; there is no second count line.
- QuickView records the card in "recently viewed" when it opens, as the card
  page does. Home trending links open QuickView. The card page's card number
  no longer breaks at its hyphen. "a {adjective} store" copy uses withArticle.

## 2026-10-03 — Fixes after the parity integration

Verification of the integrated branch found these; the calls that were not
mechanical:

- **Lists close in the bubble phase.** The search dropdown's rows, its
  recently viewed chips and the watchlist drawer closed in `onClickCapture`,
  which unmounted the row before CardQuickLink's `onClick` ran, so a mouse
  click or tap followed the href instead of opening QuickView (Enter worked,
  because it clicks the anchor itself). They close in `onClick` now, after the
  link has handled the click; `tests/quick-view.test.ts` forbids
  `onClickCapture` in those three files.
- **The homepage's Plus rows are limited on the server.** The page used to
  carry four "Biggest savings" rows and hide three in the browser, against
  "gated rows are limited in the QUERY". `getTopDeals` now returns one savings
  row plus the real total (the cached HTML is still the same for everyone),
  and a member's browser asks `/api/top-deals/savings` (session + `isPremium`
  per request, uncached, backed only by the self-cached loaders) for the four.
  This departs from RiftCompare, which hides rows in the browser.
- **Beacon retention: 90 days.** `ClickEvent` and `PremiumClick` had no
  pruning. The import (twice a day) now runs `pruneBeacons` (non-fatal), the
  admin reports read only the last 90 days (no all-time scan), and both beacon
  routes refuse cross-site posts (`sameOrigin`). OP Compare has no account
  deletion yet; when it gets one, it must null `userId` on both tables.
- **A link names its card.** OutboundBeacon prefers the anchor's `data-card`
  to the page path, so clicks from Deal Finder, the deck pricer and a QuickView
  opened on another page are attributed to the right card; Deal Finder's and
  the deck pricer's links now carry `data-card` and `data-surface`.
  `/admin/clicks` links a sealed slug to `/sealed/`.
- **`/deck?list=` metadata** shares `/api/deck/price`'s per-IP budget (40 a
  minute) before its card loads, and unfurls generically past it, rather than
  pricing from the catalogue's low (which counts eBay and would quote a
  different total than the page).
- **Header "Pricing" stays a link to /premium**, as RiftCompare's is; opening
  the plan dialog there instead is the owner's call.

## 2026-10-03 — Wave-2 schema: watch/alert/collection/deck/support/eBay-panel tables, additive

Wave 2 makes OP Compare a one-to-one copy of RiftCompare's member features,
and every track codes against one schema, landed first and then frozen (the
foundation track owns `prisma/schema.prisma` for the whole wave).

- **Added, all additive** (`prisma db push`, no backfill): `PriceAlert`,
  `AlertMute`, `SealedWatch`, `DeckWatch`, `Notification`, `CollectionCard`,
  `Counter`, `NewsletterSubscriber`, `SetReleaseAlert`, `PublishedDeck`,
  `RisingSnapshot`, `SupportTicket`, `EbayListing`, `EbayGradedListing`; on
  `User` the activity, country, signup-source, share-id, basket-prefs and
  welcome-email columns and the relations; on `Card` `searchCount`,
  `viewCount`, `lastViewedAt`; `ClickEvent.entry`, `PremiumClick.source`,
  `Feedback.email`.
- **RiftCompare's shapes with OP's ids.** `Card.id` and `Sealed.id` are Int
  TCGplayer product ids, `User.id` a cuid, the default market `"US"`. A sealed
  watch keys on `Sealed.id` (RiftCompare: a group key), a published deck on a
  leader card id plus a `leaderSlug` of name and number.
- **`PriceAlert.userId` is nullable** so the anonymous (email-only) watch can be
  enabled later; a signed-in watch carries the account's email. The unique key
  is RiftCompare's `(email, cardId, market)`.
- **Email is off until configured, and the schema says what was delivered.**
  `lastNotifiedAt` is set only when an email was actually sent;
  `lastFlaggedAt` when an in-app `Notification` was written instead;
  `confirmSentAt` is the outbox stamp for a confirmation.
- **`Feedback.email` reverses "keeps no email" for Feedback only.** It is an
  optional reply address the visitor types, never shown publicly (RiftCompare
  has it). Price reports and store suggestions still keep none;
  `tests/inbox.test.ts` pins both halves.
- **Card view/search counters are a per-request write** — one `UPDATE` per
  counted view — the documented exception to "no per-request writes", for
  RiftCompare's popularity ranking. The tools track owns the counting and its
  throttle.
- **Still no history in Prisma.** Price, demand and rising history stay files
  on the `data` branch. Not added (deferred): trial columns,
  `UserDigestOptOut`, `AnnouncementOptOut`, `EbayAuctionListing`.
- The eBay panel tables are written ONLY by `scripts/ebay.ts` after a
  completed search (CLAUDE.md, eBay); pages read them through `data.ts`.

## 2026-10-03 — Wave-2 design tokens, fonts and the main container (RiftCompare parity)

Owner: "the font and everything needs to be the same". OP Compare now carries
RiftCompare's design system byte for byte, with one deliberate difference.

- **Fonts are RiftCompare's.** Inter (body, preloaded), JetBrains Mono
  (numerals, not preloaded) and Fraunces 600/700/900 for h1–h3 and
  `.rb-eyebrow`, as next/font variables on `<html>`; `<body>` is
  `min-h-screen bg-ink-950`. Archivo (as `--font-riftbound`, RiftCompare's
  variable name, kept so the CSS stays one diff) is the homepage's own import
  under `.rb-display-sans` (the design track adds it). Luckiest Guy and the
  `font-brand` family are gone from the site; they stay only in the share-image
  fonts (`src/lib/og/fonts`, pinned by CLAUDE.md).
- **Tokens are RiftCompare's.** `tailwind.config.ts` and `globals.css` are
  copies of RiftCompare's: graphite ink neutrals, the #f4f6f8 light theme, gold
  #caa85a, up/down, every chromatic shade, the motion tokens
  (`src/lib/motion-tokens.ts`: 120/200/320/150 ms, one ease-out curve, the z
  scale with menu 95 and modal 120), the `.pg-*` price-guide classes, the
  coarse-pointer 48px floor and the reduced-motion block kept last.
- **The one difference: the brand ramp stays Straw Hat red** (500 #d92b33, 600
  #b11f27, 400 themed 255 107 107 / 176 22 30). Red takes WHITE ink (white on
  #d92b33 is 4.8:1, near-black about 4.4:1), so `.btn-primary` is
  `bg-brand-500 text-[#ffffff] hover:bg-brand-600` (RiftCompare: dark ink,
  hovering lighter), the light-mode dark-ink and hover overrides for it are
  dropped, and an unlayered `.bg-brand-500.text-ink-950 { color: #fff }` lets
  RiftCompare markup that writes dark ink on a brand fill (the current page
  cell, an active menu link) be copied verbatim. The owner may still choose
  RiftCompare green; then this paragraph and the brand hexes are the whole diff.
- **Retired OP-only vocabulary.** The `straw` token became RiftCompare's `gold`
  (RiftCompare uses gold for its Plus/Premium surfaces as well as foil), and
  `.eyebrow` → `.rb-eyebrow text-slate-500`, `.link` → `text-brand-400
  hover:underline`, `.prose-op` → RiftCompare's article and about-page classes
  (`src/components/prose.ts`), `.data-table` → RiftCompare's plain table
  classes, `.btn-straw`, `--hero-sea`, `.sea-grid` and `animate-bob` deleted.
  `brand-300` stays undefined, as on RiftCompare.
- **Theme: RiftCompare's cookie.** `src/lib/theme-shared.ts` (a `theme` cookie,
  one year, Lax; the boot script always stamps `data-theme`) replaces
  `src/lib/theme.ts`; the boot script moves an old `op:theme` localStorage value
  into the cookie once and removes it. `ThemeToggle` is RiftCompare's (icon and
  row variants, an `oc:theme` event, the theme-color meta kept in step). The
  default is LIGHT, not RiftCompare's dark (see "Light theme is the default"
  below): `<html data-theme="light">`, `resolveThemeMode` falls back to light,
  dark only from the cookie or a migrated `op:theme` of `dark`, and
  `viewport.themeColor` is the light page colour #f4f6f8.
- **ui primitives are RiftCompare's** (`src/components/ui/{Dialog,EmptyState,
  SegmentedTabs,Skeleton,Toast,Tooltip}.tsx`), with OP's `data-oc-dialog` body
  flag. Wave 1's `components/Dialog.tsx` is a thin re-export (default z
  `overlay`, as QuickView sits on RiftCompare), and PlanDialog uses the shared
  refcounted scroll lock, modal flag and topmost-only Escape, so a plan dialog
  opened over QuickView releases neither early.
- **The layout owns the container.** RiftCompare's shell: a "Skip to main
  content" link, `<div class="pl-[var(--sidenav-w)]"><main id="main-content"
  class="container-app min-w-0 py-6">`, and the footer ad zone in its own rail
  wrapper. Every page dropped its outer `container-app` and `py-*`; a full-bleed
  band uses RiftCompare's CinematicHero breakout (`left-1/2 -mt-6 w-screen
  translate-x-[calc(-50%-var(--sidenav-w)/2)]` with the rail reserved inside).
  The admin bar became a hairline at the top of the content column.
- **Not done here, on purpose:** the header, rail, phone menu, footer, logo,
  CardTile, homepage and 404 bodies are the design track's. The root layout
  still reads the country cookie (`getCountry()`) until that track moves the
  market to the client as RiftCompare does.

## 2026-10-03 — Wave-2 free limits, shared limit modules and the watchlist store

- **Free limits: 10 watched cards, 50 portfolio cards.** This REVERSES "The
  watchlist stays in the browser for everyone, so there are no free limits to
  enforce" (Plus & Premium entry above), because the owner asked for
  RiftCompare parity ("all the premium features"). The numbers and the rules are
  RiftCompare's (`src/lib/free-limits.ts`): only adding a NEW card is refused at
  the limit, nothing held is ever lost (grandfathering), any paid tier is
  unlimited and never counted, and the refusal is a structured 402. The
  enforcement lands with the member and collection tracks' routes. Flagged for
  the owner.
- **One home for tier numbers.** `src/lib/tier-limits.ts` holds every tier
  constant another wave-2 track enforces (`FREE_RISING_ROWS` 3,
  `FREE_DEMAND_ROWS` 10, `PREMIUM_DEMAND_ROWS` 25, `FREE_BASKET_TOTALS_PER_DAY`
  5, `SET_GAP_CHUNK` 200) and re-exports `FREE_DEAL_ROWS` and the free-limit and
  alert numbers (`src/lib/alert-limits.ts`: 25 Plus targets, 10 Premium deck
  watches, 10 Plus sealed watches with a hard cap of 200). No other module
  redeclares them.
- **Sealed watches are checked "twice a day"** (OP's import cadence, not
  RiftCompare's four reads) and **no market has an at-RRP alert**
  (`SEALED_RRP_MARKETS = []`) until OP Compare has an MSRP table.
- **`src/lib/use-watchlist.ts`** is RiftCompare's module-level store (one
  shared promise, subscribers, optimistic watch/unwatch with rollback, the
  free-limit 402 handed to `onLimit`, `invalidateWatchlist`) with OP's ids
  (numbers) and a second, signed-out branch: the watched set is the card items
  of localStorage `op:watchlist` (WatchButton's format), written by
  watch/unwatch with no request at all. A card counts as watched by id or, for
  older local items that carry none, by slug. Signed in, it reads
  `/api/alerts/watchlist?ids=1` (the member track's route; until then a 404 is
  an empty list). The merge of the local list into the account is the member
  track's. Unlike RiftCompare's, a subscribed store also follows `oc:me`
  (fired by `invalidateMe()` on sign-in, sign-out and plan changes): it drops
  its state and loads again, so the header count and every heart switch
  between the local and the account list without a reload, even where a caller
  forgets `invalidateWatchlist()` (the account menu's sign-out did).
- **`trackEvent` sends to GA4 only** (`src/lib/analytics.ts`) and is a no-op
  without `NEXT_PUBLIC_GA_ID`; RiftCompare also mirrors to Vercel Analytics,
  whose custom events are billed.
- **`getEmailStatus()`** (`data.ts`, block `wave2:foundation`) reads Meta key
  `email`, cached like `getHistoryRef`; anything but `"on"`, and any read error
  (caught outside the cache), is `"off"`. Pages decide what to promise from it.

## 2026-10-03 — Egress: the wave-2 per-user libraries

The accounts exception in CLAUDE.md now names
`src/lib/{watchlist-server,collection-server,collection-share,set-owned,
notifications,sealed-watch,deck-watch,published-decks-server}.ts`: per-user or
per-request, uncached, `select`-limited, called only from `/api/*` routes and
account pages (`/watching`, `/dashboard`, `/profile`, `/portfolio/**`,
`/c/[token]`), never from the root layout or a public page. The rule that made
the exception safe still holds: nothing under `src/app` imports `@/lib/db`.
`tests/app-no-db-import.test.ts` now checks every import shape (alias,
relative path, re-export, dynamic `import()`, `require`) and that the root
layout imports none of the per-user libraries.

## 2026-10-03 — Light theme is the default (reversed 2026-10-24: "Dark theme is the default again")

**Decision.** OP Compare now opens in the light theme. The root layout renders
`<html data-theme="light">`, and the boot script switches to dark only when the
visitor has chosen dark with the toggle (`op:theme` = `dark`). Dark stays fully
supported.

**Why.** The owner asked for light by default. This departs from RiftCompare,
which defaults to dark; the wave-2 design port (RC's `theme-shared.ts`) must
keep light as the default when it replaces `src/lib/theme.ts`.

Kept through the wave-2 theme port (2026-10-03): RiftCompare's
`src/lib/theme-shared.ts` replaced `src/lib/theme.ts`, and its default was
flipped to light (`DEFAULT_THEME`); `tests/theme.test.ts` pins the light
fallback, the server-rendered attribute and the light theme-colour.

## 2026-10-03 — "N stores" counts TCGplayer again (never eBay)

**Decision.** Every store count (`Card.stores<M>`, the card and sealed pages'
"In stock at", the tiles) counts each in-stock seller the price comparison
shows except eBay: every tracked store plus TCGplayer. `isStoreSource()` is
`!source.startsWith("ebay")` and the aggregate filter is `NOT LIKE 'ebay%'`.

**Why.** The owner saw a card listing Wulf Gaming and TCGplayer in its
comparison while the header said "1 store". RiftCompare's `computeMarket`
counts every in-stock retailer in the comparison, TCGplayer included. This
reverses the stores-only count from "Store matching: SKU numbers, …" earlier
today; eBay stays out per CLAUDE.md ("never counted as a store").

## 2026-10-03 — Workflows push the schema through `scripts/db-push-safe.sh`

**Decision.** The import and eBay workflows run `scripts/db-push-safe.sh`
instead of a bare `prisma db push`. It retries with `--accept-data-loss` only
when every warning Prisma prints is "A unique constraint covering the columns …
will be added"; any other warning (a dropped column or table, a type change) still
fails the run.

**Why.** The wave-2 schema adds `User.collectionShareId @unique`, a new nullable
column whose rows are all NULL. Postgres lets any number of NULLs share a
unique index, so nothing can be lost, but Prisma still demands the flag, and the
first import after the merge failed before touching the database. Passing the
flag unconditionally would also let a real drop through unattended.
## 2026-10-03 — More stores: 119 Shopify + ShadowPOS/Ecwid/BigCommerce adapters

**Decision.** The registry grows from 235 to 386 stores: 119 Shopify stores
from a third, per-market verification pass, 30 ShadowPOS stores (US), one
Ecwid store (Mighty Toys, AU) and one BigCommerce store (Grand J Games, AU).
`StoreInfo` gains `platform` (omitted = `shopify`) and, for Ecwid,
`ecwidStoreId`; `fetchStoreListings()` (lib/store-import.ts) picks the reader.
Every reader returns the Shopify listing shape plus the listing's own URL, so
each listing goes through the same `matchStoreProduct`, best in-stock variant,
market-currency, plausibility and 72 h staleness rules; a read that fails
keeps the store's existing rows, as a failed Shopify collection does, and says
why (`note`, shown on /admin/store-health with the platform).

- **Shopify: 127 verified lines, 120 stores.** Seven RiftCompare-overlap lines
  duplicated the market files by host and myshopify domain and were registered
  once. Manathril (US) was then removed: 3 listings in stock, and its sold-out
  rows priced at ~30% of TCGplayer's market (78 refused as implausible).
  Added per market: US 40, CA 51 (incl. La Crypte), AU 12, UK 7, EU 9. The
  Shopify reader's page cap rose from 30 to 40 × 250: Card Brawlers' One Piece
  collection is 7,355 products, exactly past the old cap.
- **ShadowPOS** (lib/shadowpos.ts): `/api/advanced-search?game=onepiece&
  inStockOnly=true`, the storefront's own search, 100 products a request; the
  title is TCGplayer's ("Absalom (OP06-081 — Alternate Art)") and the set
  name goes in trailing brackets, the shape the matcher already reads. The
  payload states no currency, so the reader refuses a non-US store
  (tests/stores.test.ts pins that every ShadowPOS store is US). The shops share
  the platform's servers: at most two are read at once, pages a second apart.
  Evolution Games (evolutiontcg.com, TX) is `evolutiongamestx`, not the UK
  `evolutiontcg`; the two Lotus Games are different shops (CT, MT).
- **Ecwid** (lib/ecwid.ts): app.ecwid.com/api/v3 with a public token read from
  the storefront HTML on every run (the first one /profile accepts; on Mighty
  Toys that is an app's public token, which Ecwid publishes for client-side
  catalogue reads), sent as a Bearer header. /profile's currency must be the
  market's or nothing is read. The store's own robots.txt disallows its `/api/`
  path (Ecwid's generated list); the API host's robots.txt is empty.
- **BigCommerce** (lib/bigcommerce.ts): the server-rendered category page,
  `?limit=100&page=N` (Grand J Games: ~50 requests for ~5,000 singles), title,
  price text ("22.00$ AUD", any other ISO code is refused) and the "Add to
  Cart" / "Out of stock" button. Its URLs end in TCGplayer product ids; that
  is not used — the title goes through the matcher like every other.
- **WooCommerce** (lib/woocommerce.ts): ported from RiftCompare (Store API,
  `currency_code` checked per product, a variable product's top price as Near
  Mint) and tested, but **no store registered**: the only One Piece candidates
  were collectstoys.com (French-edition set names, English not established)
  and kadomart.com.au (SiteGround captcha on the first request).
- **nopCommerce** (lib/nopcommerce.ts): built and tested — category pages with
  the store's own "Stock Status = In Stock" filter (`?specs=<id>`), every price
  required to carry the market's symbol — but Unicorn Cards (UK) is **not
  registered**: it prices in the visitor's location's currency (a US runner is
  served USD), and the currency switch (/changecurrency) is disallowed by its
  robots.txt. Only curl's and Googlebot's user agents get GBP; we do not
  impersonate either.
- **Skipped**: GameNerdz (BigCommerce, ~6,000 numbered URLs): its category
  grid is rendered client-side (StorePass), so reading it means one product
  page per card, ~6,000 requests a run. The same goes for the sitemap +
  JSON-LD stores (chobanovgamesltd.com, cardgamecorner.com — which also asks
  ClaudeBot for a 10 s crawl delay — card-z.com, tcg-cards.nl, magictime.it,
  asheretrocollectibles.com) and nakamagames.com (PrestaShop, language only on
  the product page). gate-to-the-games.de (JTL) stocks English OP01–OP03 only,
  mixed with Japanese pages. None is polite and bounded at twice a day.

**Measured** (local full import against the same TCGCSV catalogue, before →
after; "printings" = cards with an in-stock store listing updated in the last
72 h):

| Market | Stores in registry | Stores with stock | Printings in stock | In-stock store offers |
|---|---|---|---|---|
| US | 73 → 143 | 73 → 143 | 6,269 → 6,451 | 52,306 → 83,948 |
| CA | 57 → 108 | 57 → 108 | 6,014 → 6,355 | 54,071 → 99,234 |
| AU | 50 → 64 | 49 → 63 | 5,737 → 5,826 | 43,889 → 55,158 |
| UK | 30 → 37 | 29 → 36 | 3,847 → 3,886 | 11,907 → 13,549 |
| EU | 24 → 33 | 22 → 31 | 3,645 → 3,787 | 12,983 → 21,225 |
| SG | 1 → 1 | 0 → 0 | 0 → 0 | 0 → 0 |

ShadowPOS: 16,198 listings read, 14,478 matched, 14,429 in stock (49 US
printings are in stock only there). Grand J Games: 4,981 read, 3,984 matched,
2,354 in stock. Mighty Toys: 746 read, all matched, 318 printings (it lists
copies as separate products). Every new store matched at least 16 listings; the
full import took 13 minutes (8 before). PokéBox (AU, an existing store) failed
on a different collection in each of the two runs; it also failed in two
earlier runs today, so it is not this change.

## 2026-10-03 — Wave 2 design track: RiftCompare's chrome, card tile and homepage

**Decision.** The header (`NavbarShell` + a server `Navbar`), the desktop rail
(`SideNav`), `nav-groups.ts` in RiftCompare's shape, the phone menu
(`MegaMenuProvider` + `CinematicNavMenu`), the ⌘K launcher, the account menu
(`UserMenu`), `CountrySwitcher` / `CountryHeroToggle` / `RegionToggle`, the
footer, `BrandLogo`, `Breadcrumbs`, the card tile, `Pagination` /
`SortSelect` / `PageSizeSelect`, `Reveal` / `CountUp` / `template.tsx` /
`RouteLoading`, the 404 and error pages, `AuthForm`, consent-gated analytics
and the feedback widget are RiftCompare's markup and classes, rebranded. The
homepage is RiftCompare's page section for section, and `/au /uk /ca /sg /eu`
are its region homes. `MobileMenu`, `CountrySelect`, `MarketPills`,
`AuthButtons`, `Wordmark` and `BrandLockup` are gone.

**Deliberate differences from RiftCompare.**
- *Brand.* `BrandLogo` masks `/logo-mask.svg` (the straw hat with the band cut
  out, so it still reads as a hat in one colour) with the red ramp
  `#ff6b6b → #d92b33`. Every active fill on red (the phone menu's current
  link, the current page, the region toggle) uses white ink.
- *Pricing in the header* stays hidden for Plus/Premium accounts (wave 1's
  rule), through `HeaderPricingLink` (a `PremiumNavLink`).
- *The rail* highlights only the most specific matching link. RiftCompare's
  prefix test lit `/cards` and `/cards/all` (and `/market` + `/market/records`)
  at once; OP Compare has more nested rail links.
- *No games, no "For stores", no Riftbound-only pages* in the nav. Routes the
  other wave-2 tracks build (`/watching`, `/dashboard`, `/portfolio`,
  `/tools/best-basket`, `/guides`, …) are linked now;
  `tests/nav-routes.test.ts` lists them in `IN_FLIGHT` and fails once one of
  them exists, so the integrator empties the list after the merges.
- *The country picker* has no UK GBP→EUR display toggle, and the signed-in
  `preferredCountry` sync is not ported (`/api/me` carries no market yet).
- *Consent.* OP Compare has no CMP, so `useConsent()` takes the no-CMP path
  (grant after 2.5 s) for Vercel Analytics only. Unlike RiftCompare it does not
  push a gtag consent update on that path: OP Compare's region-scoped GA
  defaults (analytics denied in the EEA, the UK and Switzerland) must stand when
  nobody was asked. GA4 now sends page views only from `GAPageViewTracker`
  (`send_page_view:false`), never on `/admin`. Speed Insights is not shipped.
- *Login.* `AuthForm`'s perks are what a free account really gets here
  (Watchlist, Binder, Top 3 deals) and no line promises an email. OP Compare
  was always OAuth-only, so the "signed up with a password before?" note is
  dropped. The Plus/Premium dialog's signed-out state embeds `AuthForm`
  (`compact bare`), so a visitor signs in without leaving the dialog.
- *Feedback.* `/api/feedback` takes the widget's optional reply address
  (validated, stored in `Feedback.email`, never public). It is a manual reply
  address, like the contact form's, not an email capture for sending.

**The static root layout.** The layout no longer calls `getCountry()`: the
chrome renders for `DEFAULT_COUNTRY` and `CountryProvider` resolves the
market on the client from the `country` cookie, its localStorage mirror, then
one `/api/geo` call (RiftCompare's model). A visitor whose stored market
disagrees with the region home they open is sent to their own. Pages that
price server-side still call `getCountry()` themselves; `CardTile` takes their
`country` as a prop, and falls back to the provider's market on the static
pages.

## 2026-10-03 — The homepage: one cached HTML for six markets

**Decision.** `/` (and each region home) is ISR, hourly, with no cookie or
session read. It carries every market's hero stats and Today's Top Deals and
the client shows the visitor's. The data is composed from the cached loaders
in `data.ts` (block `wave2:design`): `getHomeStats()` reuses `getSiteStats()`
and the catalogue (no new query), stores = in-stock `store:*` sources plus
TCGplayer in the US, never eBay.

- **"Most popular" needs a real counter.** `getPopular()` reads the most
  searched cards (`Card.searchCount`, written by the tools track). Until six
  cards have a count, the tab is labelled "Chase cards" (the newest booster's
  most valuable printings) and nothing says "most searched".
- **"Recently updated"** diffs the two newest daily history files
  (`history/days/*.json`, already in the fetch cache) on TCGplayer's market
  price, with RiftCompare's outlier guard (+300% / −80%) and a US$1 floor at
  both ends, where a few cents read as a huge percentage.
- **"Biggest movers"** is TCGplayer's 7-day change, one worldwide figure.
- **"Explore the database"** shows the twelve newest booster and extra-booster
  sets (two rows of six) with New / Coming soon chips, then the six colours;
  every other set is one link away.
- **FAQ claims are built from constants** (`src/lib/home-faq.ts`): the markets
  and currencies from `COUNTRY_LIST`, the cadence from `IMPORT_CADENCE`, and eBay
  listings only while the eBay pass is live. `tests/home.test.ts` pins them.

## 2026-10-03 — The watchlist moves into the account (wave 2, member track)

**Decision.** A signed-in visitor's watchlist is RiftCompare's: one
`PriceAlert` row per (card, market) written by `/api/alerts/watchlist`
(`src/lib/watchlist-server.ts`), shown at `/watching` and in the header
heart's right-hand drawer. The free limit (10 distinct cards) is enforced
there: a NEW card on a free account at the limit is a 402 that opens the
upgrade panel beside the heart that was tapped. Target prices ("Notify me at
$__") are Plus (25) and Premium (unlimited). Sealed watches are Plus (10) and
Premium (hard cap 200), keyed by `Sealed.id`.

- **Signed out keeps its hearts.** RiftCompare's signed-out heart asks for an
  email; OP Compare cannot honour one (no mailer), so a signed-out heart saves
  in this browser (`op:watchlist`) with a toast, and the drawer shows that list
  under "Sign in to sync and get alerts".
- **The merge on sign-in.** On the first signed-in load, `use-watchlist.ts`
  posts the local CARD items to `/api/alerts/watchlist/merge`, which resolves
  them through the cached catalogue (unknown slugs skipped), imports at most
  200 and GRANDFATHERS them — no free-limit check on the import, so nobody
  loses a heart by signing up; the limit applies to adds after it. On success
  the card items leave localStorage and `op:watchlist-merged` records the
  account; a failed merge leaves them for the next load. Any later local card
  items (a sign-out and back in) are merged the same way rather than stranded.
  Sealed items stay local for a free account (sealed watches are Plus) and are
  listed under "Sealed — saved in this browser" on `/watching`.
- **The start price is never eBay.** `startPriceCents` is seeded from the
  cheapest in-stock, fresh (36 h) `store:%` or `tcgplayer` Offer for the pair —
  never `Card.low*`, which includes eBay (`src/lib/watch-baseline.ts`,
  `baselineWhere`). To be replaced by the collection-alerts track's
  `alert-price` helper at integration if it lands.
- **Deal Finder "only my cards" and the basket's watchlist source** read the
  account's watches server-side (as RiftCompare's `readUserCardIds` does), plus
  any slugs still in the browser.
- `/watchlist` and `/account` are NON-permanent (307) redirects to `/watching`
  and `/profile`; robots.txt no longer disallows them — the personal pages carry
  a noindex meta instead, which a Disallow would hide.

## 2026-10-03 — Alerts are in-app until a mailer exists; the heart wears a dot

**Decision.** Every member surface promises an email only when
`getEmailStatus()` is "on" (`/api/me` carries it as `emailOn`; the card page
reads it directly). While it is off: the drawer says "we'll flag it here", the
target field says "We'll flag it on your watchlist when a store has it at $X or
less", `/watching` shows live "At your target" and "New low since you started"
chips (computed from the cached price the row shows), the pause banner and
snooze chips are hidden, the price-drop CTA says "Watch this price — we'll flag
it on your watchlist when it drops (Plus: at your own price)" and offers no
email-only door. The alert run's `notify()` rows are the delivery: a "Recent
alerts" panel on `/dashboard` (last 10, mark read) and a small brand dot on the
header heart while any is unread.

**Why.** RiftCompare delivers by email and removed its notification bell; with
email off, OP Compare's notifications are the only delivery, so they need a
surface. The dot is an OP divergence, flagged for the owner. The unread count
rides `/api/me` (one indexed count, signed in only) and refreshes on window
focus — never a 60-second poll.

## 2026-10-03 — Plan changes happen in the app; the portal keeps its switch

**Decision.** `/premium`'s member card is RiftCompare's SubscriptionActions:
"Upgrade to Premium" (`/api/premium/upgrade`, `proration_behavior:
always_invoice` — the prorated difference is billed now and the tools unlock at
once), "Switch down to Plus" (`/api/premium/downgrade`, `create_prorations` —
the unused part is credited to the next invoice; takes effect now), "Switch to
annual" and "Keep <Tier>" (`/api/premium/resume`). Each route acts only on the
caller's own active OP Compare subscription (`ourSubscription()` refuses
anything not `site=opcompare`), is idempotent on the tier read from the live
Price, keeps the subscriber's interval, and never writes `premiumUntil`: the
webhook restamps it from `customer.subscription.updated`. The quoted price
follows the interval (`plan-switch-price.ts`, from `/api/me`'s `interval`,
one memoised, time-boxed Stripe read per Plus customer, `billing-state.ts`).

**The portal.** RiftCompare turned plan switching OFF in its portal because a
portal switch skipped its intro coupon and ended trials. OP Compare has neither,
so `scripts/stripe-setup.ts` leaves `subscription_update` on for self-service.
One difference to know: the portal prorates an upgrade with
`create_prorations`, so an upgrade made THERE unlocks Premium at once but bills
the difference at renewal, whereas the in-app button bills it now. Owner's call
whether to turn the portal switch off.

## 2026-10-03 — Sign-in is a step inside checkout; checkout is attributed

**Decision.** Every signed-out "Get Plus/Premium" (the cards, the Plan dialog)
goes to `/premium/start?tier=&plan=&src=&back=`, which IS the sign-in step
(provider buttons with `next=` itself) and, signed in, opens Stripe through
`/api/premium/checkout` (CheckoutLauncher, one session per mount). Old
`/premium?go=plus-year` links forward there. The checkout route accepts the
surface that sent the buyer (validated by `isPlanClickSurface`, remembered in
sessionStorage across the OAuth round trip, `src/lib/premium-surface.ts`) and a
`back` path (`sanitizeBackPath`, with funnel loop guards), stamps both on the
Session and subscription metadata, returns to `back` on cancel, and records a
`PremiumClick{source:"checkout"}` row — `/admin/premium` shows "Started
checkout by surface". `/premium/welcome` checks `metadata.kind === "oc_premium"`
and the owner before confirming, lists "Just unlocked" from TIER_COMPARISON and
sends the member to `/dashboard` (the new sign-in fallback) or back.

## 2026-10-03 — The tier table is RiftCompare's eighteen rows

**Decision.** `TIER_COMPARISON` (`src/lib/plans.ts`) is RiftCompare's
`TierRow[]` with all eighteen rows, every number the enforced constant from
`src/lib/tier-limits.ts` (now the home of `FREE_DEAL_ROWS`, re-exported by
plans.ts, so the table can import the constants without an import cycle), and
the pricing cards carry RiftCompare's four bullets each. Prices are unchanged.
OP wording: "OP Compare Index"; the sealed row promises restock and price
alerts "checked twice a day" with no at-RRP claim (no MSRP table); the deck
watch "alerts" rather than "emails".

**Caveat for the owner.** Several rows describe tools other wave-2 tracks are
building in parallel (portfolio and set tracker, Rising Cards, Best Basket's
plan, Demand Finder, the deck watch). The plan put all eighteen rows in now for
parity; until each track merges, those rows describe features that are not yet
live on this branch.

## 2026-10-03 — Attribution, activity and the referral capture (reward off)

- **Sign-up source.** `?src=` on a sign-in link (and RiftCompare's
  `markSignupSource` click cookie, `oc_signup_src`, 30 minutes) is whitelisted
  (`signup-source-shared.ts`) and stamped as `User.signupSource` on a NEW
  account only. `/admin/accounts` shows sign-ups by source.
- **Entry bucket.** The tab's first-touch traffic bucket (reddit, search,
  email…; `utm_source` wins) rides every outbound click as `ClickEvent.entry`;
  `/admin/clicks` breaks clicks down by it. Reddit is the owner's channel.
- **Activity.** `lastActiveAt` / `activeDays` are stamped from `/api/me` and the
  account pages, at most once per 30 minutes or on a new UTC day, never awaited
  (RiftCompare buckets by Sydney day; OP is UTC throughout).
- **Referral.** `?ref=<userId>` is captured (`oc_ref`, 30 days) and applied on a
  new account, but `REFERRAL_PREMIUM_DAYS` defaults to **0**: a referral grant is
  an entitlement write, and CLAUDE.md allows only the webhook, the reconcile and
  the admin routes to make one. Turning it on needs the owner's approval AND a
  CLAUDE.md amendment; the grant is then extend-only (`grantedUntil`) and
  logged like an admin grant. The "Invite a friend" card on `/profile` stays
  hidden at 0.

## 2026-10-04 — Wave-2 tools: Best Basket, Box EV, demand, rising, deck library and deck watch

**Decision.** The tools track ports RiftCompare's tools one for one.

- Best Basket replaces the Buy List Planner. The optimiser, the minimum-condition
  floor and the postage display are RC's. Postage comes from the committed
  `src/lib/shipping-rates.json`, measured per store by
  `scripts/probe-shipping-rates.ts`; an unmeasured store uses the market's
  dearest measured one-card tracked rate and is flagged "estimate". eBay and
  TCGplayer-reference rows never enter a basket (`tests/basket-sources.test.ts`).
- The shipping refresh workflow (`.github/workflows/shipping-rates.yml`) runs
  monthly at 03:17 UTC and on dispatch, and uploads the rebuilt snapshot as an
  artifact. It never commits or opens a PR (the stricter of two ported tests
  wins); the owner commits the file.
- `/tools/box-value` (which summed one copy of every printing) is replaced by
  `/tools/box-ev`, a real expected value. Every rate in `pack-composition.ts` is
  `sourced: false`, set low on purpose, and the page says they are community
  estimates.
- Demand snapshots and `history/rising.json` are files on the `data` branch,
  written by the import's history step, never Prisma tables.
- The public deck library, the deck price watch (Premium, 10 lists) and the card
  view and search counters follow RC. The counters are the one public write to
  `Card` (bots dropped, per-IP caps), the same exception RC records.
- Plan-click surfaces stay `[a-z-]` scoped: `gate:basket-limit`, `inline-deck`,
  `inline-published-deck`.

**Why.** The owner asked for a copy-paste of RiftCompare with only branding and
cards changed.

## 2026-10-04 — My binder, the set checklist and the share link (RiftCompare parity)

The owner asked for RiftCompare's portfolio, set tracker and share link
("all the premium features"). Ported from RiftCompare's `portfolio/**`,
`getPortfolio`, `set-scope`, `set-gap`, `collection-csv` and `share` with One
Piece's own data; the names are "My binder" on the page and `portfolio` in the
code and URLs.

- **A card is one printing.** `CollectionCard.cardId` is `Card.id` (the
  TCGplayer productId), so owning the standard Shanks OP01-120 does not tick its
  Parallel or its Manga, and the quick-add and the CSV take a printing, never a
  guess. The foil toggle is hidden (`Card.finish` decides it). Free accounts hold
  50 cards (`FREE_PORTFOLIO_LIMIT`, the reversal recorded under "Wave-2 free
  limits"), Plus and Premium are unlimited; the cap of 999 copies per card and the
  2,000-row read cap are RiftCompare's.
- **The value is the visitor's market.** `Card.low<MKT>` × the condition
  multiplier × quantity, with 7-day and 30-day deltas. The chart walks back from
  today's local total with `marketUsd` ratios (falling back to `lowUsd`) from the
  new `history/recent/<bucket>.json` files (last 120 days per bucket, written by
  the import beside the full bucket files, read by `getRecentHistory` pinned to
  `Meta.historyRef`, falling back to `products/<bb>.json` before the first
  import writes one). `METHODOLOGY_BREAKS` is empty: OP Compare's index has had
  no re-basing. The chart says "daily since 2026-10-03, movement from TCGplayer
  market prices (US), shown in your currency" because that is exactly what it is.
- **Set checklist scopes are One Piece's.** "Base set" is the standard and reprint
  printings, Leaders included, DON!! excluded; "Every printing we track" adds
  Parallels, Manga, SP, Treasure Rares, special foils and DON!! cards. A promo
  printing in a booster group is in neither. Progress counts only cards with a
  store price, a pre-release set shows "N revealed" with no denominator, and the
  missing list reads `1 Shanks OP01-120 (Parallel)`. `getSetChecklist` reads one
  grouped Offer query (in stock, under 72 h old, real stores and TCGplayer,
  never eBay).
- **CSV keys.** A TCGplayer `Product ID` / `TCGplayer Id` column is exactly
  `Card.id`; otherwise a number plus a printing column; a bare number matches only
  when exactly one printing carries it, else the row is skipped with a reason
  (the matcher rule: an ambiguous listing is skipped, not guessed). The export
  (`opcompare-binder-YYYY-MM-DD.csv`) writes `printing` and `tcgplayer_id` and
  round-trips. 500 KB, a write budget and limit ordering as on RiftCompare.
- **Replacement cost is before postage until Best Basket lands.**
  `/api/portfolio/replacement` prices each held copy at its cheapest real-store
  or TCGplayer listing in the visitor's market and labels the total "before
  postage"; the store-by-store plan is Premium's, through the tools track's
  `planBasket` (the integrator swaps it in). Never eBay.
- **The share link has no image of its own.** `/c/<token>` is noindex/nofollow,
  valued in the viewer's market, with the token from `crypto` random, the
  projection selecting fields by name so cost basis and notes can never appear,
  and rotation as the only revocation (the old token 404s). It uses the root
  fallback share image (CLAUDE.md "Share images": a per-user image would be a
  loader and a render for every share, with the owner's collection in a public
  PNG).

## 2026-10-04 — Email: OP Compare's own Resend account, script-side, off until configured

Everything RiftCompare emails (alerts, release alerts, the welcome email, the
weekly newsletter) is ported, and **all of it is dark until the owner adds both
`RESEND_API_KEY` and `EMAIL_FROM` as GitHub Actions secrets**. It follows the
eBay keyset discipline (CLAUDE.md "The eBay API"):

- **Script-side only.** Sends run in `scripts/alerts.ts` (after each import),
  `scripts/email-hourly.ts` (`email.yml`, minute 23, its own concurrency group)
  and `scripts/newsletter.ts` (`email-weekly.yml`, Fridays 21:00 UTC). A request
  never sends: the newsletter and anonymous-watch routes write a row
  (`welcomeSentAt` / `confirmSentAt` null) and the hourly outbox sends, under
  the same caps. The provider hosts live only in `src/lib/email.ts`, the key
  names only there and in `email*.yml` / `import-prices.yml`; no `src/app` file
  imports the mail module or a module that sends; the newsletter's signup half
  is `lib/newsletter-signup.ts` so a route imports no sending code
  (`tests/no-email-api.test.ts`, modelled on `no-ebay-api`).
- **Off is a green no-op, refused is red.** `isEmailEnabled()` needs both
  secrets. Off, every runner records Meta `email` = `off` and exits 0 having
  claimed and stamped nothing (so the first run with email on still finds every
  pending row). A key that is set but refused by the provider (401/403) records
  `off` again and exits 1. The runners record Meta `email` first;
  `getEmailStatus()` is what every page reads, so **no sentence promises an
  email and no email field renders while it says off** (`EmailOnly` wraps the
  footer, `/movers` and article newsletter forms and the release-alert forms).
- **Alerts are delivered in-app while email is off.** The alert run still does
  its work: every trigger an account would have been emailed writes one
  Notification (the member track's `notify()`) and `lastFlaggedAt`, and the
  baselines advance exactly as after a send. `lastNotifiedAt` and
  `lowestEmailedCents` are NEVER written by a flag (they mean "an email was
  sent"); the weekly cap and the 20 h paid cooldown read the later of the two
  stamps so the in-app cadence matches the email one; the send budget, the
  per-run caps and `AlertMute` (a pause of email) do not apply to in-app
  delivery. An anonymous watch has nowhere in-app to go, so it is held, baseline
  kept, until email is on (and the anonymous form that creates one is itself
  hidden: it needs email on AND `NEXT_PUBLIC_ANON_ALERTS=1`, the owner's call).
- **Every alert email** carries a plain-text part plus `List-Unsubscribe` and
  `List-Unsubscribe-Post`. The one-tap links (stop, snooze, target) are signed
  with a key derived from a NEW shared secret, `EMAIL_LINK_SECRET` (label
  `alert-action:v1`, 32+ characters), failing closed when unset: never
  `AUTH_SECRET`, which does not go into Actions. A GET of an action link only
  redirects to a confirm card; only its POST acts, so mail scanners are harmless.
  The inbox's own Unsubscribe pauses (`AlertMute`, watchlist kept) and never
  deletes.
- **Resend's 100 a day is the binding constraint**, so the budget is RiftCompare's
  (`ALERT_DAILY_BUDGET` 50 distinct addresses per rolling 20 h, the free run at
  most 35, first-contact 20, first-price 25, paid cap 30, 30 confirmations a
  day) and the welcome email has no trial variant (OP Compare offers none; its
  copy names only what ships, from `free-limits.ts` and `plans.ts`).

## 2026-10-04 — The alert engine over Offer rows

RiftCompare's price-alert rules, unchanged in logic, over OP Compare's schema
(`scripts/alerts.ts`, modes `free` / `paid` / `baseline`, an `ImportRun` row of
kind `alerts`, red only for a refused key):

- **The alert price** (`lib/alert-price.ts`) is the cheapest in-stock Near Mint
  (or unstated-condition) copy at a real store (`source` starting `store:`) or
  TCGplayer's cheapest US listing (`tcgplayer`), updated within 36 h; states
  priced, sold out or unknown (a row 36–72 h old, or up to 14 days, still claims
  stock, so an outage is never read as a sell-out). **Never `ebay*`, never
  `Card.low<M>`** (which includes eBay). The below-market trigger reads
  `Card.marketUsd` converted with OP's fx table; the US guard is TCGplayer's own
  cheaper listing. Postage is not known for OP stores, so an alert says "item
  price, postage extra" and never "delivered".
- **Rules** (all RiftCompare's, constants quoted by `/alerts` and pinned by
  tests): free new low ≥5% and ≥50 minor units against the emailed watermark or
  the drop anchor, one email a week; first price and pre-order; restock after
  ≥20 h sold out across 2 runs; a paid target (re-fires only a further 10%
  down, re-arms above the target); below market ≥15%; a 40% outlier low held one
  run; snooze; pause.
- **Workflow.** `import-prices.yml` runs, after a successful import only
  (`!cancelled() && steps.import.outcome == 'success'`): free then paid after the
  07:07 import, paid only after 19:07, and on a manual dispatch the `alerts`
  input (`none` the default, `baseline` after a matcher change moves every
  baseline and sends nothing, `free` recovers a missed 07:07 run). Deck watches
  run in the paid mode through the tools track's `runDeckWatches` (loaded by
  name, skipped if absent), then the sealed watches and the release alerts, all
  under one shared send cap.
- **Sealed watches** are checked "twice a day" (the import cadence), restock
  after ≥5 h sold out at every real store, 6 h restock cooldown and 24 h for the
  rest, real stores only (never eBay, never the TCGplayer reference row), and no
  at-RRP alert until there is an MSRP table.

## 2026-10-04 — Release alerts and the weekly newsletter

- **Release alerts** are generalised over every set whose `releasedOn` is in the
  future or within 30 days (RiftCompare's was one hard-coded set). A signup is
  one field, no account: singles once a `store:%` in-stock Offer exists in its
  market (a card-page signup waits for that card's first store price), and a
  restock of a sold-out presale product while the set is unreleased. At most two
  emails per address per set and 40 a run; unsubscribe is POST-only. The forms
  render only while email is on (`ReleaseAlertSlot`) on `/release-dates`, set
  pages, presale sealed pages and unreleased card pages.
- **Newsletter.** One edition per ISO week (`editionKey`), stamped per subscriber
  only after a successful send, so a re-run resumes. Movers are OP Compare's own
  (TCGplayer market against 7 days ago, `Card.change7d`, US$1+ cards; "best
  value" is under the 90-day high), read once per run by one narrow uncached
  query (a script has no Next.js cache) and the same for every market, each
  market's edition adding its own cheapest listing; "new One Piece cards this
  week" is `Card.firstSeen` in the last 7 days. No Index, peaks or articles
  sections: each would need a cached loader the script cannot call, and every
  figure that is there comes from rows the site shows. The sponsor slot is
  built with an empty booking list (a labelled "sponsor this newsletter" line
  until the owner adds one).

## 2026-10-04 — Catalogue parity (wave 2): what was ported, and where OP differs on purpose

The card, sealed, price-guide, set, market, movers, guide, ad, support and
release-date surfaces were brought to RiftCompare's feature set, ported from its
files with the copy rebranded. The choices that are not obvious:

- **Rendering model kept.** OP's card, sealed and `/sealed` pages render per
  request (`getCountry()` over cached loaders), so every port is a server
  component that takes `country`; nothing moved to RiftCompare's market-neutral
  ISR. `CardMarketsTable` is therefore a server component, not a client one.
- **The card "About" narrative is written for One Piece, not translated**
  (`src/lib/content/card-narrative.ts`). It keeps RC's rule (a sentence is
  emitted only when the data on that render backs it) and branches on Leader /
  Character / Event / Stage / DON!!, printing against standard print, TCGplayer
  market against cheapest listing, cross-market spread, 7/30-day move, 90-day
  high and set percentile. It runs 250-450 words on a fully priced card, not RC's
  ~1,000: padding to reach the number would be the failure mode the module exists
  to avoid. Tests assert no claim without data and different skeletons.
- **Title ladder**: drops the set name first, then the set code, then the long
  variant ("Manga · Alternate Art" becomes "Manga"), then "Price". Never the card
  number or the printing word; when nothing fits the SHORTEST rung ships.
- **eBay listing panels cost zero extra Browse calls.** `BrowseItem` gained
  `image`, `writePair` writes `EbayListing` (first 8 survivors, headline pick
  first) and `EbayGradedListing` in its existing transaction after a completed
  search only, and the run sweeps both at 72 h. Graded slabs reuse the raw
  matcher minus the slab words (`screenGraded`), need a known grader, and are
  dropped below half the raw reference; they never become an Offer and never join
  a comparison. `ebay-plan` and `no-ebay-api` are unchanged. CLAUDE.md's eBay
  section now says the panels are display-only.
- **Store postage.** `StoreInfo` gained `shippingCents`, `freeOverCents` and
  `policyUrl`. Only `policyUrl` is filled: 192 of 235 stores returned HTTP 200 on
  `<base>/policies/shipping-policy` on 2026-10-04 (`STORE_POSTAGE_CHECKED`). No
  flat rate or threshold is seeded, because none could be verified from a policy
  page without reading prose, so rows still say "postage at checkout" with a
  "shipping policy" link.
- **History files carry every market (v2).** A bucket point is
  `[day, market, lowUS, lowAU, lowUK, lowSG, lowCA, lowEU]`, each low in its own
  currency; day files are v2 too. The reader pads v1 points (US only), so an old
  checkout still reads, and `chartSeries` returns `lows`. The card and sealed
  charts show the visitor's market line plus TCGplayer's market price converted
  at the indicative rate, titled "Price history (AUD · lowest price)", and say
  when a market's history starts. Non-US history begins at the first v2 import:
  nothing is back-filled.
- **/sealed filters are the URL.** `q`, `min`, `max`, `stock`, `promo`, repeated
  `kind` and csv `set` (OP's param names), applied by `lib/sealed-query.ts`; the
  page is `noindex,follow` when filtered. "In stock at MSRP" is not built: OP has
  no verified MSRP table and none was invented (`lib/msrp.ts` does not exist).
  "Sold out at every store we track" is one SQL read (`getSealedSoldOut`): every
  non-eBay row in the market fresh inside 72 h and none in stock.
- **/price-guide reuses /browse's filters** (`parseBrowse`/`runBrowse`,
  `BrowseFilters`, `FilterChips`) so the same filters give the same cards on both
  pages; the guide adds its own sort list (including 30-day and most stores),
  page sizes 50/100/200, a `?market=` override ("Prices for X from this link ·
  Use my market") and a 30-day column only when at least half the priced rows
  have one. The plain guide and a single set are indexable; everything else is
  `noindex,follow`.
- **/market**: `computeStats` ported pure over OP's chained index; the table
  ships the top 200 cards, breadth counts the whole US$1+ basket. The label is
  "US$ · TCGplayer market". No Dataset JSON-LD: there is no public index JSON.
- **Guides.** `Post` gained `category` and `faq`; the rarities and where-to-buy
  posts are guides at `/guides/[slug]` with a permanent redirect from `/blog/...`
  (done in the page, not `next.config.js`, which the tools track owns). Guides
  and blog share `ArticleView`.
- **Ads.** `AdSlot` shows a first-party house promo by default and a real AdSense
  unit only when `NEXT_PUBLIC_ADSENSE_CLIENT_ID` is a valid id; unlike RC it never
  throws in production. The loader and `/ads.txt` exist only with the id.
  `TcgplayerAd` renders only for owner-supplied creative ids in
  `NEXT_PUBLIC_TCGPLAYER_CREATIVES` and draws OP's own creative, not Impact's
  hosted image, which is seasonal art.
- **Support tickets**: `/api/support` goes through the public form gate (3 an
  hour per IP, 5 a day per account), numbers come from `Counter` inside the
  insert's transaction, shown as `OC-<n>`; no email is sent. The admin editor
  posts with POST (CLAUDE.md: admin mutations are POST); PATCH is the same handler.
- **Release calendar**: all-day events (the date is a listing date, not an
  announced hour), RFC 5545 escaping and octet-aware folding, tested.

Not done here, by design: SetOwned ticks and ReleaseAlertSignup
(collection-alerts), MostSearchedStrip and NewsletterSignup on `/movers` (tools,
collection-alerts), PriceWatchButton and SealedWatchButton (member). The call
sites use the wave-1 `WatchButton` until those merge.

## 2026-10-04: Wave-2 integration, and what the merge had to decide

The five wave-2 tracks were merged in plan order (design, member, tools,
collection-alerts, catalogue). Where two tracks edited the same file the rule
was: the design track's chrome and component APIs win (`Breadcrumbs trail`,
`Pagination totalPages/params/basePath`, `AuthForm`, the static layout), and each
other track's behaviour is mounted into it. Decisions the merge made:

- **One sign-in form.** `AuthButtons` is gone; `/login`, `/premium/start`, the
  Plus/Premium dialog and the price-alert modal all render `AuthForm`. It now
  stamps the sign-up surface (`src=`, whitelisted by `parseSignupSource`) on the
  OAuth link, so the member track's attribution survives the design track's form.
- **Best Basket owns the binder and Finish-a-set sources.** `BASKET_COLLECTION_SOURCES`
  is on. `source=set` is named by the set's SLUG (what the set tracker links with),
  priced from the tracker's own readers (`getSetChecklist`, `ownedBySet`) and ranked
  by the cheapest copy at the member's floor among stores whose postage we can price,
  read from the cached `getBasketListings` (no new query).
- **Replacement cost is delivered.** `/api/portfolio/replacement` now runs
  `optimizeBasket` over the same listing reader as `/api/basket`, so postage is
  counted once per store; the interim item-only split (`portfolio-replacement.ts`)
  is deleted.
- **One entitlement writer file.** The referral reward (off by default) writes
  through `grantReferralDays` in `admin-billing.ts`, extend-only; `referral.ts`
  no longer touches `premiumUntil`.
- **Shipping snapshot.** The 151 stores added after the 3 Oct snapshot are listed
  as `unmeasured` (priced as estimates, marked "est.") until the shipping-rates
  workflow measures them; the size guard moved from 120 KB to 200 KB.
- **History v2.** Readers written before the catalogue track's per-market points
  (`recentMoves`, `recentOf`, the portfolio and rise predictors) accept the wider
  point shape; `recentOf` keeps the file's own version.

## 2026-10-04: QA fixes after the wave-2 review

What the review found, and what was decided (items not listed were fixed as written).

- **Page titles are RiftCompare's.** Every `<h1>` that exists on both sites now
  carries RC's className verbatim (`text-2xl font-extrabold`, weight 800, with
  RC's `sm:` step where it has one). OP's `text-3xl sm:text-4xl` without
  `font-extrabold` fell through to the global h1 weight of 900. The card and
  sealed headers also use RC's row (title `flex-[1_1_12rem]`, Watch and Share in
  one `shrink-0` group, icon squares below `sm`), and `ShareButton` is RC's file.
- **No "Add to collection" bar on the card page.** RC has none there (adding is a
  QuickView and portfolio action), so the bar is gone from `/card/[slug]`; it stays
  in QuickView. The signed-out QuickView add no longer fires a request that can
  only answer 401. A holding's "Foil" mark is gone too: with no foil toggle,
  `isFoil` is the card's own TCGplayer finish, and 969 standard cards are Foil-only
  there, so the mark was on most of a binder and said nothing.
- **/price-guide follows RC's order:** stats, Prices by set, filters and table,
  Read next, "How to read this price guide", FAQ, then OP's ad and sign-up
  prompt. The set table is long (every released booster set); RC's is shorter, and
  we kept the full list because it is the page's set index.
- **Signed-out member pages are a real 307.** `/watching`, `/portfolio`,
  `/portfolio/sets` and `/portfolio/sets/:set` have a `loading.tsx`, so their own
  `redirect()` ran after the shell was flushed, and swapping it threw React error
  #310 in production (inside Next's own app router, `useMemo` after
  `useUnwrapState`; it needs the redirect to land while the stream is open, so
  dev never shows it). Two layers now: `next.config.js` redirects a visit with no
  `oc_session` cookie (307, exact path in `next`), and a `layout.tsx` for each of
  `watching` and `portfolio` (outside the segment's Suspense boundary) redirects an
  expired or invalid cookie. Reproduced with a junk cookie on a production build:
  7 of 12 loads threw before the layouts, 0 of 12 after. The portfolio layout
  cannot see the sub-path, so a stale-cookie visit to a set page returns to
  `/portfolio` after sign-in. The pages keep their own checks.
- **Box EV gives no verdict it cannot back.** Under half of the paying pools'
  cards priced (a set that has just come out) reads "too few cards priced", never
  "price is well above EV"; a positive ratio where chase pools carry 90% or more
  of the EV (one US$4,800 Parallel in a 1-in-12 pool) says a typical box lands well
  below it, and is not green. The community pull-rate defaults are unchanged and
  still the owner's call (`lib/pack-composition.ts`).
- **Sealed.** The search box applies after a 350 ms pause (RC has no text search
  there; the checkboxes were already instant). A signed-in free account gets RC's
  Plus lock on a sealed product instead of a browser heart that says "Watching"
  while the alert run never sees it; signed-out visitors keep the browser heart.
- **eBay is named only while it is live.** The home title, description and share
  copy say "+ eBay" only when `getSiteStats().ebayLive`; the tier table's first row
  reads "Compare prices across every store". The card page's "Also available on
  eBay" panel stays (it is a working affiliate search link, and says so).
- **No email promise while email is off.** The unsubscribe and manage pages say
  "reply to one" only when `getEmailStatus()` is `on`.
- **Referral reward removed, not switched off.** `REFERRAL_PREMIUM_DAYS` made a
  public OAuth sign-up an entitlement write (the code was a public `User.id`, with
  no per-referrer or per-day cap). `grantReferralDays`, the env switch and the
  profile card are deleted; attribution (the cookie and a log line) stays.
  Bringing a reward back needs the owner's approval, a CLAUDE.md amendment naming
  the writer, caps, and an account-age check.
- **Basket listings are cached per market and 32-id bucket,** not per pasted
  list. The key space is the catalogue's id range divided by 32 whatever anyone
  pastes; a bucket holds at most 32 cards x about 75 sources. The wrapper
  `getBasketListings(country, ids)` is not cached and filters the buckets.
- **CLAUDE.md names `/tools/best-basket` and `/alerts/action`** among the pages
  that may call per-user libraries (a member's own deck watch and remembered
  minimum condition; a signed action token), and `tests/app-no-db-import.test.ts`
  pins the set.
- **Hardening.** `sameOrigin` on the session mutation routes that lacked it (deck
  watches, decks, basket, checkout, alerts subscribe); per-user limits on
  `/api/me`, collection edits, notification read and plan upgrade, and a per-IP
  limit on the unsubscribe GET (all per instance, soft, like the rest); CSV
  export prefixes a text cell that starts with `= + - @` with an apostrophe
  (the importer reads no text column, so nothing strips it).
- **Not changed.** The tier lineup in `plans.ts` is the owner-confirmed copy of
  RC's eighteen rows (prices are untouched); the Stripe product text follows it on
  the next `stripe-setup` run. The shipping-rates workflow only uploads an
  artifact, and its header now says so.

## 2026-10-04 — Launch offer: the first 50 accounts get 30 days of Premium free

**Decision.** A popup invites signed-out visitors to create a free account, with
a live counter ("13 of 50 free months left"). The first 50 NEW accounts get 30
days of Premium, no card. When the counter reaches 50 the popup disappears.

**How.**
- *The grant* is `claimLaunchPromo()` (`src/lib/launch-promo.ts`), called once
  from `upsertOAuthUser` for a row that was just created. One transaction: an
  `INSERT … ON CONFLICT DO UPDATE … WHERE value < 50 RETURNING` on the `Counter`
  row `launch-promo`, then the `premiumUntil` write. Concurrency is safe by
  construction (60 simultaneous claims against the local DB granted exactly
  50), a failed grant gives its slot back, and a failed promo never fails a
  sign-in. It stacks like an admin grant (max(now, current) + 30 days), takes the
  tier "premium" only for a lapsed or free account, and never touches Stripe.
- *The popup* (`LaunchPromoPopup`, mounted once in the root layout, client-only,
  no session read) uses the nudge machinery: signed-out visitors only, from the
  2nd page view, 8 s after it became eligible, never over another dialog or
  while typing, once per visit, 3 days' rest after a dismissal and gone after
  three, never on /login, /premium or account pages. It reads the counter from
  `/api/promo` (`getLaunchPromo()` in `data.ts`, 30 s cache, fails closed to "none
  left") only once it could actually show.
- *The welcome* toast says the 30 days have started (`?promo=1` from the OAuth
  callback, stripped like `?welcome=`).

**Entitlement rule amended.** CLAUDE.md's list of Premium writers gains this
one claim (owner's request). It is not a trial policy change: subscriptions,
prices and the Stripe flow are untouched, and Premium shows "Opening soon" for
purchases until Stripe is set up regardless.

**Known limits.** One person with several Google accounts could take more than
one slot; the cap (50 × 30 days) is the whole exposure. Accounts that existed
before this shipped do not qualify. To end the offer early, set `LAUNCH_PROMO_ENABLED = false` in
`src/lib/launch-promo-shared.ts`: grants stop and the popup disappears together.

**Also fixed.** `anyDialogOpen()` treated the always-mounted, aria-hidden phone
menu (`[aria-modal="true"]`) as an open dialog, which silenced every corner nudge,
the Premium slide-in included, since the wave-2 design merge. It now ignores
aria-modal elements inside `aria-hidden` or `inert`.

## 2026-10-05 — Outbound click tracking removed

**Decision.** The site no longer records outbound shop clicks. Removed:
`OutboundBeacon` (the one global click listener in the root layout), `/api/click`,
`src/lib/click-event.ts`, `/admin/clicks` (page, nav link and dashboard tile),
the "Outbound clicks by store" panel on `/admin/demand`, and the ClickEvent
retention step in the twice-daily import.

**Why.** Every outbound click was one database write through a serverless route,
and with the traffic the site now gets that cost Neon network credits. The owner
asked for it gone from the website and the admin.

**What stays.**
- GA's `buy_click` (client-side, sent to Google, not to our database) is the one
  count of outbound clicks, with the same `data-retailer` / `data-card` /
  `data-surface` attributes on the links.
- The Plus/Premium interest beacon (`/api/premium/click`, `PremiumClick`,
  `/admin/premium`) is a different, low-volume signal and is untouched.
- The `ClickEvent` model stays in the schema as a retired table (nothing reads
  or writes it), so the schema push never has to drop a table; its old rows are
  still in the database until someone drops it by hand.
- `tests/no-outbound-click-tracking.test.ts` fails if any code touches the table
  or the route comes back.

## 2026-10-05 — A bare "Name [Set]" title yields to the SKU number

**Report.** A wrong-item price report (Rhystic Nostalgia Gaming, AU): looking at
OP16-015, the store link went to OP16-052, "a few other stores have the same
issue". Cause: the store lists FIVE different cards under one title,
"Monkey.D.Luffy [The Time of Battle]" (handles `-the-time-of-battle`, `-1`
… `-4`; SKUs OP16-015, -052, -095, -022, -034). The name path knew exactly one
catalogue key for that title (OP16-015's plain TCGplayer name), took every
product, and the cheapest (the OP16-052 copy at A$0.50) won the offer.

**Rule.** `matchStoreProduct` ranks the SKU number above the name path: a name
match is refused when the product's SKUs agree on a different card number, and
the SKU path then picks the right card (or misses). In the import, products
whose bare title is shared by several of one store's name-path matches (no SKU
number to tell them apart) are all skipped as `name-duplicate-title`.
Understated, never wrong. A real-title test is in `tests/match.test.ts`.

## 2026-10-05 — Language tags, a universal SKU check, and Vercel buy-click events

**Report.** The Card Spot (AU) priced a Japanese OP16-118 as the English card.
The title ("OP16-118 Portgas D.Ace - One Piece TCG") carries no language; the
Shopify `tags` ("Japanese") and body do.

**Rules (all price paths, now and for future imports).**
- `foreignByTags` (tags / product_type: Japanese, Chinese, Korean, Thai,
  French, German, Italian, Spanish, Portuguese) is a miss `foreign`; the import
  passes each product's `tags` and `product_type` to `matchStoreProduct`.
- Whatever path matched, a product whose SKUs agree on a card number different
  from the matched card's number is a miss `sku-number-mismatch`.
- The shared-title guard counts ALL of a store's products by trimmed lowercase
  title, not only name-path matches; a name match with no SKU number whose
  title is shared is a miss `name-duplicate-title`.

**Buy-click events.** Outbound clicks are measured with Vercel Web Analytics
custom events: `track("buy_click", {retailer, network, page, surface, card})`
from a capture-phase listener on `a[data-retailer]` inside the consent-gated
analytics mount (`src/lib/buy-click.ts`). Nothing reaches our server or the
database, so no Neon transfer. Custom events need a Vercel Pro plan; see
Analytics → Events. The GA `buy_click` event is unchanged.

## 2026-10-05 — The eBay chase strip, site-wide

The homepage and the main hubs (price guide, movers, market, sets, sealed,
articles) carry `EbayChaseStrip`: the twelve dearest chase printings, six shown.
A tile is the live eBay listing in the visitor's market when the script-side
eBay pass has a fresh one, otherwise the card's art linking to an affiliate eBay
SEARCH for it, so the strip works before the eBay keys exist. The market is
picked client-side (`useCountry`), so the host pages stay static. One cached
loader (`getChaseStrip`), no eBay call from a page, labelled "Ad", disclosure
beneath, `data-ad-placement` so ad-free members never see it. Pinned by
`tests/ebay-chase-strip.test.ts`. The footer eBay box and the card-page banner
are unchanged.

## 2026-10-07 — Rising Cards and Best Basket become Premium tools

**Owner's call.** Demand Finder, Rising Cards and Best Basket are Premium
features.

- **Demand Finder** was already Premium (the top 10 most searched this week
  stay free, here and on /movers). Unchanged.
- **Rising Cards**: the full ranking now needs Premium (`isPremium(user,
  "premium")`); Plus drops to the same top-3 preview a free account sees.
  The gate's plan button asks for Premium.
- **Best Basket**: Premium only. `/api/basket` answers 403 `{ premium:
  "required" }` to anyone else before any rate limit or read; the free and Plus
  delivered-total preview (five a day) is gone, as are its rate limits. The
  page renders the tool only for Premium and shows a Premium wall otherwise;
  the deck pricer stays free.
- `TIER_COMPARISON`, `PLAN_FEATURES`, the dashboard tool list, the /tools hub
  and the deck pages' signup prompts say the same. The admin demand and rising
  pages and the daily demand snapshot files (data branch, `history/demand/`)
  were already in place.

## 2026-10-07 — eBay: 500 calls a day, one run, the dearest cards first

**Owner's call.** OP Compare's eBay keys arrive with a hard budget: at most
500 Browse calls a day, one run a day, spent where affiliate revenue is
largest; cheap cards are never searched.

- `DAILY_CALL_CAP = 500` in `lib/ebay-plan.ts`. `budgetFor` caps every run at
  500 minus our own spend in the last 24h (from the ImportRun history), so a
  scheduled run plus any dispatches can never pass 500, and no
  `EBAY_MAX_CALLS` value can raise it. `DEFAULT_MAX_CALLS` 500, one cron
  (05:37 UTC), `RUNS_PER_DAY` 1.
- Shares: US 60%, UK 20%, AU 15%, EU 5% (CA singles stay derived from the US
  search for 0 calls; SG none). A market's unused share spills to the others.
- Floors: singles US$40+ (US$75 in the EU), sealed US$60+. Tiers: US$150+
  every 48h (S1, first in line), the rest every 72h. Rows still live 72h; S1 can
  miss a whole daily run and stay fresh. The catalogue wants more than 500 a
  day, so the plan is budget-bound by design: S1 before S2, then most overdue,
  then dearest. `PICKS_MAX_AGE_HOURS` is 72h to match.
- On the site: the eBay chase-card banner (real listings, eBay's own photos,
  card art and a search link where there is none yet) sits directly under the
  homepage hero; every card page opens with a big filled eBay button (the
  cheapest fresh listing "from <price>" in the visitor's market, else a search
  for the card), above the art on phones and in the header card on desktop.

## 2026-10-07 (later) — eBay: 2,500 a day after a second approved account

**Owner's call.** A second approved eBay account lifts the allowance to 2,500
Browse calls a day, replacing the 500-a-day plan above. Spend it where clicks
are: the chase cards first, the floor lowered.

- `DAILY_CALL_CAP` 2,500; `EBAY_MAX_CALLS` 2,000 a run; `EBAY_QUOTA_RESERVE` 300
  (a run at the cap leaves 200 of headroom for a dispatch); the assumed eBay
  limit when the live count can't be read is 2,500. Still one run a day
  (05:37 UTC) and the ceiling still counts our own last-24h spend, so a
  dispatch plus the schedule cannot pass 2,500.
- Floors: singles US$20+ (US$40 in the EU), sealed US$30+. Tiers: US$100+ every
  48h (S1: all the chase printings, first in line), the rest every 72h.
- Shares: US 50%, UK 18%, AU 17%, EU 11%, CA 4% (sealed only); re-split 2026-11-10 to US 55, AU 25, UK 8, CA 7, EU 5 (below). Modelled demand
  is about 2,200–2,400 calls a day for the whole catalogue, just above one
  2,000-call run, so the plan stays budget-bound at the edge: the dearest cards
  first, then most overdue, and the cheapest eligible waits a day.
- The first day's spend is split: 50 (smoke test) + ~450 (first full run) on
  2026-10-07, then a 400-call top-up the same evening; the 05:37 run on the 8th
  takes whatever the rolling 24h leaves.

## 2026-10-07 (later still) — the eBay keyset is shared; its 5,000 a day are split

The production keyset's 5,000 Browse calls a day are shared with another site;
OP Compare's half is `DAILY_CALL_CAP` (2,500). eBay's live count therefore
reports 5,000 and the other site's use, which is expected.

- The foreign-spend guard (a pasted RiftCompare keyset would silently spend its
  quota) now allows `dailyLimit − DAILY_CALL_CAP` of other use before it warns:
  used > ourSpend24h + 300 slack + 2,500. Without that allowance every run would
  have been cut to 50 calls once the other site spent its share. Use beyond it
  still trips the warning and the 50-call cap.
- The run budget still takes `liveRemaining − reserve` into account, so when the
  other site has taken more than its half, our run shrinks to what is really left
  rather than starving it.

## 2026-10-08 — A last-good price snapshot on GitHub, so the site survives the database

**Owner's call.** If Postgres does not answer (an outage, a spent Neon transfer
allowance), the public price pages keep serving the last import instead of
failing; old prices fade rather than linger.

- **What.** `scripts/price-snapshot.ts` (run by `import-prices.yml` after every
  import, never failing it) writes the answers the public loaders give, as
  gzipped JSON, to `.snapshot-out`: catalogue facts and prices, card facts,
  sealed, offers sharded by `productId % 64`, the eBay listings panel, the chase
  strip and the site stats (~15 MB, 64 offer shards of ~200 KB). The workflow
  force-pushes it as ONE orphan commit to the `snapshot` branch, so the branch
  is always exactly the newest snapshot and never grows. An offer not refreshed
  in 72 hours is not written. An empty-looking snapshot (<1,000 cards or
  offers) is not published, so a broken import cannot replace the last good one.
- **Reading.** `dbOrSnapshot()` in `lib/data.ts` wraps the eight public loaders:
  database first; on a thrown error or no answer in 6 s, the matching file from
  `raw.githubusercontent.com/.../snapshot/` (10-minute cache), and the database
  is skipped for the next minute so requests do not each wait out the timeout.
  "Not found" is an answer, not a failure. The reader re-applies the 72-hour
  rule (stale store rows show as sold out, stale eBay rows drop), so a snapshot
  that outlives a long outage fades. The history ref no longer blanks the
  charts when the database fails (they read the `data` branch).
- **Not covered.** Anything per user (accounts, watches, alerts, collections,
  the inbox, billing) is private and not in it, and the loaders built from SQL
  aggregations of the whole offer table (Deal Finder, Best Basket, store pages,
  Rising/Demand, Today's top deals, the per-set eBay picks) have no fallback;
  they show their own "unavailable" state while the database is down. The
  IMPORT itself still needs the database to write; the snapshot is the last good
  import, not an import path.
- **Safe by design.** Public price data only (a test fails on any private
  table), `snapshot` is excluded from Vercel builds in `vercel.json`, and
  nothing under `src/app` imports the writer. Verified by pointing a dev site
  at a dead database: the homepage, card page, price guide and sealed page all
  rendered real prices from the snapshot.

## 2026-10-08 — A new Neon database (OP2), weekly deploys, prices read from GitHub

**Owner's call.** OP Compare should run passively and last the whole month on
the free 5 GB of Neon transfer, without switching databases mid-month. Three
changes, one goal: Neon is for accounts and state, not for serving prices.

- **New database.** The connection string is the variable `OP2` (Vercel and
  GitHub, a secret or a repository variable); `DATABASE_URL` stays the fallback,
  so deleting `OP2` undoes the switch (`src/lib/db-url.ts`). `migrate-database.yml`
  created the schema in the new project and `scripts/migrate-db.ts` copied the
  state: accounts and entitlement, watches and alerts, collections, notifications,
  the inbox, the launch-promo counter, Meta, the eBay check history and import-run
  log, and the catalogue the user tables point at. It only READS the old database,
  is idempotent, pages by the whole primary key, and fails if the target ends with
  fewer rows or a table is not in its list. Offer (650,000 rows) and the retired
  ClickEvent are not copied: the next import rebuilds prices. The old database is
  left untouched.
- **Prices from GitHub.** Public price pages read the `snapshot` branch first
  (`snapshotFirst`), Postgres only when it is missing, older than 48 hours or has
  no answer. Card pages, the catalogue, sealed, stats, the eBay panel and the
  chase strip no longer cost Neon anything. The loaders that still read Postgres
  (deals, store pages, baskets, demand, set checklists) refresh every 12 hours
  instead of 6. `PRICES_FROM_DB=1` is the escape hatch.
- **The snapshot costs no transfer to build.** Reading the Offer table back out
  of Neon for every snapshot would have been over 100 MB twice a day. The import
  now writes its offers to a local file (`lib/run-offers.ts`); the snapshot is
  built from that, with a store that failed carried over from the previous
  snapshot on GitHub (72 hours, as the database does) and eBay's few thousand rows
  read from Postgres.
- **Weekly deploys.** `production-deploy.yml` now runs Mondays at 08:00 UTC
  (it was daily). Every build clears the page caches and re-renders from the
  data; with prices on GitHub only code changes need one. "Run workflow" still
  deploys now when the owner says so.
- **Accounts stay in Neon.** Keeping them on GitHub was considered and rejected:
  the repository is public, the data is private, and sessions and writes need a
  database. Accounts are tiny (7 users today); they cost almost no transfer.

## OP18 pre-order page (2026-10-08)

Owner asked for a page like RiftCompare's `/radiance-preorders`, for One Piece's
next release, with eBay and TCGplayer prices.

- **One route per release, self-retiring.** `/op18-preorders` (`SET_CODE` at the
  top; copy the route for the next set). Once the set's products are out or
  past their date it says so and points to the live prices; `/sealed` links to it
  only while OP18 is unreleased. It reads only `lib/data.ts` loaders, `revalidate`
  3600, no `generateStaticParams`: snapshot-first, so it costs Neon nothing.
- **Same ranking as every board.** Stores' pre-order prices, TCGplayer's cheapest
  listing and eBay's rows are ranked by ITEM price (`productBoard` in
  `lib/preorders.ts` reuses `marketRows`/`compareBoardRows`). When the eBay pass
  has no priced offer for a product, the headline listing of the eBay panel in
  that market stands in as one real listing; nothing is estimated. A market with
  no tracked pre-order says so and still offers the TCGplayer and eBay searches.
- **Structured data says PreOrder,** never InStock, because nothing has shipped.
  No price forecasts in the copy: the page explains how to compare, not where
  prices will go.
- **EB05 first (owner, same day).** EB05 (Extra Booster: One Piece Heroines Edition
  Vol. 2) releases 30 October, three weeks before OP18 (20 November), so it is the
  nearer release and gets its own page, `/eb05-preorders`. The page body moved to
  `components/PreorderPage.tsx` (a `PreorderConfig` per release); each route is a
  config and `export const revalidate = 3600`. `PREORDER_PAGES` in `lib/preorders.ts`
  maps a set code to its route: `/sealed` shows one banner per unreleased set,
  soonest first, and the "Also coming soon" headings link to the other page.
  The next release is a new route plus one map entry.
- **Not changed:** eBay budget, deploy cadence. The page rides Monday's release
  unless the owner asks for a deploy now.

## Why EB05 had no eBay prices (2026-10-09)

Owner: "why are there still no eBay prices?" The OP18 page had them (US, AU, UK
rows were live); EB05 had none, and not because of the budget or the plan.

- **Two matcher gaps in `matchSealedTitle`.** TCGplayer's code is `EB05`; a title
  says `EB-05`, and `setCodesIn` returns `EB-05`, so the code never matched
  (`EB03`/`EB05` sets could not be reached by their code at all). And a title with
  no code fell back to the set NAME, where "Extra Booster: One Piece Heroines
  Edition" (EB03) is a substring of the Vol. 2 name, so a Vol. 2 box was matched to
  the first Heroines box and rejected as "other-product". Every EB05 listing was
  therefore dropped. Fixed: codes compare without the hyphen; names compare with
  "Vol. 2" / "Vol.2" / "Vol 2" squashed and punctuation spaced; when several set
  names are in a title only the LONGEST is meant. Nothing was loosened: a title
  naming neither the code nor the full set name is still skipped. Real titles are
  in `tests/match.test.ts`. The same fix lets store listings that say "EB-05"
  match their product at the next import.
- **`EBAY_ONLY_NAME` / workflow input `only_name`.** An EbayCheck row is written
  after every completed search, so EB05's pairs were "checked" with no result and
  would not be due for 72 hours. Narrowing a forced run to products whose name
  contains some text re-searches just those (a few calls), not the catalogue.
- **Buttons.** TCGplayer rows and buttons on the pre-order pages are violet
  (`.btn-tcg`), eBay's stay eBay blue, stores keep the shared red. Colour only;
  rows stay ranked by item price.

## Spend the whole eBay allowance (2026-10-09)

Owner: "we need to use up all the API creds for cards and the most important
sealed products." Yesterday's scheduled run began with 5,000 of 5,000 left on the
shared key, but its budget was 1,600: a per-run cap of 2,000 and 400 calls already
spent inside the rolling 24 hours. It searched ~1,300 pairs and left 1,976 due
(595 UK and 595 AU pairs had never been searched), so cards and sealed outside the
top of the plan had no eBay price. Only 526 cards and 87 sealed products had one.

- **`DEFAULT_MAX_CALLS` is now 2,500, equal to `DAILY_CALL_CAP`.** One run can use
  the whole day. The hard ceiling (2,500 in any 24h, counting every earlier run and
  dispatch) and the live-remaining check are unchanged, so the other site's share
  of the key is still never touched. On a key whose limit is 2,500 the reserve
  still clamps a run to 2,200 (`clampLimits`).
- **Order is unchanged and already puts the important pairs first:** singles of
  US$100+ every 48h, then singles from the floor and sealed of US$30+ (boxes,
  cases, decks, double packs) by value, never-searched ahead of overdue. At about
  3,300 eligible pairs and a 72h cycle the steady state is ~1,100 calls a day, so
  one or two full days clear the backlog and the rest of the allowance goes on
  refreshing the dearest pairs sooner.
- Still true: eBay keeps running only from GitHub Actions; no page calls it.

## eBay: as many cards as the quota allows, all 2,500 every day (2026-10-09)

Owner: eBay prices for all the cards; "not even the top 2000, just as many as the
quota allows, so every day we have exactly 2500 used". Before this the pass only
searched pairs that were DUE (singles of US$20+, every 48h or 72h), so once the
backlog cleared it would have left ~1,400 of the 2,500 calls unspent, and only
~1,093 cards were eligible at all.

- **Per-market depth from the budget (`marketFloors`).** No fixed floor and no top-N:
  each market covers the dearest cards its share of the day keeps inside 72h (an
  eBay row older than 72h is not shown, so a pair rotating slower flickers).
  The US takes every card from US$3 (2,424 today, the absolute minimum); its unused
  share flows to the others pro rata: UK ~1,250 cards (US$15+), AU ~1,160 (US$18+),
  EU ~630 (US$51+, and never under its US$40 floor). Re-derived every run from
  the live prices, so depth grows as the budget or the catalogue does.
  `EBAY_TOP_CARDS` can still cap it; `EBAY_MIN_VALUE_CENTS` still fixes one floor.
- **Top-up (`fillPairs`).** After the due pairs and the overflow, the rest of the
  budget goes to eligible pairs that are NOT due, dearest tier first, oldest first,
  until eBay's own budget gate says stop. The run therefore always spends the day;
  the dear cards just refresh sooner than their interval. Not for a forced or
  name-narrowed run.
- **The day is eBay's quota day, 07:00 to 07:00 UTC (`quotaDayStart`)**, not a rolling
  24h. A rolling window made a run that started earlier than yesterday's (the cron
  is not punctual: the 05:37 run started at 12:12 on 2026-10-08) see yesterday's
  whole spend and underspend. The ceiling is still 2,500 a day including any
  dispatch, and the live-remaining check still protects the other site's share.
- **The run moved from 05:37 to 12:37 UTC**: mid-day, 5h clear of the reset and of
  both import windows, so a delayed cron stays in its day; the 19:07 import
  publishes the rows. The workflow timeout is 90 minutes (2,500 calls ≈ 45).
- **`RETRY_RATE` is 0.05** (measured 0-1% in every market on 2026-10-08/09; the
  25% was RiftCompare's), so the model no longer overstates a singles search.

## The site watches itself (2026-10-14)

Owner: "I'm not going to look at Neon every day or the inbox; the admin dashboard
should keep track of the limits, make sure eBay and everything is healthy, show how
many new inbox items there are, and email me when one comes in (bill.jyang101@gmail.com).
I'm moving to other projects: less maintenance, for every aspect of the site."

- **A watchdog, not a page.** Limits like Neon's transfer cannot be read from a
  request without spending the thing being protected, and a page only helps when
  someone opens it. So a script-side job (`watchdog.yml`, every four hours: six
  wakes a day, about 36 compute hours a month of Neon's allowance at worst, and
  most land inside wakes the imports already cause) collects everything, stores ONE
  report in Meta, and alerts. /admin/health and the admin home only read it.
- **Alerts are state changes, not noise.** `planAlerts`: told when a problem appears
  or worsens, reminded daily while a failure persists (every 72h for a warning),
  told when it clears; `unknown` never alerts or clears; the first run records the
  state silently. The alert state is saved only after the owner was actually told,
  so a failed send is retried. One cause, one alert: an overdue eBay pass is one
  message, not three.
- **Pace, not just level, for limits.** `evalQuota` warns when the month is on course
  to pass 90% of the allowance even if little is used (the failure that took the old
  database down was 5 GB gone by day 9), after the first 15% of the period so one
  busy import is not a trend. Neon's counters come from its API (`NEON_API_KEY`,
  `NEON_PROJECT_ID`, both optional); without them the checks say "not connected",
  never ok, and the database size is still read from Postgres.
- **Two channels, so a missing mail key never means silence.** Email when the mail
  secrets exist; otherwise ONE GitHub issue that @-mentions the owner, edited
  quietly and commented on only when something changes (an edit does not notify).
  The repository is public, so the issue is built from check labels, our own
  sentences and counts; the inbox's text never reaches `health.ts`/`health-issue.ts`.
  The run goes red only if a problem could not be told to anyone (GitHub's own email
  is the last resort).
- **Inbox emails ride the hourly outbox.** No new wake: `email-hourly.ts` already
  connects hourly. One email per run lists everything new since a cursor (Meta
  `inbox-notified-at`); the cursor moves only after the provider accepts it, the
  first run only sets it (no backlog flood), a queue over 25 is cut at the point it
  was read to so nothing is lost or sent twice. Visitor text goes only to the owner's
  mailbox, never to an issue or a log.
- **Every scheduled job is watched** (`JOBS`): a failed run, or silence beyond its
  cadence (GitHub pauses schedules after 60 quiet days), and the live site is probed
  (home, price guide, sealed, sitemap) for a 200 carrying the site's own text.
- **Not done, on purpose:** Vercel's own usage (needs a token with account scope) and
  Stripe webhook health (no record of the last webhook is kept). Both are the next
  checks to add; the watchdog's structure makes each a function and a test.

## 2026-10-14: The public data left Neon; the `snapshot` branch is its only copy

**Why.** RiftCompare and the MTG site already keep their public data in GitHub; OP
Compare still held ~360 MB of catalogue, offers and eBay state in Neon and paid
transfer on every page-cache miss. The owner asked for everything public to move.

**Decisions.**
- **GitHub is the store, a throwaway Postgres is the workbench.** The import and the
  eBay pass keep their SQL (upserts, aggregates, sweeps) unchanged but run it on a
  Postgres service container seeded from the snapshot at the start of each job and
  discarded at the end. This keeps the tested import logic and avoids a rewrite into
  in-memory code. A second Prisma schema (`prisma/public`) and `pub` client; `pubdb`
  refuses Neon URLs.
- **Readers.** Page loaders read files; everything else that used the models (alerts,
  newsletter, inbox, collection, admin) reads `public-data.ts` rows via `publicDb`, a
  small where/orderBy/select evaluator with the Prisma shape, so those modules changed
  their client, not their logic. Derived answers the pages computed in SQL
  (deal inputs, store prices/stats/listings, sold-out sealed) are computed in the job
  and written as files.
- **Never cache "not found".** An unreadable file throws; only an answer from a
  readable snapshot may be null.
- **Retention.** Store offers 14 days (the alert outage window), eBay offers 72 h,
  pages show a row older than 72 h as sold out. `Offer.title` is not kept (no reader
  used it).
- **Offer layout.** By product-id range (1,024 ids; a set's cards are consecutive, so
  a basket is one or two files). The old 64-way `offers/NN` layout is written too
  while `SNAPSHOT_LEGACY_SHARDS` is not `0`, so the live (pre-deploy) site keeps
  working during the rollout; switch it off after the deploy.
- **Private stays private.** Accounts and everything personal remain in Neon (the repo
  is public). The only new private table is `CardDemand` (counters moved off Card).
  Foreign keys from alerts/watches/collections to Card/Sealed were dropped.
- **Retiring the tables is guarded and separate.** The retired models stay declared
  in `prisma/schema.prisma` so `db push` never drops non-empty tables; a manual
  workflow (`retire-public-tables.yml`, input `drop`) drops them after the new site
  is live. A later commit removes the declarations.

**Rollout.** `move-public-data.yml` (builds the first snapshot from Neon; refuses if
one with `ranges` exists) → import + eBay runs → deploy (the owner asked for it ASAP)
→ retire. Public-data tests: `tests/public-data.test.ts`, `tests/price-snapshot.test.ts`.

## 2026-10-16: No drawn share image per card or sealed product

Vercel's bill was dominated by `card/[slug]/opengraph-image` and
`sealed/[slug]/opengraph-image`: ~1.56 GB of ISR writes per 12 h (104-812 KB per
image) and about two thirds of function CPU. Both routes are deleted. The card and
sealed pages now name the product's own image on TCGplayer's CDN as `og:image` and
`twitter:image` (`cardImage.tile`, the sealed `imageUrl`), so nothing is drawn or
stored on our side; a card without art falls back to the site default. The site
default is one static, data-free `src/app/opengraph-image.png` (served at
`/opengraph-image.png`; the old drawn price-guide image showed live prices and cost a
function run). Set, price-guide, blog, deck and rising images stay drawn: they are few
and cached 6 h. Checked and unchanged: no `/card`, `/sealed` or `/price-guide` page
sets a `revalidate` (they are dynamic, the loaders cache), and the only
`revalidatePath`/`revalidateTag` calls are the admin deck and rising-snapshot routes,
one path each, never a loop over cards. Pinned in `tests/og.test.ts`.
## Traffic plan: links without redirects, EB05 buyers, the sister sites (2026-10-14)

Owner's traffic plan: 614 visitors a month, 1.9k pages indexed and 6.3k
"discovered, not indexed". RiftCompare's growth came mostly from pre-release pages
and a "where to buy <new set>" post.

- **No link goes through the `/blog/<guide>` redirect.** A guide lives at
  `/guides/<slug>` and `/blog/<slug>` 308s to it, but the homepage's "Start here",
  the region homes, the tool-guide strips, three hub intros and the 404 page built
  `/blog/${slug}` by hand, so the two most-linked guides (where to buy, rarities)
  were reached through a redirect from every page that linked them. Every post link
  now goes through `postHref(post)`, or `postHrefFor(slug)` where only a slug is
  known (an unpublished slug gives the blog index, never a dead URL); hub-intro
  Markdown names `/guides/<slug>` directly. `tests/guides.test.ts` walks `src/` and
  fails on a guide slug after `/blog/` or on any `/blog/${…}` / `"/blog/" +` built
  outside `postHref` and the news sitemap (which takes blog posts only).
- **A "where to buy EB05" post, and the pre-order boards linked where buyers look.**
  `/blog/where-to-buy-one-piece-eb05` (a dated blog post, not a guide) reads each
  EB05 product's cheapest live listing and seller count per market from the sealed
  catalogue at render time, in that market's currency, and says "not listed yet"
  for a product or market with nothing (the Sleeved Booster Pack had no listing
  anywhere on publication day). The release facts are Bandai's, dated: the English
  page (30 October 2026, US$4.99 MSRP per pack, "75+2 types", the rarity list) and
  the Japanese one (31 October 2026, 6-card packs, the per-rarity split). Bandai's
  English page prints no English pack size or box count, so the post says so
  rather than borrowing the Japanese figure. No forecast and no "buy now": the
  pre-order section explains how each choice works. Links to other posts are
  literal paths in that file (it is imported by `lib/blog/index.ts`, so it cannot
  import `postHrefFor` back); `tests/guides.test.ts` now also checks that every
  literal `/blog/<slug>` or `/guides/<slug>` link names a published post at its own
  URL. `tests/eb05-post.test.ts` renders the post from fixtures and fails on any
  printed price the catalogue does not hold.
- **The boards were reachable only from `/sealed` and the sitemap.** Now the set
  page shows a callout (`PreorderCallout`) and `/release-dates` links the board
  beside the next-set line and under each upcoming set, both through
  `preorderPageFor(set, today)`: a set in `PREORDER_PAGES` whose release date is
  still ahead, else nothing, so every link retires itself on release day. The
  homepage's existing next-set line (in `HomeSections`, below "Explore the
  database") gains a "Pre-orders open" row from `upcomingPreorderPages`: no new
  section, so the pinned section order and the no-cookie rule are untouched, and the
  hourly ISR drops a set the day it releases. A set with no release date gets no
  link (nothing would retire it).
- **Every footer names all three sister sites.** The owner runs four sites and wants
  them cross-linked: `SISTER_SITE` (RiftCompare alone) became `SISTER_SITES` in
  `lib/site.ts` (RiftCompare for Riftbound, DexCompare for Pokémon TCG sealed
  product, MTG Compare for Magic: The Gathering), rendered as one "Also from us"
  line under the footer's link row, which is unchanged. They are our own sites, so
  the links are plain and followed (`target="_blank" rel="noopener"`, no
  nofollow/sponsored, no affiliate tagging); About and Who writes this name all
  three from the same list. `tests/site-chrome.test.ts` requires the three URLs.

## Share images: ISR for a day, drawn at most once a day (2026-10-14)

Owner, on the cost of serving the site: "Social-preview images: make them fixed
images, or cache them for a long time (a day or more), instead of drawing them on
every request." Measured on production the same day: `/opengraph-image` came from
the ISR cache (HIT, `s-maxage=21600`), but the card, set, sealed and blog images
answered `public, max-age=0` with a MISS: a function drew them.

- **Why they were drawn per request.** Not a cookie or header read: nothing in
  their tree reads the request. A route with a dynamic segment (`[slug]`) and no
  `generateStaticParams` is dynamic in Next 14 whatever it exports, so
  `revalidate = 21600` only set the fetch cache's life (the build table said `ƒ`).
  Every image route with a segment now exports an EMPTY `generateStaticParams`
  (nothing drawn at build, each image on its first request, then the ISR cache;
  the build table says `●`), the device `/decks/[slug]` already used.
- **A day, not six hours.** Every route exports `revalidate = 86400`. That alone
  is not enough: Next keeps the LOWEST revalidate any cached read in a render
  declares, and a read tagged `prices` makes the render purgeable by the import's
  `revalidateTag`. Through the pages' loaders (6 h, tagged) every image would live
  six hours and be redrawn after each of the two daily imports. So the images read
  day-old twins of the same snapshot files under their own keys, untagged
  (`getCatalogForImages`, `getSealedCatalogForImages`, `getSiteStatsForImages`,
  `postContextForImages`, `IMAGE_TTL` in `lib/data.ts`), and `getPublishedDeck`
  is held a day (a publish or a hide revalidates `DECKS_TAG` at once anyway). The
  prerendered `/opengraph-image` now records `initialRevalidateSeconds: 86400`
  (was 21600) and carries no `prices` tag. Cost of the choice: an image shows
  prices up to a day behind the page (two days at the very worst: the loader
  entry's age plus the image's). A thumbnail is a preview, and the platforms cache
  it themselves for far longer; the page it links to is current.
- **A fallback is still never pinned.** An error or a slug the data does not have
  draws the data-free fallback, never a 500, and `fallbackOg` cuts that render's
  ISR life to a minute (`expireRenderAfter(60)` in `lib/data.ts`: reading a
  constant `unstable_cache` entry declared with 60 s, which Next's lowest-wins rule
  turns into the render's life; it reads no database and no network) beside the
  one-minute `OG_AFTER_ERROR` header. Locally an unknown card's image goes STALE
  after a minute while a real one stays a HIT. A slug the day-old catalogue lacks
  (a set's release day, a card shared minutes after its import) is looked up in the
  pages' catalogue before the fallback is drawn; that render lives six hours, and
  the next finds it in the day-old one.
- **Headers.** `OG_CACHED` is now `public, max-age=0, s-maxage=86400,
  stale-while-revalidate=86400` (was 6 h), so the CDN header and the ISR life
  agree; never ImageResponse's immutable year (the `?hash` on og:image tracks the
  code, not the prices).
- **Guard.** `tests/og.test.ts` requires the day and, for a `[slug]` route, the
  empty `generateStaticParams`, and walks each image route's imports
  (`tests/helpers/route-tree.ts`) failing on any `next/headers` import,
  `getCountry()`, `unstable_noStore`, `cache: "no-store"`, `force-dynamic` or
  `revalidate = 0` it can reach, plus any page that reads an image loader.
- **Not a fixed file.** Every image here shows data (the fallback is the only
  brand-only drawing, and it must stay a fallback), so none became a static file.
  CLAUDE.md's "Share images" section is updated (it said `revalidate = 21600`
  and a 6 h CDN header).

## The card page is ISR, localised in the browser (2026-10-14)

Owner, on the cost of serving the site: "opcompare /card/[slug]: cache these pages
and refresh them every few hours, the way riftcompare already does." Measured on
production that day: every card page answered `private, no-cache, no-store` and
MISS. It called `getCountry()` (the `country` cookie, then Vercel's geo header),
which makes a route per-request, and as a `[slug]` route without
`generateStaticParams` it could not be cached anyway.

- **RiftCompare's model, ported.** `export const revalidate = 21600` and an EMPTY
  `generateStaticParams` (on demand, nothing prewarmed; the build table now says
  `●` where it said `ƒ`). No cookie, header or session read anywhere in the tree:
  each card renders once on the baseline market (`DEFAULT_COUNTRY`, the US, what
  `CountryProvider` starts from) and is served from the cache to every visitor and
  crawler. Everything that depends on the visitor's market is computed on the
  server for all six markets and drawn by client islands
  (`components/card/CardMarket.tsx`) that pick the market `CountryProvider`
  resolves after hydration (cookie, its localStorage mirror, then `/api/geo`). The
  server render and the first client render agree, so there is no hydration
  mismatch, and a crawler gets complete US prices. Checked in headless Chromium
  against a local `next start`: no cookie shows the US; `country=AU`, `UK`, `EU`
  show that market's tiles, board, chart currency, prose and FAQ, with no console
  error.
- **Ship results, not rows.** `lib/per-market.ts` computes each part for all six
  markets and stores identical values once (a card with no listing anywhere ships
  one "no price" state). The board is a `BoardModel` (`lib/board-model.ts`, the old
  `PriceBoard` rules moved unchanged): labels, postage lines, played-copy notes,
  "Paid link" flags and affiliate-tagged hrefs resolved on the server, so the 87 KB
  store registry and the partner-id environment never reach the browser.
  `PriceBoardView` and `CardMarketsTableView` only draw; the sealed page keeps
  `PriceBoard` / `CardMarketsTable`, which now build the same model for one market
  on the server. Measured locally on the biggest card (adio-op09-023, 146 open
  offers across five markets): the six boards are 58 KB of the RSC payload, and
  the HTML is 398,879 bytes against production's 448,360 (the old page carried the
  US board twice, as HTML and as about 2 KB of RSC per row); gzipped, 53.3 KB
  against 51.8 KB. Marshall.D.Teach OP16-119: 423,512 against 494,911 raw, 56.5 KB
  gzipped on both. The route's own JS grew from 8.7 KB to 15.5 KB.
- **Honest structured data.** Metadata already quoted the US listing. The Product
  JSON-LD's `AggregateOffer` is the US market's, in USD, now with
  `eligibleRegion: US`; the FAQPage JSON-LD is the US FAQ (the visible FAQ follows
  the visitor, and is the US one for a crawler).
- **"Updated 3h ago" stays true.** A six-hour-old page would freeze a relative
  time. `components/Ago.tsx` renders the render-time value (hydration matches) and
  recounts from the browser's clock after mount; the board's lines and the
  "Last seen" tile use it.
- **Six hours, purged by the import.** Every read under the page is tagged
  `prices`, so the import's `revalidateTag("prices")` marks each cached card stale
  (the next visit gets it and re-renders it in the background); the six hours are
  the backstop. A loader under the page with a shorter TTL would become the page's
  (Next keeps the lowest revalidate), so `getDecksUsingCard` moved from an hour to
  `DB_TTL` (a publish or a hide revalidates `DECKS_TAG` at once, which also marks
  every card page stale; decks are rare). `tests/card-isr.test.ts` checks the TTL
  of every loader the page reads. One exception stays: when the history ref cannot
  be read (no database), the chart reads the `data` branch with an hour's fetch
  cache, which caps the page at an hour until the ref is back; with the ref pinned
  (production) the history files are held a month. A local `next start` without a
  database shows exactly that (`s-maxage=3600`), and `s-maxage=21600` once
  `HISTORY_LOCAL_DIR` stands in for the ref.
- **An unknown slug is a cached 404**, carrying the `prices` tag: a card that
  appears in an import is purged with it.
- **Guard.** `tests/card-isr.test.ts`: the exports, no dynamic API in the import
  tree (`tests/helpers/route-tree.ts`, shared with the share images), the baseline
  in metadata and JSON-LD, every market-dependent part drawn by an island, and the
  islands' own tree free of the store registry, the loaders and the database.
  CLAUDE.md's Egress section states the rule.

## IndexNow names the sitemap's host and fails the run on a refusal — 2026-10-16

MTG Compare's daily IndexNow run logged `8479 URLs → HTTP 422 … 0 of 8479 submitted` for a week and stayed green: its `SITE_URL` repository variable still named the old Vercel host, so the request's `host` was not the host of the sitemap's URLs, which IndexNow refuses (422). OP Compare's run works (HTTP 200 for 8,408 URLs on 15 Oct, the same key as RiftCompare and MTG Compare: a key is verified per host), but had the same two weaknesses, so it gets the same fix:

- `submissionPlan()` (`scripts/indexnow-submit.ts`) takes the origin of the sitemap's own URLs, sends only URLs on it and checks the key file there; SITE_URL only says where to read the sitemap, and a SITE_URL on another host earns a warning.
- The run exits 1, with the first 500 characters of IndexNow's answer in the log, when a batch is refused, when `/indexnow.txt` never serves `INDEXNOW_KEY`, or when the sitemap is empty. The watchdog reads the workflow's conclusion, so "0 of N submitted" on a green run was invisible to it. Without `INDEXNOW_KEY` the run still skips quietly.

`tests/indexnow.test.ts` pins both.

## The growth pack's four OP18-era guides: what was checked, what was cut — 2026-10-16

The owner's content pack (16 October) held four OP Compare pieces: leader guides for green Monkey.D.Luffy (OP18-022), Karoo (OP18-001) and Saint Gunko (OP18-060), and a keywords explainer ("what is Rush: Character"). They are published as posts in the site's own system, not pasted Markdown: `src/lib/blog/posts/{op18-green-luffy,op18-karoo,op18-saint-gunko,keywords-explained}.tsx`, facts shared in `op18-shared.tsx`.

- **Guides, not dated posts.** All four are `category: "guide"` at `/guides/<slug>` (the pack's slugs, under /guides/): a card's effect and a keyword's rule are evergreen, and the pack expects them to be revised when Bandai publishes OP18, which is how the existing guides (rarities, where to buy) are treated. They are dated 2026-10-16. There is no per-post "updated" field: ArticleView's Article JSON-LD already carries `datePublished` (the post's date) and `dateModified` (the price data's date); no new schema mechanism was built for this.
- **Every fact has a source, or it went.** Bandai's English product page (read 16 October): 20 November 2026, US$4.99 MSRP per pack, "127+1 types", Water Seven and the Holy Knights of God, Saint Gunko and Saint Shamrock as debuts, legal seven days after release. Bandai's Japanese page: 21 November 2026, 6-card packs. Bandai's English and Japanese card lists have no OP18 series yet, so OP18 card TEXT can only be the pre-release text TCGplayer lists: it is quoted from the catalogue as it stood that day, labelled "reported" with the date on every quote, and never called official. Card numbers, names, colours, rarity, cost, power and Life are read from the catalogue at render time, so a card TCGplayer has not listed drops out instead of being printed from a fan site. That removed the pack's Franky OP18-034, Iceburg OP18-061, Mini Merry OP18-078, both Gunko Characters (numbers the pack itself called disputed) and the "parallel Saint Gunko Leader" (TCGplayer lists only the standard one; the FAQ says so, dated).
- **The pack's open questions, answered from data.** Green cards that untap Luffy: Gonbe, Kokoro, Chimney and Nico Robin, quoted as reported. Karoo's Animal-and-Alabasta pool: the card numbers TCGplayer types both ways (`ANIMAL_ALABASTA`), each shown with its live price only when the catalogue holds it, beside Bandai's Block Number rule (Standard from April 2026 to March 2027 excludes Block 1, booster packs 1 to 4, unless a card's number was updated: Bandai topic 013), because four of them are OP04 cards. Gunko's 8000-power bodies: the pack framed it as Holy Knights of God only; the Leader's text counts any Character, so the post says so and counts both from the catalogue.
- **Rules numbers.** Every number in the keywords guide was checked against the English Comprehensive Rules, version 1.2.1, last updated 28 August 2026 (section 10, plus 2-10, 3-7-4, 4-9-2, 6-5-5-2, 7-1-2 and 7-1-3); the pack's were right. Each keyword links its `/keywords/[slug]` page.
- **No typed price, no decklist, no forecast.** Every `[live price from site]` became the reader's market's cheapest listing (and TCGplayer's market price) of the named Leader or of the OP18 booster box, from the loaders, or "not listed yet"; the only typed figure is Bandai's MSRP. No sample decklist is printed until Bandai publishes the set ("would be a guess"). "Likely to drive box value" and similar lines were cut.
- **Hero cards and share images.** Heroes are the Leaders and OP18 cards a post is about, and only once they have art: today none does, so the hero strip is empty and the share image is the title-only `BlogImage`; an older Karoo printing's art is never used for the OP18 Leader.
- **Linked where an OP18 reader lands.** `SET_GUIDES` / `LEADER_GUIDES` in `lib/content/catalogue-guides.ts`: the OP18 set page's "Read next" and the OP18 pre-order board list the three Leader guides, the three Leader pages link their own guide, and `/keywords` and every keyword page link the explainer. A set or Leader without its own guides renders as before.
- `tests/op18-guides.test.ts` builds each post from fixtures in every market and fails on a printed price the catalogue does not hold, a leftover placeholder, an unlabelled quote, a removed card number, or a link to a route that does not exist. `tests/eb05-post.test.ts` now checks that posts are newest first instead of EB05 being first.

## Pre-order pages: Marketplaces pinned on top, stores priced in order, a summary strip — 2026-10-16

Owner (16 October), after RiftCompare's `/radiance-preorders` did well on Reddit as an "N stores compared" link post: the same for `/eb05-preorders` and `/op18-preorders`, with "the eBay links stay at the very top, alongside the TCG(player) ones, and everything else is priced in order." Both pages change through the shared `components/PreorderPage.tsx` and `PreorderProduct.tsx`.

- **This changes the 2026-10-08 "Same ranking as every board" bullet** (OP18 pre-order page) for these two pages only. Each product now has a labelled **Marketplaces** block at the top: eBay first (the cheapest eBay row `productBoard` holds, the priced eBay offer or else the panel's headline listing, exactly as before, with eBay's own postage line; else a "Search eBay" button), then TCGplayer (its cheapest listing; outside the US, or with no listing, a link with the TCGplayer market price drawn as a muted reference, never as a price to buy at). Under it, **Stores, cheapest first**: every open store pre-order by item price (`compareBoardRows`), numbered, the "Cheapest store" badge on #1, five shown and the rest behind "N more stores".
- **What keeps it honest.** The marketplaces are not re-ranked into the stores: they are outside the ranking, never numbered, never counted as a store, never badged, and the block says "shown first, not ranked with the stores · affiliate links". The badge says "Cheapest store", not "Cheapest", because an eBay listing above it can be cheaper (OP18's US box: eBay US$284.99, the cheapest store US$329.99). The product's "From" price is still `board.rows[0]`, the cheapest open offer from anyone, so the pin never moves the number a product is shown at, and the JSON-LD `AggregateOffer` (still `PreOrder`, never `InStock`) covers every open row. The public promises of a neutral order name the exception instead of being left false: `/about`, `/editorial-policy` and `/methodology` (the ordering sections, including their `ebayLive` sentences), the page's own intro and FAQ (also FAQPage JSON-LD), and the board descriptions in the EB05 post and the OP18 guides' shared box line. RiftCompare made the same call for its pre-order table on 15 October.
- **Sold-out stores are listed, last.** The sealed detail carries store rows that are not open (a fresh read saying sold out, or a row not seen for 72 hours, which `freshFromSnapshot` already marks unavailable). `marketRows` drops them and still does (the card page, quick view and sticky bar share it); `productBoard` now also returns `soldOut`, one row per store (its newest observation), never a store that is open here, never eBay or TCGplayer, read through `offerStock` (`lib/sealed-offers.ts`): "Sold out" or "Not seen lately", under a fold after the open rows (open when no store is), with the last listed price in muted text and a "Check" link: no number, no accent price, no buy button. That is the price board's out-of-stock disclosure, for pre-orders: on 16 October most tracked stores had sold out of the EB05 box (US: four of six; Canada: seven of nine).
- **The summary strip** under the intro is computed by `preorderSummary` from the same products the page draws: stores checked in the visitor's market (`storesIn(country).length`, the registry count the EB05 post prints as "We track N stores"), distinct stores with an open pre-order for any of the release's products there, the cheapest open STORE box and who has it (not the eBay or TCGplayer listing, which sit right under it), and days to release. A small line adds the all-market total from offers the page already loads (no extra read): distinct stores listing the release on a fresh read, open or sold out, the markets they are in, and how many are taking pre-orders. TCGplayer and eBay are never counted as stores, here or anywhere.
- **Removed:** the bar under each product ("Prefer a marketplace? … Search eBay / TCGplayer"); both links now live in the Marketplaces block. When an eBay listing is shown, "More listings on eBay" keeps the search one tap away. The page-level "Prefer a marketplace?" eBay strip under the summary stays.
- **Click surfaces:** `preorder_marketplace_ebay` (the listing or the search, told apart by `data-retailer`: `ebay_<mkt>` or `ebay_search`), `preorder_marketplace_ebay_more`, `preorder_marketplace_tcgplayer`, `preorder_row` (stores), `preorder_sold_out`. `preorder_ebay` and `preorder_tcgplayer` are retired with the bar.
- The panel's eBay row now uses the shared `sourceLabel` and `postageLine` ("eBay Australia", "+ £3.45 postage · ≈ £203.44 delivered"), as every other eBay row; an unknown postage still reads "postage at checkout", never "delivered".
- `tests/preorders.test.ts` pins the split (stores only in the ranking, marketplaces apart, sold-out rows last and deduplicated, the summary's counts) and the component's order and classes. Checked at 1280 and 390 px, US and AU, light and dark: no horizontal scroll.
- **Not changed:** deploy cadence (it rides the next weekly release unless the owner asks), the eBay budget, `marketRows`, the card and sealed boards.

## Card pages leave ISR for the CDN — 2026-10-17

**Owner:** "ISR writes is taking a lot of costs on Vercel… it's costing like almost $10 a day. So we need to significantly reduce the cost."

**What the card page cost.** The page went real ISR on 2026-10-14: six hours, on demand, purged by the import's twice-daily `revalidateTag("prices")`.
- One card page is ~350 KB of HTML and ~165 KB of RSC. ISR writes are billed per 8 KB, so each rewrite was about 65 write units.
- There are 7,306 card URLs in the sitemap, and crawlers walk the long tail. A card could be rewritten up to six times a day: four six-hour lives plus two purges.
- That made one long-tail card cost about as much a day as rendering it two hundred times. A long-tail card fetched on 17 October came back `x-vercel-cache: REVALIDATED`, a rewrite.
- One ISR write of this page is about $0.00026. One render is about $0.00001–0.00004 of CPU and transfer.

**The change.**
- The page is `force-dynamic`, with no `revalidate` and no `generateStaticParams`.
- `next.config.js` sends `Vercel-CDN-Cache-Control: public, s-maxage=21600, stale-while-revalidate=86400` for `/card/:slug` (`CDN_PAGES`). Vercel's CDN reads it before the page's own `private, no-store`, keeps the copy for free and never forwards the header to the browser.
- Checked live on DexCompare the same day, with the same header from `next.config.js`:
  - a second request was a HIT;
  - an `RSC: 1` request was cached apart from the HTML (`Vary`), so it cannot poison the page.
- The page still reads nothing per visitor, so one copy serves everyone (`tests/card-isr.test.ts` walks the imports, as before).
- The loaders keep their own Data Cache, tagged `prices` and purged by the import. A render after a purge reads the new snapshot. The CDN copy is at most six hours old, plus a stale serve while it refreshes: the same freshness the ISR life gave.

**Cost of the change.** A CDN miss is a render: a function invocation and Fluid CPU. The CDN keeps a copy per region, so a card seen from two regions renders twice where ISR rendered once. At ~1/20 of a write per render, that still saves an order of magnitude.

**Unchanged:** every other ISR route. These are the homes (`revalidate = 3600`), the pre-order pages, the decks and the five share images that list their params. They are a few dozen paths, not thousands.

**Reversal:** `export const revalidate = 21600` and the empty `generateStaticParams` back in the page, drop `CDN_PAGES` from `next.config.js`, and restore the first test of `tests/card-isr.test.ts`.

## Previews are off — 2026-10-17

**Owner:** "reduce the cost on Vercel in general for all of these sites."

OP Compare still built a preview for every push to every branch. `scripts/vercel-ignore-build.sh` let them all through ("previews are not gated"), and the sessions push `claude/*` branches several times a day. That cost a full build each time, for a URL nobody opened. The sister sites stopped this on 2026-10-14.

**The change.**
- A preview or development build happens only when the commit SUBJECT carries `[preview]` (any case). Add the marker only when the owner asks for a preview.
- `claude/*` branches get no deployment at all (`vercel.json` `git.deploymentEnabled`, as on RiftCompare).
- An unreadable message never builds a preview.
- Production is unchanged: `[deploy]` subjects only, weekly on Mondays.
- `tests/deploy-gate.test.ts` pins it.

## Last known price where a card has none — 2026-10-18

**Owner:** "There's a lot of cards on all these websites with no prices, but in history they did have a price. So maybe we could still have a price on the card, but we make it a different color, and in very fine print, it's like last known price."

**When.** Only where the site said "No price yet" or "—": in that market the printing has no headline at all (no open listing there and no TCGplayer market price), and either the card page shows a sold-out store row as "Last seen" there or the printing's own published history holds an earlier price for that market. A live listing or reference always wins.

**What.**
- **The card page's "Last seen" row first.** Where the card page's price tile shows a sold-out store row ("US$29.50 · Last seen 7h ago": `lastSeen` in `lib/card-price-state.ts`, the newest sold-out store row in the market's own currency, never eBay), the last known price IS that row: its price and the day it was last seen. The snapshot table and the QuickView pass `lastSeen`'s own answer in (`lastKnownTupleOf`), over the very rows the page reads (the builder applies the page's `freshFromSnapshot` to the rows it writes), so a tile, its popup and its card page show one figure. There is one copy of the rule. Coordinator's follow-up, 18 October: Charlotte Chiffon OP03-109's tile had read "US$58.40 · Last known price · 10 Oct 2026" (history) beside the page's "US$29.50 · Last seen 7h ago"; it now reads "US$29.50 · Last known price · 17 Oct 2026".
- **Else the newest history day.** The headline of the newest history day that had one, for the same product id (one series per printing) and the same market. The history files carry exactly the headline's two figures per day (`[day, marketUsd, lowUS … lowEU]`, written from the aggregates the catalogue's `low` comes from), so: that day's cheapest listing in the market's own currency, else that day's TCGplayer market price, kept in USD and converted where it is shown with the live reference's rate (`usdCentsToCountry`, marked "≈"). Another market's listing never fills this one; a v1 day (US low only) counts for the US alone. At most 365 days back, the chart's window.
- `lib/last-known.ts` (pure, client-safe; it takes `lastSeen`'s answer as an argument rather than importing the store registry).

**Where.**
- Card page: where the tile would say "—" (no "Last seen" row either), it becomes "No live price · <place>", the amount muted, and "Last known price · 12 Sep 2026". Computed on the server for all six markets from the year of history the page already reads for its chart (no new read), carried in `MarketTile.lastKnown`, picked by the `MarketTiles` island. The page's existing "Last seen" tile (main colour, under "Cheapest") is unchanged: changing it is the owner's call. The phone buy block and sticky bar stay empty; the board, FAQ, prose and JSON-LD are unchanged.
- The card page's price-history chart: its summary line said "Now <price>" in the price accent even in a market with no live price, where that number is history. `LineChartInteractive` takes `live` (default true, so every other chart is unchanged); the card page passes, per market, whether the headline is live (a listing or TCGplayer's market price), and where it is not the line reads "Last recorded price US$58.40 · 10 Oct 2026" in the muted colours. The QuickView's US chart does the same from the US's own state (an open row or a TCGplayer price). A market with a live TCGplayer price but no listing keeps "Now" over its listing series, as asked ("unchanged where a live price exists").
- Lists: the card tile wherever it is drawn from the catalogue (set pages and galleries, browse and search, colours, the card page's rails), `PriceLine` (the card link grids of leaders and keywords) and the price guide's price cell, through an optional `CardLite.lastKnown`.
- The QuickView popup a tile opens, from the history its API route already loads, so the tile and the popup agree.

**How the lists get it cheaply.** `prices.json.gz` gains an ADDITIVE field, `lastKnown`: card id → one tuple per market (`[YYYYMMDD, cents]` a history listing, `[YYYYMMDD, usdCents, 1]` a history reference, `[YYYYMMDD, cents, 2]` the page's "Last seen" row, `0` nothing), only for cards with an entry. The import builds it in `buildSnapshot` once the offers are grouped (`prices.json.gz` is now written after them): `lastSeen` over each candidate's rows, else the local history checkout (`HISTORY_DIR`, which `recordHistory` has just written), reading only the buckets of cards unpriced somewhere and keeping only their series. The eBay pass has no history checkout and does not aggregate (the prices it publishes are the import's), so it carries the previous snapshot's table over unchanged, read before the output directory is cleared; with neither, the snapshot simply has none and the tiles say "No price yet" as before. Older snapshots lack the field; the seed, the alert rows and an older site ignore it. Measured on the 17 October snapshot and history: 412 of 7,307 cards are unpriced in some market; 410 get a last known price (1,105 market entries from "Last seen" rows, 38 from history, which only started on 3 October), 28 KB of JSON, +4.2 KB gzipped; the catalogue's prices cache entry stays at about 0.5 MB. Per-card history files are never fetched for a tile.

**Never a price.** It lives in its own field (`lastKnown`), never `low` or `marketUsd`, so `headline`, `sortPrice`, `runBrowse`, `sortGuide` and `guideStats` cannot see it: no sort, filter, ranking, index, movers, deals, Rising/Demand, alerts, baskets, collection values or eBay reference uses it, and nothing says "cheapest" or "from" about it. The card page's Product JSON-LD still offers only live US listings; its title, description, FAQ (and FAQPage JSON-LD) and narrative are untouched; the share images decode the catalogue without it (`catalogOf(core, pr, false)`); the sitemap and indexability never read prices. `tests/last-known.test.ts` pins the selection (a sold-out row from yesterday beats an older history point; another currency or an eBay row never does), the builder's use of the page's own `lastSeen` and `freshFromSnapshot`, the ranking functions, an allowlist of the only files that may name the field (a new reader fails), the card page's JSON-LD, metadata, FAQ and prose, the images' catalogue, the snapshot's additive write and carry-over, the drawing, the popup and the chart's summary line.

**Look.** The amount in the secondary text colour (`text-slate-400`, the fine print `text-slate-500`), never the price accent; the words "Last known price" and the date always beside it, so colour is never the only signal; a reference keeps its "≈"; no link, no buy button; a hover title says where the number came from ("a store's listing …, sold out when we last saw it" for a "Last seen" row) and "Not a current price". The date is the site's day-month-year short date spelled with a fixed three-letter month (`fixedShortDate` in `lib/format.ts`, like the share images' `ogDate`): ICU versions disagree on en-GB's "Sep"/"Sept", and a tile renders on the server and again in the browser, which must agree.

**Caching.** The card page is unchanged in kind: `force-dynamic`, the same `CDN_PAGES` rule, nothing in its tree reads a cookie, header or session (`tests/card-isr.test.ts`), no new `revalidate`; the payload grows by one small field for at most six markets.

**Judgement calls.**
- Today the cards with a last known price are mostly promo, event, trophy and serial-numbered printings, and some figures are single asks: the history's US$20,000 listing for Rebecca OP15-039 Flame-Flame Fruit Coliseum on 12 October, or sold-out rows such as A$202,999 for the Monkey.D.Luffy ST01-001 Serial Number. A tile shows exactly what the card page already shows as "Last seen" (or what the live headline showed that day); the date and the muted "Last known price" say what it is.
- The card page's existing "Last seen" tile (a sold-out store row's price, in the accent colour, under "Cheapest") is left as it was; it predates this rule, and changing it is put to the owner.
- Not done: the set page's "price guide" table (its column is the cheapest in-stock listing only, so its "—" is already the truth), sealed products, the watchlist, the binder and its share page (values), the deck pricer.

## BeachesTCG (AU) joins as a sealed-only store; event entries are never products — 2026-10-19

**Owner:** "Can we add this website to the stores for all the relevant compare sites? I think they might only do sealed products, not sure about singles. Australian. https://beachestcg.com.au/"

**What the store is** (read 19 October). Shopify (`qf1nsm-k0.myshopify.com`), AUD, ships within Australia only (`/meta.json`), robots.txt allows `/collections/*/products.json`. Its sitemap has one One Piece collection, `one-piece`: 27 products (page 2 empty), 3 in stock. English sealed (Set Sail SD-01, starter decks ST-06 to ST-28, OP-07 to OP-13 packs, OP-10/OP-13/OP-17 boxes), 8 Japanese packs and boxes, and one event entry. No singles.

**The entry.** `beachestcg`, "BeachesTCG" (the store's own name), AU, `collections: ["one-piece"]`, `sealedOnly: true`.

**Sealed only (`StoreInfo.sealedOnly`, new).** The store's listings go through `matchSealedTitle` alone. A title with a card number is the miss `sealed-only-single`, so nothing it lists is ever priced as a single, even if singles appear in that collection later. /admin/store-health would then show the misses, and dropping the flag lets the singles matcher read them. That is the owner's call.

**Event entries are never products, at every store and on every path** (`isEventListing` in `lib/match.ts`, the miss `event`). Beaches lists "One Piece - Pirates Party 2026 Vol.3 2-on-2 Battle format - Sat. September 12, 2026 01:00 PM" inside its One Piece collection. Its product type is "Event Entry" and it is tagged SEALED. It was skipped only because no product word happened to fit. Two things now mark a listing as an event:
- a product type that says it is an entry or a ticket ("Event Entry", "Tournament Entry", "Tickets");
- a title that states a time of day ("01:00 PM", "@ 1:00pm", "10am Start").

The rule only takes listings away. In the 18 October snapshot, none of the 657,673 store offers has a URL handle that states a time of day, so the title test removes nothing priced today. The snapshot keeps no product types, so the type test could not be replayed; it names only entry and ticket types. Real titles from Beaches' One Piece and events collections are in `tests/match.test.ts`.

**One sealed rule, for a real naming difference.** A title with no set code and no set name that says "starter deck NN" names the set TCGplayer calls "Starter Deck NN: …", and no other. The real title is Beaches' "starter deck 24", which is ST-24.
- ST-10 and ST-13 are Ultra Decks, so "starter deck 10" names nothing.
- ST-01 and its Super Pre-Release edition share the number, so a bare "starter deck 1" stays ambiguous.
- A number followed by pack, x or bundle is a count, not a deck.

Before this rule, such a title found no product at all (with no code and no name, no set fitted). So the rule never moves an existing match: it only turns `sealed-no-product` misses into matches.

"Op13 booster box English" and "ST22 - starter deck" already matched (OP13 box, ST-22) and needed no rule.

**Japanese product** is skipped as `foreign` (FOREIGN_LANG: "JAPANESE", "JPN"), never matched to the English product. The catalogue is TCGplayer's English list.

**Dry run.** The import's own per-product path (matcher with the store's tags, product type and sealed-only flag; the shared-title guard; best variant; AUD→USD; the plausibility check) was run over the saved products.json (`tests/fixtures/stores/beaches-one-piece-products.json`) against the 18 October snapshot's catalogue, writing nothing. `scripts/probe-stores.ts --key=beachestcg` (the live reader, read-only) found the same collection and the same 18 matches before the price check. The result: 15 offers, 2 in stock (Set Sail Deck Set A$34.99, Starter Deck 22 A$34.99). 8 were skipped as foreign and 1 as an event. 3 matched but were refused as implausible: ST-23, ST-28 and the OP-09 pack, all sold out and under half of TCGplayer's market. 3 of 27 is over `IMPLAUSIBLE_SHARE`, so /admin/store-health will list Beaches under "Needs a look" with an implausible-prices alert while those stale prices stand. The threshold is unchanged.

**Postage.** There is no `/policies/shipping-policy` (404). The FAQ gives no rate. The terms (`/pages/terms-conditions`, §4) say "Shipping costs and estimated delivery times are provided at checkout and may vary based on your location and chosen shipping method." So there is no `shippingCents`, no `policyUrl`, and an `"unmeasured"` line in `shipping-rates.json` (the market estimate, never a measured rate). The postage probe carts singles, so it cannot measure this store.

**Health.** No new check. The watchdog's store check (`collectStores`) and every store-health alert (failing, empty read, no listings, stale, listings or match rate dropped, implausible prices) run over the whole registry, so Beaches is counted like any store.

**Before the release.** The import runs from `main`, but the site runs the last release. The site deployed now (8a7d22c) does not know the key. Rendering its board with an offer from `store:beachestcg` gives no crash and no hidden row: the row is labelled with the raw key "beachestcg", with "postage at checkout", on AU sealed pages and quick views. The store is missing from /stores and the sitemap. That lasts until the next Monday release, or about an hour if the change lands on `main` before the 07:07 UTC import on a release Monday. Best Basket prices only its own registry's stores (`basketStoresFor`), so the deployed site leaves Beaches out of it. Beaches lists no singles anyway.

## A search box inside the card filters — 2026-10-19

**Owner:** "In the database, when you have the filters, there should be a search bar in the filters as well — a filter by just keywords — so you don't need to use the search bar at the top of the website."

**What.** `BrowseFilters` opens with a "Search" box (`type="search"`, `name="q"`, placeholder "Card name or number…", `maxLength` = `QUERY_MAX`, 80, what `parseBrowse` reads). It writes the same `q` the header search writes, so it matches what `lib/search.ts` matches (name, number, printing, rarity, type, set, nicknames), ANDed with every other filter. It is the named field the hidden `q` input used to be, so the GET form still works without JavaScript. On /sealed's terms: it applies as you type after a 350 ms pause, and at once on Enter or blur. Every change goes through `withKeywords` and `canonical()`, so the other params stay and the page goes back to 1.

**Where.** /browse and every set page (the set stays fixed; `runBrowse` already searched before it filtered by set). Not in the price guide's panel: its toolbar already has a search box for the same `q` directly above it. Two boxes for one param on one screen would be one too many. There the panel takes `hide={["q"]}` and carries the words as a hidden field. The guide's `runGuide` honours `q` either way.

**The words are a filter now, so they count and they clear** (this reverses "the search words (q) are not a chip" in `lib/filter-chips.ts`, from the 2026-10-03 filter-chips work). The panel's "Clear (n)" counts them, as /sealed's does. `FilterChips` shows them first, quoted (“zoro”), with one tap to remove. "Clear" and "Clear all" empty them, as /sealed's "Clear" does, and the box empties with them. Sort and page size still stay. A panel that does not show the box (the price guide's) neither counts nor clears the words; its chip and "Clear all" still do, so each control clears exactly what it shows.

**Keeping the box and the URL in step.** The box refills whenever `q` changes from elsewhere: the header search, a chip, Back/Forward, "Clear". The one exception is while the visitor is typing in it and the URL is only catching up with what this panel last sent. Without that, a slow render of "luffy" would wipe the " gear" typed since. The pause timer calls the latest render's apply, so a tick made during the pause is not undone by a query read before it.

**A comma in the words.** `canonical()` used to split every key on commas, so "luffy, zoro" became "luffy" on the next filter change. Single-value keys now keep their whole value.

Pinned by `tests/browse-filters-search.test.ts` (the field rendered through Next's router contexts, the pages that show or hide it, the set page's and the guide's `q`) and `tests/filter-chips.test.ts` (`withKeywords`, `filterCount`, the chip, `clearFilters`). No loader, cache, `revalidate` or database read was added.

## 2026-10-19: A third Neon database (OP3), and fewer wakes of it

**Why.** OP2 reached Neon's monthly compute limit. A new project resets the allowance;
the code also asks for less of it.

**Decisions.**
- **`OP3` wins over `OP2`, then `DATABASE_URL`** (`src/lib/db-url.ts`, `db-push-safe.sh`,
  every workflow's `DATABASE_URL` expression). The **Migrate database** workflow now copies
  OP2 (else the old one) to OP3, PRIVATE tables only: the catalogue, offers and eBay state
  are the snapshot branch since 2026-10-14, so Set/Card/Sealed/Ebay* are in `SKIPPED`.
  Order: create the project, set `OP3` in GitHub and Vercel, run the migration (dry run
  first), run the import, then deploy (a Vercel env change needs a build). The old project
  is only read.
- **Compute is time the database is awake** (it suspends after about five idle minutes), so
  every request-time or scheduled query is a wake. Cut: card views are counted in memory
  and written in one batch per half hour per instance, not one write per view
  (`card-views-server.ts`); the launch-promo counter is cached 15 minutes, not 30 seconds
  (every popup view woke it); the email outbox runs every three hours, not hourly; the
  watchdog three times a day, not six.
- **Cost of that:** welcome and confirmation emails wait up to three hours; the health report
  is up to eight hours old; popularity counts lose what an instance holds when it is
  recycled; a new sign-up shows in the promo counter within 15 minutes.

## 2026-10-22: Don Games asked to be listed more fully

The owner of Don Games (AU, already a store here) wrote through the inbox asking for a
wider range of their cards, then made a Shopify collection "One Piece Singles" for us.
That handle was already read (the importer discovers `*one-piece*` collections from the
sitemap), so the change is that it and the two English sealed collections are now
CONFIGURED handles: a configured collection that cannot be read fails the store's read
and keeps its last offers instead of publishing a part-read store. The old
`st05-one-piece-film-edition` handle is no longer needed (the singles collection holds it).

Measured the same day against their live feed (4,459 singles): 3,642 matched (82%), 2,822 in
stock. The misses are, by reason: 525 "no printing" (their names for stamped and promo
variants: "Gift Collection Alternate Art", "Dash Pack", "Extended Art", event names where
TCGplayer says "Gift Collection 2023", "Box Topper", "Pre-Release", "Judge Pack Vol. 6",
"Premium Card Collection -Best Selection Vol. 5-", "Promotion Pack 2022", "Full Art"), 204
DON!! cards with no card number, 25 ambiguous (mostly P- promos), 38 Japanese. No matcher
rule was loosened: an ambiguous listing is skipped, not guessed. The owner offered to rename
variants to TCGplayer's wording, which is the safe fix; the exact wording was sent back to him.

## 2026-10-23: SEO sprint: one store count per framing, sister-site block, three query guides

The homepage meta description said "375 stores" (every market's live stores) while the body
said "139 stores" (the US). Both are real counts from the same stats, so the framing is now
explicit, not one number: titles, meta and social copy say "N stores in six markets"
(`liveStoresAll`), and on-page US counts say "N US stores" (`statsByCountry.US`). The
homepage FAQ questions are real `<h3>`s inside their `<summary>`, so the visible questions
match the FAQPage JSON-LD. Organization and WebSite stay site-wide in the root layout (one
node each, `@id`-referenced); BreadcrumbList stays in `Breadcrumbs.tsx`; card and sealed
pages keep their Product + AggregateOffer from live offers only (never `lastKnown`).

A static "Compare other TCGs" block (`CompareOtherTcgs.tsx`, from `SISTER_SITES`, game-named
anchors, followed links) sits on the homepage, card, sealed and article pages; it reads no
request, so the CDN-cached card page is unaffected. Sealed product pages now show
RelatedGuides (the set's own guide first). Three guides each target one query
(`op17-booster-box-price`, `one-piece-booster-pack-price`, `one-piece-starter-deck-prices`),
built at render from the snapshot like every other post, so a figure always matches the
page it links to.

## 2026-10-24 — Halloween ("Thriller Bark awaits"), ported from RiftCompare

Owner: make the site Halloween-themed like RiftCompare, reverting by itself.
`src/lib/season.ts` is RiftCompare's: 16-31 October in the VISITOR's local
time, `SEASON_BOOT_SCRIPT` stamps `data-season` on `<html>` before paint (no
cookie or header, so the CDN-cached `/card` page stays one copy), `?season=
halloween|off` previews it. Only the home hero carries markup
(`HalloweenDecor`, `ThrillerBarkComing`, in the HTML a day either side of the
window via `seasonMarkupLive`); CSS shows it only under the attribute, so on
1 November it is gone with no deploy. Decor (cobwebs, spiders, bats,
jack-o'-lanterns) sits in the hero's aria-hidden background layer under the
content; on phones bats and spiders sit out and pumpkins shrink into the
corners, so nothing crosses text. Reduced motion stops it. The dark theme's ink
ramp turns violet at the same lightness; brand red, buy and eBay colours are
untouched. The teaser links to `/search?q=Brook` (no card slug is guessed).
`tests/season.test.ts` pins the window and the gating.

## 2026-10-24 — Dark theme is the default again

Owner: new visitors get dark, as on RiftCompare. Reverses "Light theme is the
default" (2026-10-03). `DEFAULT_THEME` is `dark`; the root layout renders
`<html data-theme="dark">`, the boot script's fallback is `DEFAULT_THEME` (no
second literal to drift), `viewport.themeColor` is the dark page colour and the
toggle hydrates as dark. A saved `theme` cookie (either value) and the legacy
`op:theme` migration are unchanged, so nobody who chose light loses it. Still no
server-side cookie read and no `prefers-color-scheme`: the CDN-cached pages stay
one copy, and the inline script stamps the choice before first paint.
`tests/theme.test.ts` pins the dark fallback.

## 2026-10-24 — Blog thumbnails and in-post card tiles; cards without a scan

**Blog (owner: "like RiftCompare's").** The `/blog` index card's thumbnail is now
the post's own share image (`/blog/<slug>/opengraph-image`, 1.91:1, RiftCompare's
hero-strip shape), not three raw card scans: the share image draws only cards
that have art (or its data-free fallback), so an OP18 post whose cards have no
scan yet still shows a real picture, and the index no longer builds every post
to find hero cards. It is the same ISR image (a day) social sites fetch, so it
is drawn at most once a day. Posts embed RiftCompare-style tile grids
(`CardGrid` in `components/blog/BlogBits.tsx`: the site's own `CardTile`, price
in the reader's market) for their chase and key-card lists; long ranked lists
(top 20, card lists by rarity) stay tables.

**Cards without a scan.** 234 of 7,329 printings in the snapshot have
`hasImage` false (2026-10-24): every OP18 card (41, before release), OP16
release-event cards (75), promos (48), LT-01 (35), EB05 (19), demo-deck cards
(12), 4 others. The import is right: TCGplayer has published no image
(`tcgplayer-cdn …/<id>_400w.jpg` answers 403 for them). Bandai's card list
(`en.onepiece-cardgame.com/images/cardlist/card/<CODE>.png`) has EB05 base
cards but not OP18 yet, maps parallels to `_pN` files we cannot match to a
TCGplayer printing without guessing, and sends `Cross-Origin-Resource-Policy:
same-site`, so browsers refuse it as a hotlinked `<img>`. No fallback source,
then: such a printing shows a card-shaped "Image not published yet" frame
(`CardImage`/`CardArt`), never another printing's art, and picks up its scan
from the next import once TCGplayer posts it.

## 2026-10-24: The eBay quota goes to what visitors click, never under US$20

**Why.** The owner saw US$5 cards with eBay prices while US$50 cards had none. The
2026-10-09 "as many as the quota allows" rule (`marketFloors`) let each market's floor sink
to US$3 and ranked cards by price alone, so quota went to cheap, unwanted cards and the
dearer, searched ones waited. A US$5 click earns almost nothing; the quota is the scarce
thing.

**Decisions.**
- **Hard floor US$20** for singles and sealed in every market (US$40 EU kept), whatever the
  demand (`SINGLES_ABS_MIN_CENTS`, `SEALED_MIN_CENTS`; the env floor can only raise it).
  `marketFloors` and `EBAY_TOP_CARDS` are removed. The pass now also deletes eBay price rows
  and panels left under the floor by earlier runs, so cheap cards lose their eBay price at the
  next pass instead of after 72h.
- **Demand decides the queue.** Points = searches x 3 + opens (`CardDemand`; half after 45
  quiet days), for sealed the `sealedview:<id>` Counter rows (new: sealed opens were not
  counted at all; written by `SealedViewBeacon` and the sealed quick view through the same
  batched endpoint). HOT = 10 points, or a single of US$100+: tier S1, every 48h, first.
  Everything else above the floor is tier S2/P1, every 72h, most overdue first (the rotation),
  ties by price x (1 + demand). The top-up of a run's leftover budget uses the same order, so
  hot pairs are refreshed ahead of schedule before cold ones.
- **Not done:** outbound-click data (`ClickEvent`) is retired, so "clicking sealed" means
  opening the product page or quick view. If click tracking returns, feed it into the same
  `demand` field.

## 2026-10-26: Pack opening simulator (`/tools/pack-sim`)

**Why.** Owner: add features beyond price comparison that bring visits and buy clicks.
RiftCompare's pack simulator is the only one of its games Google sends people to (124
clicks in 90 days to 2026-10-16; the rest 0 or 1, TCGEmpire DECISIONS "Seraphine's
Piano"), "one piece pack simulator" is a common search, and every pull ends beside a
real box. OP Compare already had the pack and the community pull rates (Box EV).

**Decisions.**
- **Same pack, same rates as Box EV.** `lib/pack-sim.ts` deals 7 C, 3 UC, an extra slot
  (Manga, Treasure, SP, Parallel or Leader at each one's per-pack rate, rarest first,
  else a common) and the rare slot last (SEC, SR, else R), using `derivedRates()`, so the
  simulator and the calculator never disagree. A pool the set lacks never pays out.
  `tests/pack-sim.test.ts` pins the shape and that the rates are Box EV's.
- **Prices are TCGplayer US market, converted in the browser,** as Box EV; an unpriced
  card is bulk (worth nothing). One render serves every visitor.
- **One page per released booster/extra/premium set** (`/tools/pack-sim/<set>`, for
  "OP13 pack simulator" searches) plus the hub on the newest set. Set pages are
  `force-dynamic` and CDN-cached through `CDN_PAGES` (6 h + a day stale), never ISR or
  prewarmed; the hub is ISR 86400 like `/tools/box-ev`. Each page ships only its own
  set's pools.
- **"Open a box"** deals a whole box and sets its pull against the cheapest in-stock
  box we track in the visitor's market, with the affiliate link (`data-page="pack_sim"`),
  "compare box prices" and "buy the singles". No score is stored server-side: the best
  pack lives in `localStorage` only, so the page writes nothing.
- **The pull tracker (`/tools/pull-tracker`, same day)** reads the same set data
  (`tools/pack-sim/load.ts`): tap what a real box pulled, see it against what you paid
  (pre-filled with the cheapest box in your market). Pulls live in `localStorage`; a
  shared result rides in the link's `#fragment` as card ids (`lib/pull-tracker.ts`), so
  the server never sees it and every visitor gets the one CDN-cached render. No binder
  save yet (RiftCompare's sends the pulls through the collection import); add it if
  people use the tracker.

## Store partner codes — 2026-10-26

Owner, after the strategy review: "execute on all the recommended items". The same
program as RiftCompare's (its DECISIONS.md, "Store partner codes: the store links
start earning"): store links earned nothing, eBay and TCGplayer were the only paid
links. `src/lib/store-partner-deals.ts` lists partners: an exclusive discount code
shown by `StoreCodeChip` beside that store's rows (the card board, both quick
views, the store page) and/or the commission parameter of its affiliate app, which
`affiliateUrl` adds, so `isPaidLink` labels the row. The offer is
`/stores/partners`, linked from `/stores` and the editorial policy. Empty until a
store signs.

- A label, never a position: the board stays cheapest first, the shown price is
  before the code, and nothing that ranks reads the list
  (`tests/store-partner-deals.test.ts`).
- A code hides 30 days after its last checkout test or on its end date, decided
  after mount (pages are cached for hours). The watchdog's `store-codes` check warns
  a week ahead.
- **Store links now carry `utm_source=opcompare`** (`utm_medium=referral`,
  `utm_campaign=<page>`), as RiftCompare's have since 2026-10-22: anchors are
  noreferrer, so a store could not see what we send, which is the evidence a
  partnership needs. An existing `utm_source` is kept; eBay, TCGplayer and partner
  links keep their own tagging.
- Who to approach first: each store page's "Cheapest in <market>" count.

## One family of sites — 2026-10-26

Same review: one family people recognise, no domain moved. The footer line reads
"Part of the Compare Empire family" and adds Gundam Compare and Lorcana Compare to
`SISTER_SITES` (so About and Who writes this name them too). YGO Compare joins once
it is public.

## The phone Cheapest block names the paid marketplace — 2026-10-27

Owner: more eBay and TCGplayer clicks, placed where buyers see them on a phone
and clicked because they are worth it. Below lg `CardTopBuy` showed one row
under the card's name, and in the snapshot of 2026-10-27 a store that pays
nothing is the cheapest row on 517 US cards (TCGplayer within 20% on 289) and on
most cards elsewhere (eBay within 20% on 134 in AU, 100 in CA, 38 in the UK).

When the cheapest open row is not a paid link, the block now adds one muted line,
"or US$10.80 on TCGplayer (+8%) →" with a Paid link tag, for the cheapest paid
row within 20% (`paidAlternativeRow` in `lib/quick-view.ts`, computed per market
on the server like `best`). A real row of the board at its real item price with
how much more it is: never called cheaper, never reordered, and the Buy button
stays on the cheapest. Its clicks are `buy_click` with `surface: card_top_alt`
in Vercel Analytics. Same change as RiftCompare's of the same day.

## No email per feedback or rating — 2026-10-27

The owner, across the sites: "stop sending me emails for every single feedback
… and every single rating … I can check in the admin dashboard." The hourly
outbox (`owner-notify.ts`) no longer reads feedback, and feedback no longer
counts toward `inboxTotal` or the oldest-waiting date, so the watchdog never
alerts over it. It still shows in `/admin/inbox`. Contact messages, support
tickets, price reports and store suggestions are still emailed, since those
need a reply or a fix.

## eBay and TCGplayer lead every price board — 2026-10-27

Owner: eBay and TCGplayer at the very top of every price list, even when they
are not the cheapest. `PriceBoardView` now draws the market's cheapest eBay row,
then its cheapest TCGplayer row, then the stores by price. With no eBay row the
eBay search is the first row (it moved up from under the board); outside the US,
with no TCGplayer row, TCGplayer's market price is a labelled reference row
("may not ship to your country") and the card page's separate `TcgMarketPrice`
block shows in the US only. Pinned rows carry "Shown first" beside "Paid link",
keep their PRICE rank in the number column, say "+N% vs cheapest" when dearer,
and "Cheapest" stays on the real cheapest. Clicks: surface `board_pinned`. The
headline, `CardTopBuy`, the sticky bar and JSON-LD still read the price order.
`/methodology`, `/about` and `/editorial-policy` say so. Same change as
RiftCompare's that day.

## Every site links the whole family — 2026-10-27

The owner, once YGO Compare existed: "our website should all have all of our
compare websites now in the suite of websites … just try to backlink all of
it." Every site's footer now links the other eight: RiftCompare, OP Compare,
DexCompare, MTG Compare, Gundam Compare, Lorcana Compare, YGO Compare
(ygocompare.com), CamCompare (www.camcompare.app) and Compare Empire
(www.compareempire.com, Australian tech prices), each on the host it already
uses (no apex or www change). Plain followed links, never sponsored: they are
our own sites. The link text says what each compares ("Yu-Gi-Oh! card prices",
"Camera and lens prices"), with the site's name after it, rather than the
brand alone. MTG Compare is sealed-only since 2026-10-21, so its anchor now
says "Magic: The Gathering sealed prices" everywhere.

Footer only. In-page blocks ("Compare other TCGs" on card and product pages,
the article blocks) keep to card games, and the two sites that are not card
games are labelled as the wider family, so nine look-alike sites linked from
every page body never read as a link network.

`SISTER_SITES` gains YGO, CamCompare and Compare Empire; the two non-TCGs
carry `notTcg`, so `CompareOtherTcgs` and About's one-per-game line read
`TCG_SISTER_SITES`, and About names the other two separately.

## Decks: one TCGplayer cart for the whole list — 2026-10-27

**Owner:** take the affiliate-channels review's recommendations ("let's implement
all of this"). Its idea #2: a deck's TCGplayer cart is worth more than one card's
click, because TCGplayer credits the entire cart to the first affiliate click
(48 hours) and pays about 2.6 times what eBay does per click across the family.

**What.** A published deck (`/decks/[slug]`) and the deck builder (`/deck`) show
"Buy all on TCGplayer": one Mass Entry link with the whole list in the URL
(`src/lib/tcgplayer-cart.ts`, product line "One Piece Card Game"), wrapped
through `affiliateUrl` (sub-id `tcgplayer_cart`). Before this the page offered
only "Copy list", which earned nothing. Names only: Mass Entry reads a bracket as
a set code, and our numbers ("OP05-119") are not set codes. RiftCompare got the
same change the same day, and the Discord bot's `/deck` command uses the same
link.

**Measure.** Clicks with `data-page="deck_cart"`, and TCGplayer `sharedid`
`tcgplayer_cart`.
## The cheaper marketplace leads the pinned pair — 2026-10-27

The board pinned eBay above TCGplayer whatever their prices. In the US
TCGplayer is the cheapest row on most cards, so a dearer eBay listing sat on
top of it, and TCGplayer pays about 2.5 times more per click than eBay (30 days
to 2026-10-26, across the family). `pinnedOrder` (`lib/board.ts`) now puts the
cheaper of the two pinned rows first, TCGplayer on a tie; both are the same
market's rows. Everything else in the entry above stands. Measure: `board_pinned`
clicks by retailer a week after release against the week before. Same change on
RiftCompare, Gundam, Lorcana and YGO Compare.

## Search Console: one page per search, and RiftCompare's crawl rules — 2026-10-27

**Owner:** port RiftCompare's SEO to every site; where two of our pages compete for one search, merge them.

Search Console (90 days to 24 Oct, the `gsc-cannibal` report in TCGEmpire's maintenance workflow,
which reads every sister property) found one split on OP Compare: "op18 green luffy deck" and three
variants showed both `/leaders/monkey-d-luffy-op18-022` (more impressions, 4 clicks) and
`/guides/op18-green-luffy-leader-deck-guide` (20 clicks: the better answer). The guide now owns
"<leader> deck": a Leader page with a deck guide links it in its header ("Building the deck?
Read …") and its card section is "Cards that share <leader>'s types", not "Cards for a <leader>
deck". Leaders without a guide keep the old heading. Neither URL is redirected: each earns clicks
for its own searches.

`robots.ts` takes RiftCompare's 2026-10-16 rules: the same bulk scrapers are blocked, and
query-string URLs are not crawled (every card is in the sitemap; Next's assets, share images and
icons stay allowed).

## Graded price guide — 2026-10-27

`/graded` lists every One Piece card with a live graded slab on eBay in the
visitor's market: the cheapest PSA 10, PSA 9, BGS 10, BGS 9.5 and CGC 10
listing (item price, in the market's currency), TCGplayer's raw market price,
and an EPN-tagged eBay search for the row's best grade. It is the Graded tab of
every card page, across the catalogue. RiftCompare shipped the same page the
same day (affiliate channels research, owner: "do all of it").

The rows come from the snapshot's `ebay.json.gz` slabs (zero extra eBay calls)
through `getGradedGuide(market)` in `data.ts`, cached six hours under the
`prices` tag, at most 250 rows a market (tens of KB). Slabs older than
`PANEL_MAX_AGE_HOURS` are left out, as on the card page. They are asking prices
and the page says so; nothing here enters a price row, an alert or a basket.
In the sitemap and the nav. Tests: `tests/graded-guide.test.ts`.

## One family page and "Searching another game?" instead of a hub domain — 2026-10-28

The owner asked whether a separate hub site (tcgcompare.app or "TCG Empire")
should proxy all the compare sites to win generic queries like "compare TCG
card prices". Not built. A proxy that shows the same card pages would copy
the sister sites and split their rankings (the split-query problem fixed on
RiftCompare the day before). A link-only hub on a new domain has no authority
and no card pages to rank with. TCGPriceEmpire, a full multi-game site, was
built once and never launched (archived in CompareEmpire on 2026-10-27).
Buying the domain is the owner's call and is on hold.

What shipped instead, at no cost:

- **"Searching another game?"** Under a search on each of the seven
  card-game sites, a line links the same words to every other card-game site's
  own search (its SearchAction target). Someone typing "Charizard" on
  RiftCompare is pointed to DexCompare instead of a dead end. These are search
  links, so they're `nofollow`: a results page is noindex everywhere. Nothing
  is fetched from the other sites.
- **One `/tcg-price-comparison` page, on RiftCompare only.** It lists every
  game we compare, has a search box that sends the words to that game's site,
  and is linked from RiftCompare's "Compare other TCGs" footer heading. One page
  on the strongest domain, never a copy per site, so the family never competes
  with itself for the generic query.

## A TCGplayer strip of real cards beside every eBay chase strip — 2026-10-28

**Owner:** "more TCGplayer ads and more eBay ads … banner ads with the actual
cards", every site but RiftCompare.

* `TcgplayerChaseStrip`: the same dearest chase printings as the eBay chase
  strip, each with its art and TCGplayer's market price, linking to the card's
  TCGplayer product page (the catalogue id is TCGplayer's productId) through
  the Impact link, tagged `tcgplayer_strip`. Labelled "Ad", hidden for ad-free
  members, disclosed underneath. No new data: it reads the chase snapshot.
* `EbayChase` renders it right after the eBay strip everywhere that strip
  already ran (home, sealed, sets, price guide, movers, market, articles), and
  the card page gains the pair at the bottom, after "More from <set>": below
  the board, the chart and the related cards, never between a buyer and a
  price. No pop-ups.
* TCGplayer Direct reached Australia on 2026-10-07 for Magic, Pokémon and
  Yu-Gi-Oh! singles only, so the strip claims nothing about One Piece shipping
  outside the US ("US marketplace, prices in US$").

## A minimal rail and a price-first homepage — 2026-10-28

**Owner:** "too much going on the sidebar … make it more minimalistic, so it's
literally just price comparison"; guides and blog "to the very bottom"; Today's
Top Deals below the sealed products and the most popular cards; and the search
box must say sealed products are searchable too.

* The desktop rail and the phone menu (unfiltered) render `RAIL_GROUPS`, 14
  links: Compare prices (cards, sealed, price guide, sets, graded, deck pricer),
  Market (movers, Deal Finder, stores), Your account (collapsed), and Guides &
  News last. The rail's "Search features" box is gone with the long list.
  `NAV_GROUPS` stays the full index: ⌘K, the phone menu's search, the footer
  site map and /llms.txt still reach every tool, so no page lost its links.
* Homepage and region homes: hero → sealed shelf → popular cards carousel →
  Today's Top Deals → eBay chase banner → price-guide callout → the rest, with
  the guides and blog band (`EditorialHub`) at the very bottom. The return-visit
  tool tiles left the homepage.
* Placeholders: the hero says "Search any One Piece card or sealed product…",
  the header "Search cards or sealed products" (`CardSearch`'s default).

## Store audit: 41 stores added, 9 dead ones out — 2026-10-28

**Owner:** check every site's store health and make sure the latest stores
are on it.

* **Health.** Nine stores matched nothing in stock for days (closed, no
  longer Shopify, or One Piece gone from their collections): removed. The
  import's "db.$transaction is not a function" in the sealed-watch step is
  fixed (`sealed-watch-run.ts` builds its db from the public client for
  offers and sealed and binds `$transaction` to `prisma`).
* **New stores** came from two places: every store on the eight sister
  sites' registries, and the official Riftbound store registry's Shopify game
  stores. Each was probed from a GitHub runner in its market with the real
  matcher, on the One Piece collections it has; it is added only if real
  products match and are in stock, it charges its market's currency, and it
  is not a second address of a store already listed. The comment above each
  entry is what the probe saw.
* **Pickup-only stores stay out.** A store whose checkout quotes no postage
  to any address we measure (Cosmic Bham, PF Comics, Game Academia) is not
  added: a price nobody can have delivered is not a comparison. Danish and
  Swedish stores are skipped (they charge DKK/SEK, and prices are never
  converted).
* Postage for every new store was measured and is in `shipping-rates.json`.

## TCGplayer strip in the Gundam Compare design (2026-10-29)

Owner, after seeing Gundam Compare's "Top Gundam cards on TCGplayer": every card site should have that strip, beside the eBay one. `TcgplayerChaseStrip` keeps its data (the snapshot's chase cards, TCGplayer market price), placements and `tcgplayer_strip` tag, and is now drawn like Gundam's: a boxed, horizontally scrolling row of up to 12 cards with the price on a badge over the art, "TCGplayer market" under the name, an "Ad" label, a "Shop TCGplayer" button and end tile, and the disclosure inside the box.

## Small eBay + TCGplayer pair near the top, and on every shopping page (2026-10-29)

Owner: on card and sealed pages and the quick views the eBay and TCGplayer strips should also show "near the top, but much smaller so it's not intrusive", and every other page (pre-orders, lists, tools…) should carry them too. `MiniChaseAds` draws the same chase cards as the full strips (`getChaseStrip`) as 56px tiles in one slim box: an eBay row (live listing in the visitor's market, else a search link with the card art) and a TCGplayer row (market price). The box has an "Ad" label and the disclosure inside it, and is hidden for ad-free members (`data-ad-placement`). Where it goes:
- under the buy block on `/card/[slug]` and under the price tiles on `/sealed/[slug]`;
- in both quick views, which get `chase` added to their `/api/card` and `/api/sealed` payloads;
- above the footer's text ads (`FooterMiniChase`) on every page without the full strips, except account, admin and sign-in pages. That copy fetches `/api/chase`, a CDN-cached route (6 h + a day stale), so the root layout never reads a loader, which would cut every page's cache life to the loader's.

Clicks report as `*_mini` retailers (`ebay_chase_mini`, `tcgplayer_strip_mini`) and `chase-mini` / `tcgplayer_mini` sub-ids, so this placement is measured apart.

## 2026-10-29 — Amazon links on sealed pages

The owner: Amazon Associates commissions are coming in on the sister sites; every site should carry Amazon. OP Compare had none.
One Piece sealed (booster boxes, starter decks, double packs) sells on Amazon, singles barely do, so Amazon goes on sealed pages only:
an "Also on Amazon US / AU" search under the sealed product's price board (`AmazonCheck`, ascsubtag `oc-<market>-sealed-amazon`) and an
"Amazon →" button beside eBay in `/sealed`'s marketplace searches (`oc-<market>-sealed-page`). `src/lib/amazon.ts`: Amazon US
(`AMAZON_US_TAG`, else `AMAZON_ASSOCIATE_TAG`, else `riftcompare-20`, the owner's US account until an `opcompare-20` ID exists),
Amazon AU (`AMAZON_AU_TAG`, else `compareempire-22`); the UK, Canada and the EU only once `AMAZON_UK_TAG` / `AMAZON_CA_TAG` /
`AMAZON_DE_TAG` is set (an untagged link earns nothing); never Singapore. No Amazon price, rating or stock (no Product Advertising
API), never a row of the board, never in alerts or baskets; the Associates statement beside every link and in the footer.

## 2026-10-29: A chase-card post for every released set

Owner (29 October): the smaller sites need many more useful posts, and RiftCompare's Google traffic comes from set
and chase-card searches. So every released booster, Extra and Premium set from OP09 on gets a "<set> most valuable
cards" post (`src/lib/blog/posts/set-value.tsx`, one factory, one row per set in `SET_VALUE_SPECS`), plus a
holiday gift guide (`gift-guide.tsx`). Cross-set Manga, SP and Treasure Rare guides were merged and removed the same
day, before any deploy: `/cards/printing/manga`, `/sp` and `/treasure-rare` already rank those cards under the same
titles, and a guide repeating the list would split the query with them. Link those facet pages instead. Every card, count and price is the catalogue's
at render time; nothing is typed but set names and the Black Friday date. None is called a "card list": that query
belongs to `/sets/<slug>` (RiftCompare split it between two pages and lost position; see its "Split queries" entry).
When a new set releases, add one row to `SET_VALUE_SPECS`. JSX in these files lives inside functions, never in a
module-level constant: the tests import the blog index without React in scope.

## 2026-10-29: The OP18 green Luffy guide is the deck guide; the leader page is the card

Search Console showed `/guides/op18-green-luffy-leader-deck-guide` and `/leaders/monkey-d-luffy-op18-022` sharing
"op18 green luffy (deck)" queries, both near position 7. The guide's title no longer names the leader and its card
number ("OP18 Green Luffy Deck Guide: How to Play It"), its intro links the leader page for prices and printings,
and the leader page keeps the card's own query. The slug stays, so no redirect.

## L'Atelier TCG listed in Canada, sealed only, its second storefront left out (2026-10-29)

L'Atelier TCG (Laval, QC) asked by email to be listed on OP Compare. It runs its own platform but serves Shopify's
feed format for its whole catalogue at `/products.json` (1,716 products on 2026-10-29, every game, CAD; 104 One
Piece sealed products, of which 43 matched a product with the current sealed catalogue). The collection handle `"*"`
(`WHOLE_CATALOGUE`, `lib/store-import.ts`) now reads that one feed, keeps only titles that say "One Piece", discovers
no collections, and links the feed's own `url` when it is on the store's origin. The store is `sealedOnly`: it lists
no singles. Postage is unmeasured until the next CA shipping probe. It also asked for its second storefront, CCC
(ccctcg.ca, Dorval): every one of its 284 products is one of L'Atelier's, at the same price and availability, so it
stays out. One stock shown as two stores would mislead buyers and inflate the store count.

## One eBay campaign for every Compare site, hard-coded — 2026-10-30

**Decided (owner).** Every Compare site now sends eBay clicks to ONE EPN campaign, 5339155912 (RiftCompare's,
already set up), hard-coded in the code: no variable overrides it any more, so a forgotten secret or Vercel
value can't split the sites again. The sites are told apart by the `customid` prefix alone, which comes first
in every tag; this site's is `oc-<market>`. 
Replaced: 5339155911 (WargameCompare, FigureCompare, Compare Empire, K Young), 5339231473 (Lorcana),
5339231474 (Gundam), 5339234013 (YGO). Old secrets/variables (`EBAY_AFFILIATE_CAMPAIGN`,
`NEXT_PUBLIC_EBAY_CAMPAIGN_ID`, `EBAY_CAMPAIGN_ID`) are no longer read and can be deleted.

## Visitor messages email the OP Compare inbox — 2026-10-30

The owner: "make sure that contact information is really clear on all of our websites so that any feedback feeds
into the respective emails". The hourly inbox email (`notifyOwnerInbox`) went to the owner's personal address, and
the footer and `/contact` tell visitors to write to opcompareofficial@gmail.com. Now it goes to `inboxEmail()`:
`CONTACT_EMAIL` unless `INBOX_EMAIL` names one valid address, with Reply-To the visitor when the email is about one
person. Written feedback (10+ characters) is included; a bare star rating is not (the 2026-10-27 rule stands for
ratings). Watchdog alerts still go to `ownerEmail()`.

The email outbox (`email.yml`) still skips until the repository secrets `RESEND_API_KEY` and `EMAIL_FROM` exist, so
until then the inbox is read in `/admin/inbox`, and `/contact` leads with the address so visitors can email directly.

## 2026-10-31 — The quick views open as K Young's bottom sheet on phones

Owner, 2026-10-31: "I really like the K Young quick view … especially on mobile phone it's so smooth", for every site
but RiftCompare. OP Compare's card and sealed quick views were centred dialogs that a phone had to scroll as a whole.
Both now use `Dialog`'s `placement="sheet"` with `QUICK_VIEW_SHEET` (`src/components/ui/Dialog.tsx`): below `sm` the
panel rises from the bottom edge with a grab handle and scrolls inside itself, from `sm` up it is the same centred card
as before. The card art is capped at 120px on phones so the prices sit higher. Content, URLs (`/card/<slug>` pushed
while open) and the server-rendered pages are unchanged.

## 2026-10-31: wrong-price reports and store suggestions go to a private GitHub repo

**Owner:** "for all of these websites … we must have the ability to report any prices that are wrong, for users to
suggest a store … it's just stored within the GitHub … a daily job that checks for that."

* Every Compare Empire site now has the same two forms: **Report a wrong price** (a quiet link under the price table
  that opens in place, never a pop-up) and **Suggest a store**. Both POST to `/api/report`
  (`src/lib/reports-github.ts`, `src/components/ReportForms.tsx`: the same two files in every site repo).
* They are filed in ONE **private** repository, `Specifxx/compare-reports`: one new JSON file per report at
  `inbox/<site>/<day>/…json`, created through GitHub's contents API with `REPORTS_GITHUB_TOKEN` (a fine-grained token
  with Contents read/write on that repo only, Vercel only). Private because the site repos are public and a note is a
  stranger's free text; the K Young reviews branch is public because reviews are meant to be read.
* Nothing about the visitor is stored: no email field, no IP, no hash of one (the per-visitor limit, 6 an hour, lives
  in the function's memory), and email addresses, IP addresses and phone-like numbers in a note are blanked before
  the write. A honeypot field swallows bots.
* Each write creates a new file (no read, no sha), so reports never race, and the commit subject never carries
  `[deploy]`/`[preview]`. The route is POST only: no page view or crawler runs it, so it costs nothing at rest.
* A daily job in that repo (`triage.yml`) keeps one issue per site listing what is still open, flags repeat
  reports of the same product and store, and warns before the token expires. A handled report is moved to
  `done/<site>/`. Until the token is set the route answers 503 and the form says to email the site's address.
* OP Compare keeps its own forms (`ReportPriceButton`, `/stores/suggest`), its Neon inbox rows and the hourly
  outbox email; `lib/inbox.ts` also files each price report and new store suggestion in the reports repo, without
  the user id. The shared `ReportForms.tsx` is not used here.

## Visitor reports live on each site's own `reports` branch, not a private repo — 2026-10-31

**Owner:** "we don't need a private repo for this … just build it into each site … inside the public GitHub, it's
fine. As long as it's not reflected on the front end." This replaces the private `Specifxx/compare-reports` repo
of the entry before it; everything else in that entry (the forms, no email/IP, redaction, new file per report,
POST only, 503 until the token is set) still holds.

* Each site writes its reports to **its own repo**, on an orphan branch named `reports` (`SITE_REPOS` in
  `src/lib/reports-github.ts`): `inbox/<site>/<day>/…json`, moved to `done/<site>/…` once handled. The branch is
  never merged into `main` and never deploys: `git.deploymentEnabled.reports = false` in `main`'s `vercel.json`
  (pinned by `tests/reports-github.test.ts`) and the branch's own `vercel.json` turns deploys off as well.
* Nothing on any site reads the branch, so no report ever shows on a page. The branch is public with the source,
  which is why nothing about the visitor is stored and notes are redacted before the write.
* One token, `REPORTS_GITHUB_TOKEN` (fine-grained, Contents read/write on the twelve site repos only), set in each
  Vercel project for Production.
* The daily triage moved to RiftCompare (`Specifxx/TCGEmpire`): `.github/workflows/reports-triage.yml` reads all
  twelve `reports` branches through the API and keeps one issue per site there, plus a once-a-day "Reports digest"
  comment. Those issues are public, so they link to each report's file and never quote a note. It fails (and
  GitHub emails the owner) when a site has no `reports` branch, or the token stops working or expires within 14
  days (checked only when the token is also a TCGEmpire Actions secret). The ops monitor's job list watches it.

## 2026-10-31 — Every card and sealed link opens the quick view

Owner, 2026-10-31: "Whenever I click on any item … I want a quick view open like K Young." Only `CardQuickLink` and
`SealedQuickLink` opened the quick views; about 60 other links to `/card/<slug>` and `/sealed/<slug>` (home lists,
movers, set tables, blog posts, search) went straight to the page. `useLinkQuickView` (one capture-phase listener per
provider) now opens the card or sealed quick view for any plain click on such a link, with the link's own picture and
name as the loading hint, and warms it on hover. Links inside an open dialog and to the page already shown, and
modified, middle and new-tab clicks, navigate as before.

## eBay: local sellers and stated postage only (2026-10-31)

A WargameCompare visitor's feedback (the owner passed it on for every sister site): eBay rows from overseas sellers
carried postage that made "a lot of wasted clicks". OP Compare already refused Asian seller locations and ranked
delivered; now the Browse search also asks for items located in the market's own country (`locationFilter`:
`itemLocationCountry`; eBay Spain, standing for the EU, keeps any EU seller and `screenItems` drops the rest,
`isLocalSeller`), sends the buyer's country and a central postcode as `contextualLocation` (`endUserContext`) so eBay
quotes real postage, and `screenItems` refuses a listing whose postage eBay does not state (`postage-unknown`), so
every new row is "delivered". Canada's singles rows stay the labelled cross-border feed ("eBay US + intl postage",
never compared), now drawn from US sellers only. Stored rows age out with the 72 h sweep.

## Christmas on the Grand Line: 1 November to Boxing Day (2026-11-01)

Owner, 2026-11-01: every Compare site gets a Christmas theme after the Halloween one, each its own take. Gentle snow over the hero, a light string, a tree, gifts and a candy cane in its corners, a Santa hat on the logo, a midnight-blue night palette, and a "Christmas on the Grand Line" pill to sealed gifts, cheapest first.

The season window is fixed in `src/lib/season.ts`: 1 November to 26 December, every year, by the visitor's own
date, stamped on `<html data-season>` by an inline boot script before first paint. `?season=christmas` previews it out
of season and `?season=off` hides it in season. Every decoration is CSS-gated on that attribute, `aria-hidden`,
`pointer-events: none`, painted under the content (never over a price or a button), animated with `transform`
only, and stopped under `prefers-reduced-motion`. The page's content and links stay in the server HTML; the season
adds no request, no script beyond the boot line and no database or data read. The shared rules sit between
`xmas-common:start` and `xmas-common:end` in `globals.css` (identical on every sister site); this site's colours sit in
the `xmas-site` block after it. Art is eight small SVGs in `public/xmas/`. To end it early, move the `to` date; after
Boxing Day it switches itself off.

## 2026-11-01: A beta community forum, no accounts, posts in this repo

The owner asked for "user forums ... you don't need to be able to sign in ...
put your name down ... it'll save your name ... all of this is public data ...
keep it within each website's repository", on every site, to give the sites a
reason to come back that search rankings alone don't. `/forum` (docs/forum.md):

- **Storage:** `forum.json` on this repo's public orphan branch `forum`
  (never deployed: its own vercel.json, plus `deploymentEnabled.forum: false`
  here). Written only by `POST /api/forum` with the visitor-reports token;
  a write reads the file's sha and retries when two posts race.
- **Cost:** pages read the file from raw.githubusercontent.com inside their
  normal cache life, never per visit; the browser fetches the newest copy from
  GitHub directly, so a new post shows in minutes with no deploy, no function
  and no database. Rebuilding pages for posts would have meant a build per post.
- **Spam:** honeypot, a 2.5 s minimum on the form, per-visitor limits (4 per
  10 min, 20 a day, 4 threads a day) and a per-instance cap, all in memory; no
  IP, email or hash is stored, and emails/IPs/phone numbers in posts are
  blanked. Links to other sites and slurs or strong profanity are HELD (filed
  under `held/` and flagged in the daily reports triage), never published.
- **Not dead when empty:** the site's topics with a line and a few prompts;
  never an invented post.
- **SEO:** threads are in the server HTML; a thread is noindex until it has a
  reply, the forum page until any thread has one; indexed threads carry
  DiscussionForumPosting JSON-LD.
- **Moderation:** the owner asks Claude; a post is removed by an edit to
  `forum.json` (`removeFromForum` in `src/lib/forum/core.ts`).

## 2026-11-01 — Trait hubs: one price list per crew and faction

Bill asked for more SEO-indexable hubs. `/cards/trait/[slug]` lists every card
number whose type line carries one trait (Straw Hat Crew, Navy, Whitebeard
Pirates…), base printing first, most valuable first, with `/cards/trait` as the
index. It reads only the cached `getCardText` index and `getCatalog`, like the
keyword pages. Traits on fewer than 12 card numbers get no page, and spellings
that differ only in case ("FILM"/"Film") share one hub. Card pages link a
type chip to its hub instead of a search. The guide
`one-piece-card-game-crews-most-valuable` compares the hubs and never lists
their cards, so the two don't compete in search. `getCardText` joins the
pages' post context only (`text`, optional): the share images keep the
day-old loaders.

## /contact is email-only; no Resend — 2026-11-01

The owner, asked to switch on Resend for the inbox emails: "I don't want to use like another service for this … They
can just email us directly". So the email outbox stays off, and `/contact` drops its form: it leads with
opcompareofficial@gmail.com and gives subject-filled mailto links for prices, stores, payments and feedback. The other
forms (price reports, store suggestions, support, feedback) still save to `/admin/inbox`; the 2026-10-30 routing to
`CONTACT_EMAIL` takes effect only if the outbox is ever switched on.

## 2026-11-01 — The US runs first in the eBay pass

Owner, 2026-11-01: "the eBay API for all websites should also prioritise the US." The US already had the largest share
(50%), but the execution order rotated every market by UTC day, so one day in five the US ran last and was the market a
429 or a short quota cut; and phase 2 handed unused allowance to all markets' due pairs merged by price. Now
`executionOrder` runs the US first every day and rotates only the others (each of them still takes the last slot in
turn), and phase 2 and the overflow list the US's remaining due pairs before any other market's (`usFirst`). Shares,
floors, tiers and intervals are unchanged (`tests/ebay-plan.test.ts`).

## 2026-11-01: eBay and Amazon rows look like the other price rows

The owner: "the ebay and amazon links should blend in and look exactly the same as the other price rows … reflect that
change on the other sites that require it." Paid marketplace rows (eBay, Amazon, and TCGplayer where it is pinned) keep
their place and their "Ad"/paid-link label, but lose their brand tints and brand-coloured buttons: they use the same row
and the same button as a store. They are still never counted as a store and never re-ranked by commission. This
reverses the 2026-10-30 "bright, catchy colour" pinned rows; eBay ad strips and panels outside the price rows keep
their own look.

## 2026-11-02 — Black Friday page

`/black-friday` lists sealed products whose cheapest US listing is 5–60% under TCGplayer's market price (US dollars on
both sides, $10+, no pre-orders; `underMarket` in `src/lib/black-friday.ts`), and the five cheapest in-stock booster
boxes at a store in each market, in that market's own currency. It reads only `getSealedCatalog` and nothing about the
visitor, so it is one cached page (`revalidate = 21600`). One URL kept every year so links and rankings carry over; it
must be indexed weeks before 27 November 2026, so it ships now. Never a "was" price, a countdown or an invented sale.
Part of the passive-growth plan (owner, 2026-11-02); RiftCompare and every sister site have the same page.

## 2026-11-02 — Free price widgets

`/embed/card/<slug>` is a live card price badge any blog, deck guide or store can put in an `<iframe>`: the cheapest
listing we track in `?market=` (US by default) with its store count, else TCGplayer's market price (≈ in the market's
currency, labelled). It reads only the cached `getCatalog`, is noindex, and caches through its CDN header (six hours,
a day stale). Only `/embed/:path+` may be framed (`frame-ancestors *`); the rest of the site keeps `SAMEORIGIN`
(`tests/embed.test.ts`). `/embed` shows the snippet (iframe plus one plain text link, the part search engines credit)
and a plain-HTML store badge. The daily outreach offers the widget instead of asking for a link (owner, 2026-11-02:
growth must be passive). RiftCompare has had the same widgets since 2026-09.

## 2026-11-02 — The watchdog reports to Empire HQ; only red mails

The owner asked for one Monday email instead of a mail per site (the control tower, approved 2026-11-02). The
watchdog now mails only failures (new, reminded daily, recovered); a warning is recorded and shown on `/admin/health`,
Empire HQ (riftcompare.com/admin/hq) and in RiftCompare's one Monday report, which replaces this watchdog's own Monday
summary (`planAlerts`, `tests/health.test.ts`). Each run writes `ops-status.json`; a second job, the only one with
write access (the job holding the database URL stays read-only), force-pushes it as `status.json`, one orphan commit,
to the public `ops-status` branch (never deployed, `vercel.json`). Status and our own sentences only, never a
visitor's text. RiftCompare mails the owner if the file goes quiet for a day.
## 2026-11-02 — Pre-order pages build themselves for every upcoming set

Pre-order landings were the family's most visited pages in October, but OP Compare had one only where a session had
hand-made a route (`/eb05-preorders`, `/op18-preorders`), and the nav link had to be swapped by hand on each release.
Now every unreleased set of kind `booster`, `extra` or `premium` (`AUTO_PREORDER_KINDS`, `src/lib/preorders.ts`) gets
`/preorders/<code>` (`src/app/preorders/[code]`) with no edit: the TCGplayer group the import already reads brings the
code, name and date, and `autoPreorderConfig` builds the same `PreorderPage` config from that row alone (nothing
invented). Its share image (`autoPreorderOg`) draws the code, name, date and the set's own product shots from the
day-old image catalogue, and falls back when the set has no date.

- A dedicated route still wins: `PREORDER_PAGES` stays for sets with hand-written copy, and `/preorders/<its code>`
  308s there. Starter decks, event promos and collections get no page.
- Everything links through `preorderRouteOf` / `preorderPageFor` (set page, `/sealed`, `/release-dates`, the
  homepage line, "Also coming soon", the set-reveal posts), so a new set shows up everywhere at once.
- `/preorders` lists every open page and is what the nav links ("Pre-orders"), so nothing needs swapping on a
  release day. The sitemap lists the hub and every automatic page while its set is unreleased.
- An automatic page says "now out" after release and 308s to the set page 45 days later (`preorderPageRetired`).

## 2026-11-02 — Seasonal sale pages

`/boxing-day`, `/january-sales` and `/lunar-new-year` (owner-approved growth plan, 2026-11-02): one URL each,
kept every year like `/black-friday`, built weeks ahead so they are indexed before the day. They list the same
real rows as `/black-friday` (sealed under TCGplayer's market price in the US, the cheapest booster boxes in
every market in its own currency), with the market where the day is a sale day first. The opening sentence
names every market, never one country. Dates, the year a page is about (it rolls over a week after the event)
and the intro are pure in `src/lib/sale-seasons.ts` (`tests/sale-seasons.test.ts`); Lunar New Year is a
published-date table to 2040 (6 February 2027). Not in the nav (the minimal-nav rule): the sitemap and
`/black-friday` link them. Never a "was" price, a countdown or an invented sale.


## 2026-11-02 — Share buttons and shared lists

The owner wants word of mouth to be a big growth driver on every site (RiftCompare's DECISIONS has the twelve-site
entry). Here: the Share button on card and sealed pages, and now in the quick view, opens the phone's share sheet
(`navigator.share`), else copies the link with the message. No pop-up, no reward. The message names the real gap in
the visitor's market (`lib/share-link.ts` `priceGap`: cheapest and dearest open row from two sellers, never
converted); the card page computes one message per market on the server and the island picks, so the page stays one
CDN copy with nothing read from the request. The deck builder's share link (`/deck?list=`, already noindex) uses the
share sheet too. Every shared link carries `utm_source=share&utm_medium=<card|sealed|deck>`: the button sends a
Vercel `share` event, `ShareArrival` one `share_visit` per tab, and RiftCompare's weekly growth report counts both.
robots.txt allows `/*utm_source=share` because X's and Reddit's preview fetchers obey it.

## Sites that grow each other: the family feed, cluster blocks and short footers (2026-11-02)

Owner, 2026-11-02: "We need each site to help each other grow as a team effort", and the
footer family lists were "a bit convoluted … I'm wondering if it actually helps". Plan:
"Sites that grow each other" in the consolidation doc (https://claude.ai/artifact/QjrWGrfBqH4sKctwdjwptK).

- **Three clusters** (`src/lib/family-network.ts`, the same file in every repo): card games
  (Rift, OP, Dex, MTG, Gundam, Lorcana, YGO, Cyberpunk), hobby (Wargame, Figure, Gunpla on
  Gundam Compare) and tech (Compare Empire, CamCompare). KaeYoung stays out.
- **The family feed.** Each site's own daily data job writes `family-feed.json` (its best real
  deals and pre-orders today, per region) beside the data it already commits, and copies its
  cluster sisters' feeds from raw.githubusercontent.com into `family-cluster.json`. Pages read
  the committed file: no database of another site, no request-time fetch, no new function. A
  feed older than four days, from the wrong site, with a link off its own host or a saving that
  isn't the arithmetic of its two prices is dropped (`validFeed`), so a block shows less, never a guess.
- **One block per page**, on the deals, Black Friday and pre-order pages: one tile per sister with
  its best item in the visitor's region, else the US price in its own currency. Labels never name
  a country. Plain followed links inside a cluster.
- **Footers: one short line.** The sites of our own cluster by name, then one "A Compare Empire
  site" link to https://compareempire.com/network, which lists every site. Why: nothing counts
  footer clicks, footer links get few, and Google gives little weight to sitewide links between
  one owner's look-alike sites (12 sites all cross-linked in every footer is the pattern it can
  read as a link scheme). Cross-traffic should come from the price blocks, which people have a
  reason to click.
- Here: `src/lib/family.ts` builds OP Compare's feed from the snapshot a job just built (US sealed 10–50% under TCGplayer market at an independent store, and every pre-order's cheapest store); `scripts/family-sync.ts` writes it and the sisters' feeds INTO the snapshot in both the import and the eBay job (between build and publish; it always exits 0), so the registry reads `snapshot/family-feed.json`. Pages read the cluster through `getFamilyFeeds` in `data.ts` (six hours, throws when unreadable, the block catches it): `/black-friday`, `/preorders` and the shared pre-order page. The watchdog's `family-feed` check warns after 50 hours, never fails. The footer's family sentence became one "Other card games" line; `SISTER_SITES` stays for /about, /authors and the search hand-off.

## 2026-11-02 — Amazon Associates: following the Operating Agreement's Dos and Don'ts

The owner sent Amazon's own "Operating Agreement: Top Dos and Don'ts" page (2026-11-02: "make sure you
are following these instructions for all amazon affiliates"), and every site was audited against it.
The rules we keep, on every Compare Empire site:

- **Disclosure beside every Amazon link** ("Ad" / "Paid link"), and Amazon's statement "As an Amazon
  Associate I (we) earn from qualifying purchases." in the footer of every page.
- **Amazon's trademark notice** in the footer of every page: "Amazon and the Amazon logo are trademarks
  of Amazon.com, Inc. or its affiliates." No Amazon logo, screenshot, review or Amazon's own colours
  (its orange): the page "Don't use style or color of Amazon site which may cause confusion".
- **Links lead to a specific product** (an ASIN, or a search for that exact product's name), never a
  category or generic search: "All the links or buttons on your site should take customers to specific
  products on Amazon."
- **No Amazon link in a pop-up or layer**: the quick views show none; product pages carry the row.
- **Never Amazon prices in price tracking or alerts** ("Don't track prices or set price alerts"), and no
  Amazon link or trademark in any email, SMS or printed material.
- Every link tagged, rel="sponsored nofollow"; no incentive (cashback, discount) for buying through it.
- Here: the sealed page's Amazon row lost Amazon's orange (site surface and ghost button); the footer and
  the Amazon row carry the trademark line; the /sealed marketplace block is no longer headed "deals".

## 2026-11-02 — The hero's region chooser is prominent, with drawn flags

Owner: "the region switcher must be more prevalent on all sites, on the main home page hero etc … and have
the flags as well". This reverses the hero toggle's "deliberately quiet" styling (9px label, slate-500 chips,
no flags, placed last in the hero).

- `CountryHeroToggle` now sits straight under the hero search (under the intro on phones), with an 11px
  "Shopping from" label, white flag + code chips and a brand outline on the active one; three by two on
  phones, one row from sm. The header's `CountrySwitcher` stays, so both can be above the fold at once.
- **Flags are inline SVG (`src/components/Flag.tsx`), not the country list's emoji and not image files.**
  The emoji render as the letters "AU"/"US" on Windows; image files would be new requests and hosting. No
  ids or clip paths, so a flag works inside a closed menu and many times on a page. The header switcher,
  its menu and `RegionToggle` use it too; the emoji stay only in text-only places. The same file is in
  every Compare Empire repo that has a region switcher; keep the copies identical.

## 2026-11-02 — Thin card printings are noindex and out of the sitemap

Search Console (31 Oct): 2,510 pages indexed, 5,901 "Discovered – currently not indexed", plus 130 robots-blocked,
49 404s, 23 noindex and 13 soft 404s. Google found all ~7,350 printings through the sitemap and chose not to crawl
most of them: thousands of near-identical card pages tell it the site is templated.

- **`src/lib/card-index.ts` decides.** A printing is thin when it has no price and no stock anywhere (the soft 404s),
  or when it is a non-standard printing (promo, reprint, foil…) of a number that has another printing and is worth
  under US$1 at TCGplayer. Leaders, standard printings, any printing worth US$1+ and any only printing stay
  indexable. About 1,440 of 7,350 are thin today; they are `noindex, follow` and left out of the sitemap, still
  linked from their set and their siblings. Never index by `lastKnown`.
- **Set galleries canonicalise to their set page and leave the sitemap** (RiftCompare #186: the two split "<set>
  card list").
- **A moved card URL redirects (308) only to a sure printing** (`movedCardSlug`): the old slug's number with one
  printing left, or one standard printing whose name matches. Anything less stays a 404.
- The robots-blocked URLs are the `/*?` query variants, blocked on purpose (robots.ts); the noindex ones are the
  member pages and empty libraries. Neither needs a fix.

## 2026-11-02 — An unreleased set's page is its spoiler tracker

RiftCompare's best non-brand searches are spoiler searches ("riftbound legacy spoilers"). Until release day, a set page with
revealed cards is titled "<code> <name> Spoilers: N Cards Revealed" with an h1 and intro to match; release day turns it back
into "Card List & Prices" at the same URL, so the page keeps what it earned (one URL per set, RiftCompare #186). Every card of
an unreleased set is indexable even without a price (`upcomingSetIds` in lib/card-index.ts): revealed cards are what people
search during spoiler season.

## 2026-11-02 — At most one production build every 12 hours, and no branch but production deploys

**Why.** The owner capped Vercel spend at $5–6 a day across every site. 1 November cost $11.82 (normally
$2–4), and Build CPU was the largest line ($4.26), followed by CDN requests and ISR writes, which every
build multiplies (a deploy empties the page cache, so the next crawl re-renders and re-writes every page).
The `[deploy]` gate itself held; its premise did not: sessions landed 7–14 `[deploy]` commits a day per site
(manual "release now" runs and `[deploy]` in merge subjects), RiftCompare, OP, MTG and DexCompare alike.
Compare Empire's site built on every push to its production branch (84 commits that day) and CamCompare on
every three-hourly price commit, because neither had the gate.

**What.**
- `scripts/vercel-ignore-build.sh` skips a production `[deploy]` commit when the last production
  deployment (`VERCEL_GIT_PREVIOUS_SHA`, set by Vercel in that step) is under 12 hours old; the commit
  rides the next release. `[urgent]` in the SUBJECT overrides it, and only when the owner says a release
  cannot wait. An unset or unreadable last deployment builds (fail open). `tests/deploy-gap.test.ts` pins it,
  and the file is the same in every Compare Empire repo.
- `vercel.json` `git.deploymentEnabled` starts with `"**": false` and enables only the production branch
  (Vercel: when a branch matches several rules, any `true` wins). No preview is built for any branch or pull
  request, `[preview]` included; the older per-branch `false` entries stay for orphan commits' own copies.
- So "push to prod" means land on the production branch; the release reaches visitors within a day.

## 2026-11-03 — Footers link only card sites to card sites; every other site lists no sisters

The owner asked whether linking every Compare Empire site together helps or is a risk for search and for how the
sites look. Verdict: a sitewide footer link between sites one person owns carries little ranking value (Google
discounts it), and a mesh of unrelated sites (camera, appliance and figure sites in a card site's footer) can read
as a link network and looks odd to a reader. The owner said do it.

- `footerSisters()` in `lib/family-network.ts` (same file in every repo) now returns the other card sites for a card
  site and nothing for any other site. Gundam's Gunpla side no longer pulls WargameCompare and FigureCompare into its
  footer; the engine footer's heading is "Other card games".
- WargameCompare, FigureCompare, CamCompare and Compare Empire show no sister list in their footers, only one
  "A Compare Empire site" link to compareempire.com/network (Compare Empire: its own /network), the one page that
  lists every site. KaeYoung still links none.
- Anchors stay the brand name only, and links stay plain followed links: they are honest links between sites with
  one owner, not paid, so no `sponsored`/`nofollow`.
- Kept: the "Other card games" / hobby / tech price blocks on deals, Black Friday and pre-order pages
  (`clusterSisters`). They sit on a few pages, show real prices a reader of that page may want, and are not sitewide.

## 2026-11-03 — The daily Price Duel: a sharing loop, not another push

**Why.** Every growth lever so far (outreach, posts, hubs, widgets, Bluesky) adds a fixed number of
visitors, so traffic grows in a straight line. The share buttons shipped on 2026-11-02 were tapped 14 times
in their first week across all sites and brought 0 visits: nobody shares a price comparison. People share a
score. A daily puzzle that is the same for everyone (the Wordle loop) gives players something to paste into
Discord, group chats and Reddit every day, and each paste is the invitation for the next player.

**What.**
- `/daily`: ten pairs of cards, tap the one worth more at TCGplayer's US market price (`refCents`, never
  converted, never a store price). Puzzle #1 is 2026-11-03 (`DAILY_EPOCH`, never changed: shared results
  carry the number); a new one at midnight UTC.
- No function, no database, no extra build: the page is ISR (a day, like every tool page) and carries the
  next seven days' puzzles; the client picks today's by UTC date. Cards are chosen by a hash of (day, id), so
  a build that adds or drops a card leaves a day's pairs almost unchanged, and a pair's prices are 1.25 to 8
  times apart, so a day's price moves don't flip an answer. Cards under US$1 or over US$2,000 and token sets
  are left out (`src/lib/daily.ts`, `tests/daily.test.ts`).
- The share text is the number, the score, the emoji grid, the streak and the link with
  `utm_source=share&utm_medium=daily`; it names no price, so it spoils nothing. Progress and the streak live
  in localStorage only. Events: `daily_done { score }` and `share { medium: daily }`, read by RiftCompare's
  growth report like every other share.
- OP Compare: the same `src/lib/daily.ts` as the engine sites, read through `getCatalog()` (so the page
  lives six hours, the loader's TTL, never less), DON!! and token cards left out; linked from the menu's
  tools and the /tools hub.
- Measure: share taps and share visits with medium `daily` in the weekly growth report. Drop it if it brings
  nothing in four weeks.

## 2026-11-03 — The Price Duel as a widget

**Why.** The growth plan's fourth loop: a widget on a creator's or club's page shows our name to their audience,
so it grows with their traffic. Creators want something that changes daily more than a static price badge.

**What.** `/embed/daily` is a script-free HTML widget: today's puzzle number and first pair (art and names,
prices hidden) and one link to `/daily?utm_source=embed&utm_medium=daily`. A route handler reading the date, so
its only cache is the CDN header, held until midnight UTC (`secondsToUtcMidnight`). It reads the same pool as
`/daily` (`src/lib/daily-data.ts`). The snippet is on `/embed` with the iframe and one plain text link.

## 2026-11-03 — The quick view shows the product's own link

**Why.** Owner: "quickview popup should have a link change as well for all sites, instead of using the same link". The
pop-up kept the list page's URL, so a copied or bookmarked link lost the product, and Back left the page instead of
closing the pop-up.

**What.** Opening a quick view pushes the product page's own existing URL (/sealed/<slug>, for the sealed quick view; the card quick view has done the same with /card/<slug> since it was ported) with `history.pushState`
(`src/lib/quick-view-url.ts`, the same file on every site). Back closes it and restores the list's URL, Forward reopens it,
closing it (×, Escape, the backdrop) steps back, so the history never fills with pop-ups. "See price history and details"
only hides the pop-up and navigates to the URL already shown, which Next turns into a replace: Back from the product page
goes to the list. The entry copies Next's own history state (`__NA` and the router tree), so the app router passes the
push through and the page under the pop-up never re-renders.

**SEO.** No new URL exists: the link is the canonical product page, which a reload, a share or a crawler gets in full
server HTML. Never a `?view=` or `#` variant (duplicate URLs, extra CDN copies). Pinned by `tests/quick-view-url.test.ts`.

## 2026-11-03 SEO audit: alt text on every thumbnail

Bill's network SEO audit read 9 of 83 homepage images without alt text and named OP Compare's structured data the best
of the network (nothing to add: Product/AggregateOffer on card and sealed pages, BreadcrumbList via `<Breadcrumbs>` on
every deep page, ItemList, FAQPage, hreflang, llms.txt). Every card, sealed, eBay, deck, search and list thumbnail now
carries the card or product name (signed-in avatars "Your profile photo"); the old "empty alt + aria-hidden, the name is
beside it" rule is dropped because Google Images reads alt, not the neighbouring text. `tests/seo-audit.test.ts`.

## Ratings and reviews move to RiftCompare's shared queue (2026-11-03)

The owner wanted RiftCompare's rating pop-up on every site, each site's reviews public, and every written review approved in
RiftCompare's admin (riftcompare.com/admin/reviews); star ratings count at once. So the Feedback pill now opens the shared
rate-us card (`components/site-reviews/RateCard.tsx`, also asking on its own after 4 pages and 3 minutes or on return from a
store tab, at most three times 14 days apart, always closable), `/feedback` renders the same shared form, and both send to
`https://riftcompare.com/api/site-reviews`: nothing new is written to the `Feedback` table, and no email is asked for (a message
that wants a reply goes to /contact). "What people say" keeps the reviews approved here before then (server-rendered from
`getApprovedReviews`) and adds, in the browser, the shared score and reviews from `/api/site-reviews/op` (CDN six hours). The
score counts ratings from 2026-11-03 on; older stars stay in /admin/inbox. While no ad script is on the page the card says "We
don't run banner ads, so if this helped, please leave us a review." Never review markup.

## Amazon is the third pinned row of the sealed board (2026-11-03)

The owner wants Amazon on every site "up there with eBay and TCGplayer", as "the third row out of the three". Since
2026-10-30 the sealed page drew Amazon as a row-shaped block ABOVE the board, so it came first, before eBay and TCGplayer.
It is now a row of the board: `PriceBoard` / `PriceBoardView` take a generic `thirdRow` slot (the board itself still names
no marketplace it does not price, `tests/amazon.test.ts`), drawn right after the pinned eBay and TCGplayer rows, first when
neither is pinned (after the eBay search and TCGplayer reference rows), and at the foot of those search rows when no store
has stock. Still sealed pages only, still a tagged search with no Amazon price, never ranked or the cheapest, still never in
the quick view, still labelled "Ad" with the Associates statement beside it.

## No Premium sliders (2026-11-03)

The owner, on RiftCompare the same day: "get rid of all the sliders regarding the premium and the signups. People can
do it if they want to." OP Compare ran straight ports of the same two components, so they go here too: `PremiumSlideIn`
(the signed-in corner Premium card) and `AnnualSwitchNudge` (the monthly→annual corner card) are deleted with their
mounts. The annual switch stays on `/premium`. The launch-offer popup (`LaunchPromoPopup`, the first 50 accounts) and the
rating card are untouched: the owner's word was about RiftCompare's Pro sliders, and the launch offer is his own
2026-10 decision; it ends itself when the 50 are claimed. Rides the weekly release.
## 2026-11-03: A Creators page and a homepage bubble, like RiftCompare's

Owner: "having the creators page for all of these sites as well is really, really good. Like just a bubble and then a
really nice formatted creators page, just like how RiftCompare does it." Word of mouth from creators and visitors is the
sites' main growth channel, so every site gets one, branded or not.

`/creators` is RiftCompare's page brought over (hero, featured cards, "Buy them a pack", perks, "How to work with us",
FAQ) with the parts that need a database left out: the list is the static array in `src/lib/content/creators.ts` (empty
until the first creator agrees; the grid shows "Your channel here" spots, never an invented creator), applying is a
pre-filled email to `CONTACT_EMAIL`, and there are no creator codes. The "Buy them a pack" button is the creator's own
Ko-fi, Patreon or tip page: the site never handles the money. `CreatorsCornerBadge` is the bubble in the homepage hero
(top-right from sm, a centred pill above the headline on a phone); the footer row and the sitemap link the page. Static,
`revalidate = 86400`, no loader read. Not called "partners" anywhere: that word means the affiliate links.

## 2026-11-04 — Big-store gap: 5 stores, and the first WooCommerce stores

The owner asked for every big store captured with no gaps, on every site. Research per region named 21 One Piece
candidates not in `src/lib/stores.ts`; `scripts/probe-stores.ts` on a runner read each against the public snapshot.
Added (matched / in stock on the probe day): **Eclipse Games** (AU, 40 / 3; English collections only), **Mind Games**
(AU, the national chain, 18 / 14), **Eclipse TCG** (Belgium, 39 / 0; the English collection only, its French and Japanese
collections are left out), **Magic Traders** (Netherlands, 47 / 15) and **Team Board Game** (Singapore, 32 / 2). Mind
Games and Team Board Game are the registry's first `platform: "woocommerce"` stores: the reader in `lib/woocommerce.ts`
has been in place since the third pass, and finds their One Piece categories by name (`collections: []`). Read but not
added: Madatsu TCG (EU, 4 matched), OBO Collectibles (SG, 1), Hobbyco (AU: figures and kits, no cards), Gaming Otaku (SG:
Japanese singles only), Capybara Cards (SG: no One Piece), Card Giants, Leisure Games, Card Chasers, Cura, Gumnut, Jenes,
Games Paradise, Card Arena, Games Haven, Jeux Kingdom (no One Piece collection), ILAN TCG (categories unreadable).
Not addable, and why (the same list every card site hit): the biggest US and UK names run platforms with no public feed or a robots.txt that forbids reading — BigCommerce (Star City Games, Game Nerdz, Game Goblins, ToyWiz, Magic Madhouse), CrystalCommerce stores whose robots.txt disallows everything (Three Kings Loot, Carta Magica, Gamekeeper, The Connection, Card Titan, Collector's Cache, Nerd Rage, Pastimes), bot walls that answer 403 or a Cloudflare challenge (Chaos Cards, Big Orbit, Wayland, Firestorm, Mighty Ape AU and NZ, Gamesmen, EB Games, MTG Mate, Imaginaire, Le Valet, Bazaar of Magic, FantasyWelt, Keepseven, Nedgame, Poromagia, Dave & Adam's, Pro-Play, Pokémon Center, Red Hobby) and custom storefronts (Card Kingdom, CoolStuffInc, ABUGames, CoreTCG, Ideal808, Noble Knight, Miniature Market, Play-in, Parkage, Agora Hobby, Hobby Master NZ). A bot wall is never worked around. A BigCommerce reader would unlock the most (Star City Games, Miniature Market, Game Nerdz, Magic Madhouse, Game Goblins) and is the next adapter worth writing.

## 2026-11-04 — HBT Collectables is removed and banned: they asked not to be linked

HBT Collectables (hbtcollectables.com, AU) answered the store outreach email by sending it to their lawyers as
"unauthorised linking" under their site's terms. The owner's call: take them off every site, apologise, send them
no more visitors. Here the store leaves `STORES` and the shipping table; the next import deletes its snapshot
offers (`importStores` already drops any `store:` source not in the registry), and the release goes out at once
rather than waiting for Monday, because a link to a store that has asked us not to link is a legal matter. Both
hosts are on RiftCompare's `data/store-vetting/banned.json`, so the weekly vetting goes red if any site lists
them again. Not a judgement on the store: it does not want the traffic, so we don't send it.

## 2026-11-04 — List your store: stores come to us

The owner stopped cold email outreach ("not really doing anything") and set the aim: be popular enough that stores
ask us, and encourage the ones that do. Every Compare Empire site now has `/list-your-store` (shared
`ListYourStore.tsx` + the `ListStore` form in `ReportForms.tsx`), linked from the footer, `/contact` and the stores
page: what a store gets (free, no contract, never pays to rank), what we need (a readable shop, own currency,
established), and what happens next (checked within a few days, reply through the store's own contact details).
The request is filed as a `suggest-store` report with `issue: "owner"`; RiftCompare's daily reports triage puts
those first and asks for a reply within two days. No email is asked for (the reports branch is public); no pop-up,
no cold email. RiftCompare and OP Compare keep their `/stores/suggest` page (now the owner pitch) and redirect
`/list-your-store` to it.

## 2026-11-05 — The quick-view APIs are cached six hours, not ten minutes

The owner asked for Vercel's function spend to come down with longer CDN caches on API and data routes. A live
check of `x-vercel-cache` found the pages that can be one copy for everyone already at the CDN (`/card/[slug]`,
the home and the ISR hubs), and two routes still on a ten-minute cache from before the snapshot: `/api/card/[slug]`
and `/api/sealed/[slug]`, the quick views, which every tile click fetches. Their data changes once a day with the
snapshot, so they now carry `s-maxage=21600, stale-while-revalidate=86400`, the per-card floor; the release
calendar (`/release-dates/calendar`) goes from an hour to the same. `/api/promo` keeps its 30 seconds: it is a
live counter.

What stays uncached, and why: `/sets`, `/sealed`, `/price-guide`, `/browse` and `/sets/[slug]` read the market
cookie (`getCountry()`), so one CDN copy would serve one visitor's market to everyone; their loaders are
cached, the render is not. Moving them to the card page's shape (every market computed server-side, the client
picking one) is the next lever, page by page.


## 2026-11-05 — Amazon's own price on the sealed page's Amazon row, fetched at request time

The owner (2026-11-05): "We need all the sites especially compare empire showing the API prices as price rows." The
owner's Associates accounts (AU approved 2026-11-03, US 2026-11-05) give ONE Creators API credential that serves every
Amazon store, but each store opens only once its own account has qualifying sales, so the site switches on by itself per
store and keeps working without it.

The sister sites fetch Amazon's prices at build and show them for 24 hours. OP Compare builds once a week, so that would
show a price one day in seven. Instead the sealed page's Amazon row asks `/api/amazon/sealed/<slug>?c=<market>` from the
browser (`AmazonLiveSlot`): the route makes one Creators API search for the product's name on the market's Amazon, keeps
the first result whose title `matchSealedTitle` reads as THIS product (a case, a pack or another set is passed over) and
whose new, in-stock price in the market's currency sits within 60–160% of the market's in-stock store median, and
answers the price, the time and a `/dp/<ASIN>` link with the tag and sub id. The CDN keeps the answer six hours (a day
stale), so a product costs at most four API calls a day per market and the function runs that often at most; nothing is
written anywhere (Amazon's licence lets a price be shown 24 hours with its time, never kept), and the browser shows it
only while under 24 hours old, with the required "accurate as of" disclaimer. Without credentials, with a store Amazon
refuses (401/403/429: no access yet, or the limit), with no match or on an error, the route answers a status and the row
keeps its tagged search and "See price"; an error is cached ten minutes, everything else six hours.

The price is Amazon's row's alone: never a board row, the cheapest, a deal, an alert, a basket, history, metadata or the
quick view. The credentials (`AMAZON_CREATORS_AU_CLIENT_ID` / `_CLIENT_SECRET` / `_VERSION`, a market's own
`AMAZON_CREATORS_<MARKET>_*` overriding) are Vercel Production variables, never in the repo. The watchdog asks the route
for the most-stocked US product (`amazon-prices`: unknown without credentials, warn when refused, ok otherwise, never a
fail). `tests/amazon-api.test.ts` keeps the client behind the route alone.


## 2026-11-06 — Black Friday and Cyber Monday price watch pages

The owner's October numbers (2026-11-06): the US made 73% of affiliate earnings at a US$108 average order; one
US$6.4k order earned as much as about twelve ordinary days; eBay credits only a purchase made within 24 hours of the
click. His asks: build the Black Friday pages for US buyers, publish them this week so Google has indexed them by
27 November, make them "price watch" pages (sealed boxes, big price drops, graded cards, each linking to live eBay
listings), and give the high end its own prominent sections.

- **`/cyber-monday` is a page of its own** (`src/app/cyber-monday/page.tsx`): the Black Friday page under Cyber
  Monday's URL, title and description, so the Monday query has a page to rank. Both routes render one component,
  `src/components/HolidaySalePage.tsx` (the old `/black-friday` body, unchanged in URL, h1 and title). In the
  sitemap; no nav entry (the minimal-nav rule), linked from each other and the seasonal pages.
- **The price watch** (`src/components/SalePriceWatch.tsx`, rules in `src/lib/price-watch.ts`, loader
  `getPriceWatch` in `data.ts`, `tests/price-watch.test.ts`) sits under the deals on both pages, three sections each
  ending in a live eBay listing through the EPN campaign: in-stock booster boxes and cases with the cheapest store
  beside the cheapest eBay row the daily pass captured, dearest first (the high-end shelf, not a deals list); the
  steepest seven-day falls in TCGplayer's market price (`change7d`, US$5 and up) with the card's headline eBay
  listing; and the dearest live slab per card from the same rows the Graded tab and `/graded` read (asking prices
  over US$5,000 left out). One loader reads the snapshot once and keeps a few dozen rows six hours; the pages still
  read nothing about the visitor.
- **US only, on purpose.** The page is cached for every visitor, so the watch is drawn for `DEFAULT_COUNTRY`, the
  market that earns, and says so in its heading. The deals and cheapest-boxes sections above it still show every
  market.
- The rules hold: an eBay row is never a store, a deal or "the cheapest"; no "was" price or countdown; asking
  prices, not sales. One Piece has no vintage, so the high end is graded, sealed and the chase strip.

## 2026-11-06 — Awin: a store that accepts the family pays from the next build, with no step by hand

**Decision (owner: "check if we are making the most of Awin, and if it's not there, just do it"):** the family's Awin
account (Compare Empire, publisher 3144410) is read each morning by Compare Empire's `scripts/awin-sync.ts`, which
publishes the programmes that accepted us, with their tracked domains, in its public `data/awin/programmes.json`. This
site copies it in its build (`scripts/fetch-awin.ts` → `src/lib/awin-programmes.json`; the committed copy is an empty
list). `affiliateUrl` turns a link to a joined advertiser's own domain into its Awin deep link (`clickref=op-<page>`)
after the eBay, TCGplayer and partner-code branches, and `isPaidLink` marks it "Paid link". Never in an email (`loc`
under `/email…`): most Awin advertisers allow email promotion only by separate approval. Order and prices never change.
OP builds once a week, so a new approval earns from the next Monday release.

## 2026-11-06 — Store thumbs up and down, one tally shared by every site

**Decision (owner: "a little mini area where you can rate a shop … thumbs up a store or thumbs down a store … across all
the sites you can now see that these stores are trusted"):** every store row carries two tiny thumbs beside the store's
name (`src/components/StoreVote.tsx`, the same file on every Compare Empire site), with counts once a store has votes and
a green "Trusted" mark from 3 thumbs up and 80% of the votes. RiftCompare keeps the votes and serves one public tally
(`riftcompare.com/api/store-votes`, CDN six hours), keyed by the store's host without "www.", so a shop listed on several
sites shares its thumbs; this site stores nothing and fetches the tally in the browser only (no function, no build
step). One vote per browser per store, a few per network, marketplaces (eBay, Amazon, TCGplayer…) get none. Votes never
order prices, hide a store or decide the cheapest. RiftCompare's DECISIONS.md, 2026-11-06, has the rules; change the
component there first and copy it.

## 2026-11-06 — Side rails: eBay left, TCGplayer right, a thinner column from 1280px

**Decision (owner: DexCompare's and MTG Compare's layout, "the actual site is a little thinner and then you have the two ad
banners, one for eBay, one for TCGplayer, on the sides … on the home page … and when you go to other pages"):** from
1280px `container-app` (main, the ad zone, the footer) narrows to `min(1400px, 100% - 320px)`, and
`components/SideRails.tsx` fixes a 136px rail 12px outside each side of it on every page: MiniChaseAds' chase cards
(`/api/chase`, the same CDN-held answer), the eBay rail beside the navigation rail (the live listing in the visitor's
market first, an eBay search for the card for the rest of the ten), TCGplayer's market price on the right.

- Browser only, from 1280px and a window tall enough for one tile: nothing in the server HTML, no SEO change, CLS 0.
- Ad-free for Plus and Premium (`data-ad-placement`, and no rails while `data-adfree` is set), and members keep the
  full-width column (`:root:not([data-adfree])`).
- Labelled "Ad", affiliate links, `data-surface="side_rails"`, retailers `ebay_side`, `ebay_side_search`, `tcgplayer_side`.

## 2026-11-06 — Buy links open the store's checkout

**Decision (owner: "every time you click a link it goes straight to checkout … live on OP Compare right now"):** a
Shopify store row that is in stock opens that store's checkout with the priced copy in the cart, through Shopify's own
cart permalink (`/cart/<variant id>:1`), as RiftCompare has since the same morning (TCGEmpire #340). The import
(`lib/import.ts`) records the variant `bestVariant` priced as `?variant=<id>` on the offer URL, in-stock Shopify rows
only, so the stored URL is still the product page (with that variant picked) for the snapshot, emails and everything
else that reads it; `affiliateUrl` turns it into the cart link at render time, keeping `utm_source=opcompare` and
adding `utm_content=checkout`. `lib/checkout-link.ts` holds the rules (`tests/checkout-link.test.ts`).

**Never where tracking or freshness would be lost:** a store with a partner code or on Awin keeps its product page
(their tracking runs on the store's own pages, which checkout skips; both return before the rewrite); emails keep it;
a sold-out row, another platform's listing or a row from before this import keeps it. eBay, TCGplayer and Amazon keep
their pages. `buy_click` carries `link_type` (checkout / product) in Vercel Analytics. If checkout loses clicks or a
store complains, revert by removing the `shopifyCartUrl` block in `affiliateUrl`.
## 2026-11-06 — Email sign-in links, mailed by RiftCompare

**Decision (owner, carrying RiftCompare's "code red" fix to every site with accounts; RiftCompare DECISIONS.md "OP
Compare signs in by email link, mailed from here"):** a buyer on RiftCompare paid with Apple Pay on an iCloud address
and could not sign in, because Google and Discord were the only ways in. OP Compare makes you sign in before paying, so
it cannot lock a payer out, but anyone whose address is on neither provider still could not make an account. Now
`/login` also offers "Email me a sign-in link" (passwordless: nothing to store, leak or forget).

- **No mail key here, still.** OP Compare has no mail service, and the owner chose not to add one for this: the form
  posts to `https://riftcompare.com/api/sister-sign-in`, which mails the link under OP Compare's name from its verified
  domain. RiftCompare signs an EdDSA JWT (address, audience `https://opcompare.app`, one-time `jti`, 30 minutes); we
  verify it with RiftCompare's public key (`/api/sister-sign-in/jwks`, cached a day) and record each `jti` in `Meta`
  (`signin-jti:<id>`) so a link works once. This is the one request-time email, and it is RiftCompare's send, not ours:
  nothing under `src/app` imports `lib/email.ts` (`tests/no-email-api.test.ts` unchanged).
- The link opens `/login/email`, whose button POSTs to `/api/auth/email-link`: a mail scanner fetching the link cannot
  use it up. An optional name replaces only the address-derived placeholder. No new account for an admin address. A new
  account's `signupSource` is `email_link`; it does not take the launch promotion (that stays OAuth sign-up only).
- Privacy and terms say a link may be emailed by RiftCompare. `src/lib/email-sign-in.ts`, `tests/email-sign-in.test.ts`.

## 2026-11-06 — The phone dock: the side rails' ads on screens too narrow for them

Owner: "how can we have those [eBay and TCGplayer side rail ads] on mobile phone … like I have a Z Fold 7 … but also iPhones.
How do we get those ads to show on phones in the best way that doesn't interrupt user experience, but will also potentially
get a couple of clicks."

**Pattern:** below the rails' width, one bar along the foot of the screen (`AdDock.tsx`, fed by the rails' own tiles in
`SideAds.tsx`), the phone buy bar's size and rules: 64px plus the safe area, slides on transform only (CLS 0), never on the
first screen (only after 60% of a screen is scrolled), hidden while any other ad unit, the footer, a dialog, the menu or the
keyboard is in view, never on a page with the buy bar (product pages keep their own units), ✕ for the visit. On a phone it
shows one tile at a time with a View button, eBay and TCGplayer taking turns: the next tile peeks at the edge and swipes, and
each time the dock comes back it shows the next one (nothing animates on its own). From 640px (tablets) both sides at once.
Nothing is in the server HTML and nothing is requested until the visitor scrolls a third of a screen: no SEO change.
Placements `listings-dock` / `tcgplayer-strip-dock` (or the site's equivalents) so its clicks can be read on their own.

**Why this pattern (viewport simulation, Playwright, a local build):** Galaxy Z Fold cover screen (411×960, ~21:9), iPhone SE,
iPhone 16 (393×852), iPhone 16 Pro Max (440×956), iPad (820×1180); home, browse, a guide and a product page, stopping every
half screen. Without the dock an ad unit was in view at 8–20% of stops; with it 75–90% on the home page and guides, ~70% on
browse, 0% on product pages (by design). Never two units in a phone screen because of the dock, layout shift unchanged, the
bar is 7% of the Fold cover screen and 10% of an iPhone SE (Better Ads' "large sticky ad" line is 30%). Rejected: an extra
in-flow strip (the pages already have one unit per screen at most and in-flow ads are what the visitor already scrolls past),
a corner chip that opens a sheet (an overlay, and a tap before any product shows), a ticker under the header (covers the top
of the page, where searchers land). Split halves (eBay | TCGplayer) were tried on phones first: at 375px each title was cut to
a word, so phones show one at a time.

**Measure:** the dock's placements against the strips' in the ~11-10 / ~11-17 checks. If pages per visit drop on phones,
raise DOCK_ARM or drop the dock from that site first.
## 2026-11-06 — A cart list on every site

**Decision (owner: "I really like the cart feature … all of our websites"; built on RiftCompare first, TCGEmpire
#346):** every store row on the card and sealed boards gets an "Add to cart" button, and the header a cart with its
count on every width. `/cart` (static, noindexed) groups the lines by store with ONE "Check out at <store>" button per
store: Shopify's cart permalink `/cart/<variant>:<qty>,…`, which fills that store's cart and opens its checkout. The list
lives in the visitor's browser only (`localStorage` `ce_cart_v1`): no account, no database, no function. The page
re-checks each line's price and stock from the store's own `/products/<handle>.js` in the browser and leaves a sold-out
line out. A line is cartable only when the row's own buy link already is a cart permalink ("Buy links open the store's
checkout"), so Awin and partner stores stay manual lines on their tracked links; eBay, TCGplayer and Amazon are never
lines. `BoardRow.productUrl` carries the store's product URL for the live check. Shared files (port fixes by hand):
`src/lib/cart-list.ts`, `src/components/cart/*` (`cart-config.ts` is per site), `tests/cart-list.test.ts`.

## 2026-11-06 — eBay and Amazon rows are full price rows, on top, outlined

**Decision (owner: "eBay prices and Amazon prices should function exactly like a normal store price row. So you can also
add to cart … if it's in stock … it just sits on the very top. And it has a different colored outline"):** the eBay row
is always the first row, with a green outline, and Amazon the second, with an amber one. Both carry everything a store
row has: the stock line, the store thumbs (one tally per eBay / Amazon domain, `ebay.com.au`, `amazon.com`…) and the
cart button. They are "manual" cart lines on their own tagged links (`src/lib/cart-list.ts`), never a Shopify checkout;
an Amazon line's price is dropped from the visitor's list after 24 hours (Amazon's licence), and the cart then says to
see today's price on Amazon. With no Amazon price the row reads "Also check on Amazon", a tagged link. Unchanged: neither
is counted as a store, "Best price", a deal, an alert price or the reference price; TCGplayer and Cardmarket stay
references (no thumbs, no cart line); no Amazon link in a pop-up.
OP Compare: `pinnedOrder` puts eBay first always (TCGplayer, when pinned, follows; until now the cheaper of the two led);
board-model gives eBay rows their host, so they get thumbs and the cart; the sealed page's Amazon row (`AmazonCheck`,
`AmazonLiveSlot`) moved from after the pinned pair to right under eBay.

## 2026-11-06: The quick view carries the tagged Amazon link (owner)

Since 2026-11-02 the quick view showed no Amazon link (or, on KaeYoung and ScentCompare, an "Amazon" row that opened our
own product page), read as Amazon's ban on links in pop-ups. The owner noticed the quick view sends nobody to Amazon and
chose (2026-11-06) to put the product page's own tagged Amazon link there. Amazon's Participation Requirements, item
(o): "You will not post or serve any Special Links … within any pop-up or pop-under windows, transitional page ads, or
layer ads, except for pop-up windows in conjunction with your Site promoting Products closely associated with the
materials on your Site." A quick view the visitor opens for one product, showing that same product, fits the exception;
the owner accepted the remaining risk. The quick view shows the link only (the item's own page where the ASIN is known,
else the tagged search), never Amazon's price: that stays on the product page under the 24-hour licence. Uninvited
overlays (a phone ad dock, a corner card, an exit pop-up) still never carry Amazon, and an Amazon page is never framed
(item (n)).

## 2026-11-07: The sitemap lists a lean core, not every card

The owner's Search Console and Bing audit (2026-11-07) found 5,901 OP Compare URLs "Discovered – currently not indexed"
against 2,510 indexed. Google knows the pages and will not spend crawl on them: on a young domain with few links, a
sitemap of ~7,000 templated card pages reads as a template, so it samples. The sitemap now lists a core
(`src/lib/sitemap-core.ts`): the hubs, sets, guides and tools pages as before, sealed products with two or more stores in
one market (or not yet released), and cards in three groups only: the 50 most searched and viewed in 30 days
(`getTopDemand`), up to 100 revealed cards of unreleased sets, and the 250 most valuable printings by TCGplayer market
price. Per-set pack-sim and pull-tracker pages left it too. Nothing was noindexed or removed: every other card stays
live, indexable and linked from its set, siblings and the lists, so URLs and pages are unchanged. Widen
`SITEMAP_TOP_CARDS` once Search Console shows the core mostly indexed (recheck ~25 Nov). `tests/sitemap-core.test.ts`.
## 2026-11-07 — Black Friday strip (owner: "capture all of the Black Friday SEO")

Black Friday is 27 November 2026, Cyber Monday 30 November; both pages exist (`/black-friday`, `/cyber-monday`). One line now
sits above every page's content (`HolidayStrip`, `lib/holiday-strip.ts`, tested): `/black-friday` from 1 November to the
Saturday after Black Friday, then `/cyber-monday` to the day after Cyber Monday, then nothing. Server-rendered, so every page
links the season's page for crawlers as well as visitors; outside `<main>` so the homepage hero's negative margin never covers
it. Not dismissible and not a pop-up (pop-up policy: nothing uninvited on a visit's first page), never a countdown or "ends
soon". A cached page can show the day-old link for up to its revalidate window, which is why the switch falls on the Sunday.

## 2026-11-07: A Booster Box Case listing of another quantity is not the case

An eBay seller wrote to MTG Compare that a 120-pack sleeved case was a six-box case's "best price, 26% below the median"
(mtgcompare #94). OP Compare's 99 Booster Box Case eBay rows on 2026-11-07 all say twelve boxes or say nothing, so nothing is
wrong here today; `identityReject` now also returns `case-quantity` for a Booster Box Case title that states box counts
none of which is twelve ("Half Case (6 boxes)", "x2"), or is a box with an acrylic case, a half/open case or sleeved packs
(`wrongCaseQuantity`, `src/lib/ebay-match.ts`, real titles in `tests/ebay-match.test.ts`). `pruneCheapOutliers` already
holds back a gross low outlier, and eBay is never counted as a store or a deal here.

## Black Friday pages and the gift guide link each other (2026-11-07)

Owner: get the Black Friday pages indexed and ranking. /black-friday and /cyber-monday were already in the sitemap and the
daily IndexNow run (every sitemap URL). The gift guide already answers the Black Friday question, so no second post was
written to compete with the hub: its Black Friday tip now links both sale pages, and the sale pages link the guide.

## 2026-11-08 — One Our sites page instead of footer cross-links

From the owner's Search Console audit of DexCompare: its only links from other sites were ~9,000 site-wide footer
links from our own sites, all to its home page, with the brand or a keyword as the anchor. They pass no authority,
and a network of same-owner sites linking each other from every page is the pattern Google's link-spam policy warns
about. CamCompare indexes well with more of them, so they are not what holds a site back, but they buy nothing.
DexCompare's footer went first (CompareEmpire #153); every other site now does the same: the footer links one
internal page, `/our-sites`, and that page links each other family site once, by its plain name, from
`FAMILY_SITES` (`lib/family-network.ts`, unchanged; `footerSisters` stays for the shared test). Every other footer
link, page URL and title is unchanged. Cross-traffic still comes from the price blocks on the deals and pre-order pages.

## 2026-11-08 — Christmas is one quiet line, not a costume

Owner: "some of the christmas themes on our websites are a bit too much - the theme must match the domain". The
2026-11-01 Christmas look (falling snow, a strand of lights, trees, presents, candy canes, stockings, a Santa hat on the
logo, candy-cane stripes and seasonal palette swaps) is gone, with its art in `public/xmas/`. The season keeps at most ONE
touch, drawn in the site's own colours: the gifts line in the hero (`ChristmasGifts`, `.xmas-pill`), a plain pill that inherits the hero's text colour, with no gift icon or red glow. It still starts and ends by itself (`lib/season.ts`, 1 November to
Boxing Day), and the tests pin that nothing else comes back. Black Friday and Cyber Monday (strip, pages, nav) are
unchanged. The same rule went to every sister site: the site's own identity first.

## 2026-11-08 — Store badges, free price data and My collection (competitor scan)

The owner approved the competitor scan's ideas (Collectr and PriceCharting keep people coming back with "what is my
collection worth"; Scryfall grew on free data credited with a link; price sites earn links from the stores they list).
- **Per-store badge.** A store's own page ends with "Add this badge to <store>'s site" (`components/StoreBadgeBox.tsx`): the
  same badge, pointing at that store's page here (`storeBadge(…, path)`), so a store that adds it links to its own listing.
- **Free price data.** `/prices.json` (`lib/price-api.ts`): every product's cheapest in-stock price per market, in that
  market's currency, with an absolute link to its comparison; never eBay, never converted. Free for any use with a visible
  link back (the licence and an attribution snippet are in the file and on the widgets page). Built from the pages' own catalogue loaders (`low` only, never the display-only last known price), regenerated at most every six hours and held by the CDN. Open CORS.

## 2026-11-08 — "Is this a good price?": one snapshot file per store host

The competitor scan's gap #7, the same checker every Compare Empire site got that day. `/tools/is-this-a-good-price`
(`components/LinkChecker.tsx`) takes a pasted store product link and asks `/api/check/<host>` for that store's listings.

- **Written by the import, not at request.** The offers are 700k rows in a hundred range files, too many to group in a
  function. So the snapshot builder writes `check/<host>.json.gz` per store host (`lib/link-check-build.ts`, pure, tested)
  and lists the hosts in `meta.json` `checkHosts`, so a missing file is an answer and an unreadable listed one throws
  (snapshot rule 1). The route reads that one file through `getStoreCheck` in `lib/data.ts`: never Neon, never the pasted
  page, and no `unstable_cache` (a big store's file must not become a Data Cache entry near 2 MB); the snapshot memo and
  the route's day-long CDN header hold it. Until the first import after this lands, every host is a 404 and the checker
  falls back to a search.
- **What compares.** Fresh store rows only (72 hours), singles at Near Mint only, one key per product and market; eBay and
  TCGplayer are never a store here. Cheapest and median are in-stock store prices in that market's own currency.

## Navigation audit: the rail reaches leader and colour — 2026-11-09

**Owner (Bill):** navigation is very important; a collector deep in a space must reach their dimension fast.

- A One Piece player looks cards up by set, leader and colour. The rail had only "Sets & card lists"; Leaders and Colours were
  in `NAV_GROUPS` (⌘K, footer) but two clicks away. `RAIL_GROUPS` (and so the phone menu) now lists "Prices by set", "Prices by
  leader" and "Prices by colour" in Compare prices, 16 links, the cap `tests/sidenav.test.ts` already set. All three are price
  browses, so the 2026-10-28 minimal, price-only rule holds; guides and blog stay last, no rails or pop-ups added.
- Not done: a header mega menu (the header row is width-pinned on tablets and the owner kept it to a short list).

## Header dropdown menus: Singles, Sealed, Market — 2026-11-09

- **Owner.** Bill, 2026-11-09: he prefers drop-down menus for navigation and wants state-of-the-art, neat navigation; this
  supersedes the "not done: a header mega menu" line in the entry above.
- **Change.** `HeaderMegaMenu.tsx` draws Singles (sets, leaders, colours, type and rarity; database, price guide, graded), Sealed
  (sealed products, pre-orders, release dates) and Market (index, price records, movers, Deal Finder, stores) from `HEADER_MENUS`
  (`nav-groups.ts`), each link picked by href from `NAV_GROUPS` so header, rail, phone menu and launcher agree
  (`tests/header-menus.test.ts`). Price browses only; no deck, game or account links. Top level is 7: Database, Singles, Sealed,
  Market, Blog, Tools, Pricing.
- **Behaviour.** Links are plain `<a href>` in the server HTML (closed panels use `hidden`, never unmounted); hover intent,
  click, Enter/Space/ArrowDown, Left/Right between triggers, Escape closes and refocuses, outside click or focus-out closes;
  `aria-expanded`/`aria-controls`. No pop-up, no overlay.
- **Width.** From 1440px; below it the plain Sealed link stays (the row is width-pinned). Rail, phone menu, URLs, titles,
  canonicals, headings and JSON-LD unchanged; no query, cache or revalidate.

## 2026-11-10: The quick views pin eBay and TCGplayer like the card page (site review OP-2)

**Why OP visitors did not buy.** 839 visitors earned A$0.57 in the week to 8 November; Lorcana's 318 earned A$16.07, most
of it from its quick view's pinned TCGplayer row (`quickview_pinned`) and the card page's top buy block. OP's card page
board, top buy block and sticky bar already match Lorcana's (eBay then TCGplayer pinned above the stores, a paid
alternative under the cheapest store, every link tagged `oc-`: TCGplayer `sharedid=oc-tcgplayer-<page>`, eBay
`customid=oc-<market>-…`). The difference was the quick view, where most card clicks on lists happen: it sent the five
cheapest rows, so TCGplayer and eBay were missing whenever five stores were cheaper, and the sealed quick view sorted
them in among the stores.

**What.** `quickRows` (`lib/quick-view.ts`) sends the board's order: the cheapest eBay row, then the cheapest TCGplayer
row, then the cheapest others, five in all; `pinned` says how many lead. The popup marks "Cheapest" on the lowest price
wherever it sits and tags the pinned links `data-surface="quickview_pinned"`. `SealedQuickView` pins its open eBay and
TCGplayer rows the same way. Item price order of the store rows and the "Best price" row are unchanged.
`tests/quick-view.test.ts`. Buy clicks per visitor per week are now in the Monday report (TCGEmpire, same day), which
is how the change is judged.

## 2026-11-10: Five guides for released Leaders people search (site review OP-1)

**Why.** The two OP18 leader guides brought 48 of the site's 244 Google clicks in 56 days (about 7% of their impressions);
card pages brought 11 clicks from 2,211. The `demand` branch's `gsc-pages.json` ranks the Leader pages without a guide:
Sanji OP12-041, Donquixote Rosinante OP12-061, Monkey.D.Luffy ST29-001, Luffy OP17-079, Yamato OP16-079, then Gecko
Moria OP06-080 and others.

**What.** `src/lib/blog/posts/leader-guides.tsx` builds one guide per Leader from one spec, at `/guides/<slug>`, each
linked from its Leader page (`LEADER_GUIDES`): Sanji, Rosinante, Egghead Luffy (ST29), Yamato (OP16) and Gecko Moria
(OP06). OP17-079 Luffy was skipped: its effect names Characters of cost 12 or more, and no printed card has that cost, so
a guide would have nothing true to list. Each guide quotes the Leader's effect as TCGplayer's text in the catalogue on
10 November (labelled with the date), explains only what that text says, lists every card the effect names (the
catalogue's type and name data, filtered exactly by the effect: one printing per card number, live cheapest price per
market), and gives "what the core costs": one copy and four copies of each priced card, labelled as the cards the effect
names, never as a decklist. ST29's Leader also shows its starter deck's live price. No decklist, strategy claim or price
is typed. `tests/leader-guides.test.ts`.

## 2026-11-10: Store pages out of the sitemap (SEO indexing plan, SEO-4)

- 400 of the sitemap's 1,350 URLs were `/stores/<store>` pages. Nobody searches a shop's page on a comparison site (DexCompare
  took its own out on 2026-11-07, MTG Compare on 2026-11-10). `SITEMAP_STORE_PAGES = false` (`lib/sitemap-core.ts`) drops them;
  the sitemap is about 950 URLs.
- The pages stay live and indexable, linked from `/stores`, which stays listed, as do `/stores/suggest` and
  `/stores/partners`. This repo holds no Search Console demand file, so no store page is kept on a click: if one earns a
  click it comes back by flipping the switch for that store. Pinned in `tests/sitemap-core.test.ts`.

## 2026-11-10: eBay shares follow visitors and sales: US 55, AU 25, UK 8, CA 7, EU 5

**Why.** The owner approved the site-by-region eBay review (`strategy/ebay-site-region-split-2026-11-10.html` in the
project files). Over 11 October to 10 November the UK took 382 of OP Compare's ~2,170 daily searches and Europe 278 (30%
between them) for 97 and 201 visitors and no eBay sale. Australia had 914 visitors and A$9.13 on 371 searches, the only
eBay money outside the US (A$66.67 on 1,076). Canada had 488 visitors on 66 searches, sealed only.

**What.** `MARKET_SHARES` (`src/lib/ebay-plan.ts`) goes from US 50 / UK 18 / AU 17 / EU 11 / CA 4 to US 55 / AU 25 /
UK 8 / CA 7 / EU 5; SG stays 0. The daily cap (2,500), floors, tiers, intervals and US-first order are unchanged; a
market short of due pairs still spills to the US first. Canada's share is still spent on sealed only: its singles stay
derived from the US search. Recheck about 24 November against eBay's earnings by tag (oc-au, oc-us).


## 2026-11-11: Fetch TCG's price on Australian card pages (partner feed, never published)

**Why.** Fetch TCG (fetchtcg.com, an Australia and New Zealand card marketplace) agreed to be listed on every site and sent
a partner feed on 2026-11-11 (`https://api.fetchtcg.com/partner-feed/au.json`, `Authorization: Bearer <key>`, once a day).
Its terms: show Fetch's prices with a link back; no reselling or passing the feed on; no building a marketplace or
pricing model from it. Built first on RiftCompare (TCGEmpire #412, DECISIONS 2026-11-11), then here.

**What.**
- `scripts/fetch-fetchtcg.ts` runs in every build (after `fetch-awin`, never fatal) and keeps only One Piece (English,
  `gameId: "ope"`) in `data/fetch-live/au.json`, **git-ignored** (the feed is 95 MB and publishing it is passing it on),
  bundled into `/card/[slug]` only. `FETCH_TCG_API_KEY` is a Vercel Production variable and a GitHub secret.
- `src/lib/fetchtcg.ts`: a card gets a row only for its BASE printing: the card number in the set the number belongs to
  (OP01-035 in [OP01], not a later reprint or promo), the same name (Fetch writes a base as "Roronoa Zoro (001)"; any
  other bracket, "(Parallel)", "(SP)", "(Alternate Art)", is a printing and gets no row yet) and the finish TCGplayer
  lists it in. Two Fetch listings of one card is no row.
- `BoardModel.fetch` (Australia only) is drawn by `PriceBoardView` right after eBay's row and the sealed page's third row:
  "Fetch TCG · Marketplace", Near Mint else the best raw condition, in stock, "price on <date>", a paid-link tag and
  Fetch's own URL as sent. Never ranked, never "Cheapest", never in a deal, alert, basket, history or JSON-LD.
- A file older than three days is ignored. Watchdog check `fetchtcg-row` (warn, never fail).
- Recheck about 18 November with the first Fetch clicks and Fetch's commission rate.

## 2026-11-12: The front page features the dearer items

Owner: "promote the more expensive items … the cheap ones we shouldn't advertise on the front page", because a click on a
high-ticket card or box earns far more commission than one on a common. Card quick view is where OP's money comes from, so
cards stay featured; the floor only drops the cheap ones.

- `lib/featured-floor.ts`: US$5 for a card (TCGplayer market; a deal's buy price is cut at the same number in the visitor's
  currency, a featuring cut and not a price claim) and US$50 for sealed. The movers' own floor was US$1.
- Selection only: the home "Most popular" row (the most-searched cards at US$5+, original order), the biggest-movers and
  recently-updated rows, Today's Top Deals (savings, drops, climbs) and the sealed shelf, which is now dearest first over
  boxes, cases, displays and the premium kinds (newest-boxes-then-fill when fewer than four products clear US$50).
  Each list falls back to its old contents when too few clear the floor, so no row goes empty.
- Unchanged: URLs, titles, meta, JSON-LD, sitemaps; cheap cards and sealed stay searchable and on their pages; store rows
  inside a product in price order; reference price TCGplayer market; eBay never a deal; no commission ranking.
- Not checked against the live snapshot (it lives on the `snapshot` branch, not in the checkout): confirm US$5/US$50
  against the first release's home page.

## 2026-11-12: Christmas, a few tasteful accents back (festive layer)

Owner, 2026-11-12: make the Christmas theme "more festive again". On 2026-11-08 he had asked for the first theme (snow,
lights, trees, Santa hats, candy-cane stripes, palette swaps) to be stripped as "a bit too much: the theme must match the
domain". So this is accents only, the same on every Compare site, in OP Compare's own colours and layout.

- A gift-guide banner replaces the small gifts pill on the home page (`ChristmasGifts`): one line card, server HTML, a
  small inline `currentColor` gift icon, "Christmas gift guide", a short subline from `sm` up, linking the EXISTING
  `/blog/one-piece-card-game-gift-guide` (no new page, no URL, title, meta, h1 or h2 change; the text is not a heading). A 3px cranberry left border.
- A 3px two-tone hairline (cranberry then pine, a hard 50% stop: no stripes, no diagonals) across the top of the page, drawn
  by `html::before` from `data-season="christmas"` and `data-xmas-layer`; `position: fixed`, so no layout shift. A darker
  pair in the light theme keeps it contrast-safe. The same two colours, as tokens (`--xmas-red`, `--xmas-pine`), tint the
  gifts pill and the Black Friday strip's edge, via `box-shadow`/border colour only: no new elements.
- ONE off switch: `CHRISTMAS_FESTIVE_LAYER` in `lib/season.ts`. False (after New Year) stops the banner, which falls back
  to the 2026-11-08 pill, and removes `data-xmas-layer` from `<html>`, so the hairline and accents go. The window
  (1 November to 26 December, the visitor's date) is unchanged and ends the layer on its own.
- Still out, pinned by the season tests: snow, flakes, lights, hats, candy stripes, palette swaps, sparkles, canvas, images,
  keyframes, JS animation, pop-ups, floating rails and any extra request. The layer is about 90 lines of CSS and one
  server component; no client JS, no revalidate changed.


## 2026-11-12: the festive layer is released urgently (owner)

The owner said to deploy the festive layer urgently once every site had it, so this merge carries `[deploy] [urgent]` in its subject: one production build now, instead of waiting for the next release. No other change.

## 2026-11-12 — Amazon only where Amazon carries the product (owner)

The owner: no Amazon links where Amazon doesn't sell the item (RiftCompare first). `amazonCarriesSealed` (lib/amazon.ts) gates the sealed page's Amazon row and the
quick view's link to boosters, starter decks, collections and tins; cases, event and promo kits and displays get none. /sealed's category-search rows lose
their Amazon button (not a product, Associates rule 4).


## 2026-11-12 — a calmer price table (owner)

The owner opened DexCompare and its quick view and said there was too much going on: too many colours, a colour per row. DexCompare's
rule now applies here too: the accent is for the one thing to press, green is for money (the best price), everything else is neutral.
This replaces the coloured outlines of 2026-11-06 and 2026-11-07.

`PIN_OUTLINE` (`lib/pinned-order.ts`): the pinned eBay, Fetch and Amazon rows lose their green, violet and amber outlines, on the price board, the Amazon row and the sealed quick view; the cheapest row trades its sky-blue outline for a green edge.

Order, labels, links, tags, URLs, titles, metadata and headings are unchanged; what we earn still never decides order. Measure outbound
clicks per placement on 19 November against the week before: if the pinned eBay row's clicks fall, strengthen its button before
bringing any outline back.

## 2026-11-12: Only eBay and TCGplayer are paid rows

Owner: "we just want eBay and TCGplayer as the paid links at the top. That is why our revenue is declining." Fetch TCG (AU) is an
ordinary store row ranked by price (no pin, no Marketplace or Paid link tag); the sealed page's Amazon row draws only once the
Creators API has returned a price (the unpriced "Also check on Amazon" row and the quick view's Amazon link are gone); the
pinned eBay and TCGplayer buttons stay filled while store rows are outlined, so the two marketplaces stand out.
`tests/paid-rows.test.ts` pins it.

## 2026-11-12: TCGplayer's row is a plain price with a blue button

Owner: "reference", "approximate" and "Check on TCGplayer" cost clicks. The TCGplayer row and block now read "TCGplayer", show the market price as a normal price (no "≈", no caveat) and carry "Buy on TCGplayer →" in a blue `.btn-tcg`. Where TCGplayer has a real listing (US) that listing row is shown as before.

## 2026-11-13: urgent release

Owner asked for every site to be released now: the unpriced-Amazon fix, Fetch as an ordinary store row and the blue TCGplayer button had been merged without a deploy marker. One build, via this commit's subject.

## 2026-11-13: the side rails are off; the ads are the strips inside the page

Owner: visitors looked down, the side banners "don't look as good" and spoil the site's look, so the eBay and TCGplayer (or Amazon) rails come off every site and the page column gets the side space back. The ads that stay are the horizontal strips inside the page and, on small screens, the phone dock (after a scroll, never on a product page). The rail code stays behind one constant (`SIDE_RAILS = false` in the rail component, or `SITE.sideRails` on MotorCompare): nothing is rendered or fetched while it is false, and the CSS that narrowed the column for them is gone. Measured before the change (Vercel Web Analytics, unique visitors, Oct 30 to Nov 5 against Nov 6 to Nov 12, the rails having shipped Nov 6): DexCompare 4,200 to 4,972 with bounce 57% to 43%; RiftCompare 3,399 to 3,179 (its fall was Oct 29, a week before the rails); OP Compare 1,123 to 1,016. The measure to watch next is clicks per placement for the strips, not visitors. Never re-add rails, a floating banner or a gutter ad without the owner.

## 2026-11-13: one horizontal, native ad block inside the page replaces the side rails and the small strips

Owner (after the rails came off): ONE bigger, subtler horizontal ad block in the page content, native to the site: the site's own card surface, a small muted "Ad" label, no pop-up, nothing floating, no side space. Shipped as `InlineAds` (`src/components/InlineAds.tsx`): a full-column-width card with a row of up to six 152px tiles (5:7 picture, the marketplace named in words, a two-line title, the price), three live eBay listings in the visitor's market first (an eBay search with no price is not a tile), then TCGplayer's market price; a side with fewer than two tiles is dropped and fewer than three tiles in all shows nothing. It scrolls sideways on a phone. It reuses the rails' data and code: `/api/chase`, `ChaseTile` and `railTiles` (now in `PhoneDockAds.tsx`), tagged `ebay_inline` and `tcgplayer_inline`, `data-surface="inline_ads"`.

Rules held: browser only (nothing in the server HTML, so no SEO change), height reserved from the first client paint (CLS 0), `data-ad-placement` so it is hidden for ad-free members and the phone dock yields to it, every link `rel="nofollow sponsored"`, eBay first, TCGplayer second, never Amazon, Fetch TCG stays an ordinary store, never a store row, best price, deal or alert. No new database read.

One per page: the home (after Top Deals, between sections, not in the hero), the card page (below every price, chart and related card), the sealed product page (below the price board, charts and eBay panel), `/sealed`, `/sets`, `/sets/[slug]`, `/browse`, `/price-guide`, `/movers`, `/market`; any other shopping page gets it from the footer zone (`footerMiniAllowed`). Never on `/blog` or `/guides` (the articles keep their own chase strips), never in a quick view. Removed: `SideRails.tsx` (the rails, `SIDE_RAILS`, their CSS), `MiniChaseAds.tsx`, the quick views' small pair and the `chase` field of the two quick-view payloads. Kept: the phone dock (`PhoneDockAds.tsx`, `AdDock.tsx`) and the footer's two text banners, which the owner did not name; say so if they should go too. Measure clicks per `inline_ads` placement against the strips it replaced. `tests/inline-ads.test.ts` pins it.

## 2026-11-13: the old footer leaderboards are removed; one block per page

Owner's aim: ONE subtle ad block per page. The footer zone still drew two full-width leaderboard boxes (an eBay search box and a TCGplayer box, with an affiliate line) above the footer, under or beside the new `InlineAds` block. They are gone: `FooterAds` (`src/components/AffiliateAds.tsx`, mounted in `layout.tsx`) now renders only `FooterMiniChase`, which places the one `InlineAds` block on shopping pages that do not mount it themselves, so that block renders exactly where it did. Kept: the policy and trust pages' exclusion (`BANNER_FREE`), the `data-ad-placement="footer"` hook that hides the zone for Plus and Premium members, `#op-ad-zone` and its rail reservation (the feedback launcher still yields to it), and `EbayWordmark`, which other components import. Paid links stay eBay and TCGplayer only, inside `InlineAds`.

Card page: `EbayCardBanner` and `TcgplayerBanner` (under the price tiles, `CardMarket.tsx`) are left alone. They are the card-contextual leaderboards, the owner named only the footer ones, and they sit in the buy flow beside the card's own prices, a different kind of unit from the page-bottom block; the card page therefore still carries those two plus the one `InlineAds` block. Say so if the owner wants them out too. `tests/inline-ads.test.ts` pins the footer zone; the `sidenav` and `FeedbackWidget` pins still hold.

## 2026-11-13: the card page's two ad banners are removed; one block per page, matching Rift

Owner: one subtle ad block per page, like RiftCompare. The card page still carried `EbayCardBanner` and `TcgplayerBanner` (under the price tiles, `MarketReference` in `CardMarket.tsx`) beside the `InlineAds` block; the previous entry left them and said to say if they should go. They go. Deleted with them: `EbayCardBanner.tsx`, `TcgplayerBanner.tsx`, their unused re-export/sibling `EbayAd.tsx` and `TcgplayerAd.tsx`, and the per-market `ebayBanner` hrefs the page computed only for them (`MarketReference` no longer takes `ebayBanner`, `tcgBanner`, `query` or `name`, so the ISR payload shrinks). Kept: the TCGplayer reference price (`TcgMarketPrice`, US), the board's pinned eBay and TCGplayer rows, the top buy buttons, the eBay panel and the card page's one `InlineAds` block. `tests/card-isr.test.ts` and `tests/quick-view.test.ts` now assert the banners stay gone and the buy-link tagging checks cover the remaining components.

## 2026-11-13: an OP18 booster box price page before release day

OP18 The Dominance of God is out on 20 November, and the week a set releases is when "<set> booster box price" is searched. The OP17 page for that query (`/guides/op17-booster-box-price`) was one hand-written post; it is now a small factory (`boxPost` in `src/lib/blog/posts/op17-booster-box.tsx`) and OP18 gets the same page at `/guides/op18-booster-box-price`, built from the snapshot like the first: a sentence prints only when its fact exists, and until release day it points to the OP18 pre-order board. It rides Monday's weekly release (16 Nov), four days before the set. The next main set is one more `boxPost` call.

## 2026-11-14: The price rows' cart button says "Add to cart"

The owner, opening the price rows: "there needs to be an add to cart button ... right now, it just sends it to the site". The
cart button was already on every store row, but as a bare grey cart icon on a computer (lost on the tinted best-price row) and
as small coloured text on a phone, so it read as decoration. `CartAddButton` now carries its words by default ("Add to cart",
"In cart" once added; "Add" beside the icon below 640px where a row has no room), with a firmer neutral border, and the phone's
text button (`inline`) is drawn as a bordered button (`cart.css`). Neutral, never a new colour: the buy button stays the one
filled action and the calm three-colour rule holds. Nothing else moved: which rows can be added (open store rows, eBay and
Amazon with a live price; never a marketplace or a search row), the line's buy link and its affiliate tag, the row order, the
buy button and every placement are unchanged. A caller can still ask for the bare icon (`label={false}`).

## 2026-11-14: The quick view gets "Add to cart" too

The owner, the same day: the quick view pop-ups need the add to cart button as well. The card quick view had no cart button at
all (only the card page did); its store and eBay rows now carry the same `CartAddButton` the card page uses, beside the buy
button, sharing its full-width line on a phone. TCGplayer rows never get one (a marketplace, as on the page). The row order,
links, tags and buy button are unchanged.
## 2026-11-14: every page in the home page's design language

Owner: "I like how all our compare websites are more aesthetic on the homepage now but can we make all the other pages more
aesthetic as well". The home page is the spec; the rest of the site now reads as the same site. Calm-palette rules held
(brand colour for the one action, green for money, the rest neutral); nothing added.

- **One heading voice.** Headings everywhere are Archivo, the heavy grotesque the home page already used, instead of the
  Fraunces serif on every other page (RiftCompare left Fraunces on 2026-10-16). The root layout loads Archivo in Fraunces'
  place, so the font count does not grow, and the home page no longer loads its own copy. `tests/design-system.test.ts`
  and `tests/home.test.ts` pin it.
- **Product pages (card and sealed).** On a phone a store row in the price comparison is a grid: the store name beside
  its price on the first line, the condition, stock, postage and "updated" details under the name, and the "Add" and buy
  buttons right under the price. Store names wrap instead of being cut ("Cash Cards ...", "Hobbiesv ille" once the cart
  button gained its words today). Same elements, same order, same words, same buttons, the buy button still beside the
  price. The card's set and number line is in the body face, not the mono price face. "Watch this price" and the
  sealed watch's Plus link are outlined, so Buy is the one filled button in the buy block. "Cheapest" is the darker green
  (4.4:1 in the light theme before).
- **List pages.** `/sealed` and `/sets` lose the red-bordered box around their header: breadcrumb, h1, intro, as on the
  card database. The two strips on `/sealed` (OP18 pre-orders, newest set) are neutral with outlined buttons. On a set page
  the long price narrative folds into a native "More about OPxx prices" `<details>` under the first two paragraphs, and
  `/browse` (search) puts its h1 and intro above the filters, its second paragraph folded the same way (`ReadMore`).
  `HubIntro` reads at 15px, slate-300, on a 65-character measure.
- **Guides and posts.** Article typography: 16-17px on a 1.7 line height, a 65-character measure, a two-step heading scale,
  quiet list markers, underlined links with an offset. The prose rules now skip `.not-prose` blocks, which fixes "Create a
  free account" inside posts drawing red words on its red button (1.5:1). The "short version", "In short" (`AnswerBox`,
  `InShort`) and `Callout` boxes are one neutral card instead of red or gold edges. The guides index's section headings
  lose their coloured dots.
- **Search with no results** says what to try and offers "See every card" and "Sealed products" (both already linked
  from the page). The 404's search placeholder fits a phone.
- **Home.** The creators pill's "Buy them a pack" read 1.3:1 in the light theme; it is slate now.

Unchanged, and checked on 13 URLs with scripts off against `main`: every title, meta description, canonical, robots, Open
Graph and JSON-LD; every h1 and h2; the set of internal links; the paid rows and ad blocks (same order, `data-retailer`,
`data-surface`, hrefs and words); no indexed text removed (folded text stays in the server HTML). No URL, placement name,
affiliate tag, revalidate or data read changed, so the 19 November clicks-per-placement recheck is unaffected. No horizontal
scroll at 390px and no new layout shift on any sampled page; no console or hydration errors.

## 2026-11-14: second look at the design pass (review)

An independent check of the day's design pass (#148) found no regression: base `29e45a8` against `main`, built from the
same snapshot, 16 URLs (home, card many and few stores, sealed product, sealed list, sets, a set, search with and without
results, guides index and a guide, blog index and a post, stores, about, 404) at 390x844 and 1440x900 in both themes. No
horizontal scroll, no new layout shift (highest 0.054 on a desktop sealed page, 0.053 before), no console or hydration
errors, no new contrast failure or invisible focus, reduced motion respected. With scripts off, 20 URLs kept every title,
meta, canonical, robots, Open Graph, JSON-LD, h1, h2 and internal link, the paid links in order with the same hrefs and
words, and every `data-surface` / `data-retailer` in order. 40 sampled sitemap URLs answer 200, indexable, self-canonical;
robots.txt blocks only `/api/`, `/admin`, `/login`, `/premium/welcome` and query strings; an unknown URL answers 404.

Two leftovers fixed:

- **Set page pre-order callout** (`PreorderCallout`, the OP18 set page until release day) still had the amber edge, the
  amber chip and a filled red button, and on a phone squeezed its words into a column beside the chip: the exact strip
  `/sealed` lost today. It now matches that strip (neutral card and chip, words full width on a phone, outlined button).
  Same words, same link.
- **Sealed tiles** broke "17 stores" over two lines beside a long price on a phone; the count no longer wraps.

No paid link, ad block, pinned row, affiliate tag, placement name, URL or metadata changed, so the 19 November
clicks-per-placement recheck is unaffected. The `[deploy] [urgent]` release commit after #148 (`2f3dbe9`) says the owner
asked for it; this change rides the next weekly release.

## 2026-11-16: Back to OP2 (op3 at its compute limit)

Neon's API (16 Nov, 09:42 UTC) read op3 at **94.4 of the free plan's 100 compute hours** for November, with 369 hours
awake out of 376: the compute almost never scales to zero (Free suspends after 5 idle minutes and that cannot be
changed). At ~6 hours a day it would be suspended within a day, and the site with it, until 1 Dec. Transfer was
only 0.06 GB. OP2, retired on 2026-10-19 for the same reason, had used nothing this month, so it is the target: no new
project, no secret to add, no spend.

`rotate-database.yml` (new) copies the whole database with pg_dump / pg_restore --clean and checks every table's row
count; it ran once before the flip and once after the flip commit was on the branch. The flip puts OP2 first in
`src/lib/db-url.ts` and in every workflow's expression; op3 is the fallback and rollback. Shipped with `[deploy]
[urgent]` because the workflows switch at merge and the site must follow before op3 is suspended.

The burn is not fixed by this: at the same rate OP2 reaches ~90 hours by 1 Dec. What keeps the compute awake is the
next thing to find (the scheduled jobs alone wake it ~15 times a day; pages and `/api/*` traffic do the rest).

## 2026-11-16: "Decks using this card" reads one cached deck list, not one query per card

op3 used 94 of Neon's 100 free compute hours by the 16th because the database was awake about 23 hours a day.
The card page's "Decks using this card" was cached per card id, so every crawled card page that missed the cache
(about 8,500 card renders a day) asked Neon, and the database never reached its five-minute sleep. It now reads one
cached list of every live deck's card ids (`live-deck-card-index-v1`, 12 hours, `DECKS_TAG`) and filters it in memory:
one query per refresh for the whole site. Never key a database read under a public page by slug or id again.

## 2026-11-17: no sealed shelf on the front pages

Owner: "there's no point having the sealed section on the front page." `HomeSealedShelf` (eight sealed tiles, and `sealedShelf()` in
`home-data.ts`) is gone from `/` and the five region homes; the popular and chase cards carousel now comes straight after the banners.
A slim line of sealed links (`HomeSealedLinks`: "Sealed prices:" and the kind chips) keeps the front page's internal links to `/sealed`
and `/sealed?kind=`. The sealed pages, URLs, titles, metadata, sitemap and nav are untouched, as are the OP-18 pre-order links. The
homepage payload lost the eight sealed tiles. Chosen because sealed pays more per sale but singles carry the traffic (OP analysis).

## 2026-11-17: URL freeze, and two sides of the network, one footer link

Owner, from the Grok growth report (items 5 and 9): stop the sitewide cross-links between the sites, and freeze URLs.
The network now has two sides (`TCG_SIDE`, `sameSide`, `isTcgSide` in `src/lib/family-network.ts`, the same file in every repo): the
card-game and wargame sites on one, perfume, K-beauty, car parts, cameras, figures, sports cards and tech on the other. `clusterSisters`
and `footerSisters` return same-side sites only, so deal and pre-order tiles, the data jobs' copied feeds and the `/our-sites` (or
`/network`) list never cross. The footer keeps its single link to `/our-sites`; the "Every Compare Empire site" link to
compareempire.com is gone from the card sites. SportsCardCompare is on the other side from the card sites (its search results no
longer offer their searches). Where this repo had a repeated block of sister links (a blog "Also from us" aside, "Compare other TCGs"
on every card page, non-card sisters in `SITE.sisterSites`) it is removed. A contextual link from a guide to another game stays.
DexCompare's links read dexcompare.io (the old host is still accepted in a feed until Dex republishes). Not changed: price alerts,
`alert-feed.json`, the family feeds and the sister data reads: they are data, not links. Also a "URL freeze" rule in CLAUDE.md:
no mass path change without a redirect map, agents never flip hosts, no pop-unders or surprise navigation (this repo had none).

## 2026-11-17: Click log fields, "Prices checked", an eBay-first paid alternative, sealed noindex when empty (Grok growth report items 1, 2, 7, 8)

- **Click log (item 1).** Vercel's `buy_click` (the one document listener in `ConsentGatedAnalytics`, never our server or database) already carried retailer, network, page, link_type, surface and card. It now also carries `country` (the region in the path, else the `country` cookie, else US), `paid` (the row's `data-paid`, else eBay / TCGplayer / Amazon by seller kind), `pos` (the row's place among its list's rows), `rank` (ITEM-price rank among the list's priced rows, ties share) and `gap_pct` (item price above the cheapest, one decimal). Rows say their price with `data-price-row` + `data-cents` (open and priced rows in the market's own currency only: the board, Fetch TCG's row, the sealed quick view); the card page's top buy block carries `data-pos/rank/gap` itself. This makes the AU / US / EU paid-click share a Vercel breakdown on `country` x `paid`. Item price only, never converted, never postage. `clickContext` in `lib/buy-click.ts`, `tests/buy-click.test.ts`. No stored click rows came back (outbound clicks stopped being written to Postgres on 2026-10-05, owner).
- **Paid alternative (item 2).** The phone Cheapest block's second line (`paidAlternativeRow`) now names eBay when the product has an eBay listing within 8% of the unpaid cheapest store (`EBAY_ALTERNATIVE_BAND`), else the cheapest paid row within 20% as before. Same ranking, real price, "+n%" shown, never called cheaper, nothing re-sorted. The table's order, the pinned eBay + TCGplayer rows and the 20% band are unchanged.
- **Prices checked (item 7).** The board's header reads "prices checked <newest listing> · oldest listing <oldest>" (it showed only the oldest). A sealed product with no offer in any market and no pre-sale is `noindex, follow` (it was an empty 200). Unknown slugs already 404 and thin card pages are already noindex (`cardIsThin`).
- **Methodology (item 8).** `/methodology` already existed; it gained "What we do not track" and "How the site earns" (linking Who writes OP Compare and the editorial policy). No individual editor is named: the site's bylines are "the OP Compare team". The footer already carries the plain "not affiliated with, endorsed or sponsored by Bandai, Eiichiro Oda, Shueisha or Toei Animation" line.
- **Price alert field (item 6) left as is.** The card page already has an inline alert call to action under the cheapest price (no pop-up). A target price is a Plus feature on a watch (`TargetPriceField`) and the email-only door is built but off (`NEXT_PUBLIC_ANON_ALERTS`): offering a free target-price field is a change to a tier's features, the owner's call.

## 2026-11-17: the launch-promo pop-up is no longer mounted

Owner's standing rule, applied after the Grok growth report audit: no pop-ups for new visitors. `LaunchPromoPopup` (a modal for signed-out visitors on the second page view after 8 seconds) was the one pop-up left on the site. It is removed from `src/app/layout.tsx`. The component, `/api/promo`, and the sign-up claim in `launch-promo.ts` stay, so the first-50 promotion still grants Premium to a new account that signs up on its own; only the nudge is gone. To bring it back is the owner's call, not an agent's. `tests/launch-promo.test.ts` now pins that the layout mounts it zero times.

## 2026-11-17: Bot clicks on TCGplayer (every TCGplayer link goes through /out/tcgplayer)

Owner (2026-11-17): Impact showed 700 to 800 TCGplayer clicks a day, largely bots. Vercel's browser-side `buy_click` events for 10 to 17 November counted about 1,150
TCGplayer clicks across all the TCG sites (about 165 a day). OP Compare put the Impact URL straight in the page HTML, so a crawler that follows links reached Impact as
our click and we could neither see nor stop it. `affiliateUrl()` now returns `/out/tcgplayer?u=<tcgplayer url>&sharedid=<sub id>` on this site, and
`src/app/out/tcgplayer/route.ts` sends a person on to Impact and a bot (`lib/bot-click.ts`: bot User-Agent, no Accept-Language, no Sec-Fetch-Mode, or a Sec-Fetch-Site
that is not same-origin or same-site) to TCGplayer's own page, untagged, so Impact never counts it. https on tcgplayer.com only (no open redirect); `no-store`,
`X-Robots-Tag: noindex, nofollow`, disallowed in robots.txt; anchors keep `rel="nofollow sponsored"`. A bot and a person read the same HTML. An email keeps the direct
Impact link (a mail client's click is cross-site). `isPaidLink` treats the `/out/tcgplayer` path as a paid link. A bot that clicks a link in a real browser on our page is
same-origin and still passes; that needs a Vercel Firewall rate limit on `/out/*`.

## 2026-11-17: AI assistants: count their visits

Crawl access, llms.txt and JSON-LD were already in place; nothing showed whether AI answers send visitors. `AiReferralTracker` (client, once per session) reads `document.referrer` and `utm_source` (ChatGPT adds `utm_source=chatgpt.com`) through `lib/ai-referral.ts` and sends the custom event `ai_referral` (assistant, landing path) through `trackEvent`. Low volume by design, so it does not threaten the event quota. No spend, no change to ranking or links.

## 2026-11-17: Fiverr first-time-shopper review of DexCompare, applied here (owner)

The owner bought a professional first-time-shopper QA review of DexCompare and asked for every finding that generalises to reach every site.
Applied here (the full reasoning is in DexCompare's DECISIONS.md, same date):

- **Cart hand-off:** the cart drawer opens with "You pay each store on its own site. We never take payment." (normal-size text, first thing in the
  drawer); "Total before postage" became "Estimated total (before postage)"; the add button's tooltip says you pay at the store. The label stays
  "Add to cart" (owner, 2026-11-14: a literal "Add to cart" on every row).
- **The quick view sets the tab title and description while it is open** and restores them on close (the tab used to keep the list's title).
- Already true here, no change: an eBay or Amazon row is never "the cheapest" or "Best price" (`neverCheapest`), so the table never contradicts its own headline.

## 2026-11-18: The return nudge, ported from MTG Compare (owner)

Earnings fell; the owner asked for targeted, subtle ads, and the card sites got a "return nudge" (MTG Compare #185). Here: after a click on a STORE row (`a[data-retailer]`
inside `[data-price-row]`, network store), when the visitor comes back to the tab (away 4 s or more, within 30 minutes), a small dismissible card ("Still comparing?", Ad)
offers the page's own eBay and TCGplayer links, copied unchanged (TCGplayer's is the `/out/tcgplayer` link). Once a session, 20 s or ✕ or Esc, never Amazon, no price or
"best" claim, never for a first view, yields to the rating card. Not a pop-up for a new visitor: it needs a store click first. **Measured, GA4 only** (this site sends no custom
event to Vercel): half the visitors are the control arm (localStorage `rn-arm`); `nudge_eligible` {arm} fires for both, `nudge_shown` and `nudge_click` {which} for "on", and
`nudge_paid_click` {arm, network} for any eBay or TCGplayer click after an eligible return in either arm. Lift = `nudge_paid_click` per `nudge_eligible`, on against off.
Rollback: remove `<ReturnNudge />` from the root layout.

## 2026-11-18: cart checkout opens every store or none (owner)

Checkout (`openAll`, `src/lib/cart-checkout.ts`) opens one blank tab per store inside the click, and only when every one opens does it send each to its store's own tagged link. If the browser refuses any, it closes the ones that opened, visits nothing, and the drawer shows the allow-pop-ups steps and a "Try again" button. Before, the first store opened and the rest were refused, which left the visitor with one tab. Chrome 157 on dexcompare.io and on url-opener.com (the owner's model, which does the same close-and-ask) both give one tab until pop-ups are allowed for the site; with them allowed, all open. No browser API grants that permission from a click, so the steps stay.

## 2026-11-18: Sort the Index and the movers by % gain or loss (visitor feedback, RiftCompare)

A RiftCompare visitor asked to "search and sort index by % of gain or loss (better than just toggling the gainers or losers button)". The same
change here: the Index on `/market` gets a visible "Sort by" menu (biggest 7-day % gain, loss or move either way, price, weight, name), which
phones need because the 7-day column is hidden there; the headings still sort and the Gainers/Fallers toggle still filters. `/movers` gains one
searchable list (`MoversTable.tsx`) of up to 300 cards worth US$1+ with a 7-day move, built from the catalogue the page already reads, under the
eBay CTA. No new query, every % is the card's own TCGplayer 7-day move.

## 2026-11-18: Home pages rank items by demand (owner: "the most popular items should be on the homepage in that order")

The owner wants every site's home page to lead with the items most likely to earn a click, revenue and a purchase. Each home list
(shelf, grid, picks, deals, pre-orders, popular cards) is now ordered by `src/lib/home-rank.ts`, the same pure file in every repo:

- **Demand**, real numbers only: each item's product page views and buy clicks, last 28 days plus the last 7 again (recent counts
  twice), from Vercel Web Analytics through RiftCompare's public `/api/demand/<site>` (`src/lib/analytics/item-demand.ts` there; top
  100 product pages a window, `buy_product` events by product where a site sends them). A buy click weighs 20 views. Log scale, so
  one runaway item cannot take the list.
- **Value**, from the item's own facts: in stock and at how many stores, a paid row with a price, the price (commission is a share of
  it, on a soft curve), a release in the last 30/90 days or an open pre-order, a price under its usual.
- `score = value × (1 + log(1 + views + 20 × clicks))`.
- **Safe fallback:** under 30 views and clicks across a list, demand is ignored and value alone decides; equal scores keep the list's
  old order. `NEXT_PUBLIC_HOME_RANK=off` (Vercel variable) turns it off without a code change.
- **No feedback loop:** the 4th slot, and every 8th after, goes to the best-valued item with no demand yet, so a new item is seen
  before it can be clicked; the 7-day weight lets a leader fall when it stops being clicked.
- **Data path, no database:** the daily data job runs `scripts/pull-demand.sh <site> <file>`, which commits the demand file to
  `main` with no deploy marker (it rides the release). That file's git history is the log of what the ranking saw each day.
- Heroes stay words, search and ways in (owner, 2026-11-13): the ranking orders the lists, it adds no product to a hero.
- Measure: buy clicks per visitor sitewide and on home pages, the week before (11-18 Nov) against the two weeks after the release;
  a demand file under 30 views for a list means that list ran on the fallback and is read apart.

Here: the home page's popular row (24 searched cards ranked, 12 shown) and the trending chips (its head). `data/demand.json` is committed by `import-prices.yml` with no deploy marker, so on OP Compare it reaches the page with the weekly Monday release (the site reads it bundled).

## 2026-11-18: The phone bottom nav, ported from TCG Prices (owner)

Owner tried TCG Prices' bottom bar on his phone ("looks good … a bit of lag"; the smoother version is in) and wants it on every site.
`components/BottomNav.tsx` is tcgcompare's controller (no position arithmetic, `transform` only, browser only, below 768px, hidden while
zoomed, typing, any dialog is open, an Add to cart button is under it, or the card page's buy bar is shown), its pure rules in
`lib/bottom-nav.ts` so the node tests load them without React. OP Compare's tabs: Home, Prices (the price guide, sets, card pages,
movers), Sealed, Cart (opens the drawer), Menu (`useMegaMenu`, the same full-screen menu as the header's button; mounted inside
`MegaMenuProvider` for it). No Search tab: the header's second row keeps the card search on every phone screen.

- `CardStickyBuyBar` is always mounted (`data-buybar=""`, aria-hidden until it slides in): the bar yields only to a shown one.
- The phone dock yields to `html[data-bottomnav]`, one bar at a time. Its CSS sits above the last reduced-motion block, which stays last.
- `BOTTOM_NAV` in `lib/site.ts`: shipped "optin" (`?bn=1`), flipped to "on" after the phone harness; "off" is the rollback.
- Found on the way, not changed: the closed cart drawer and the closed menu are always in the DOM with `aria-modal="true"` (inert and
  aria-hidden), and the phone dock's "a dialog is open" check matches them, so the dock may never show. Reported to the ads thread.

## 2026-11-18: llms.txt points AI agents at the free price file

`/prices.json` already existed, but nothing an agent reads said so. `llms.txt` now has a "Free price data and citing" block: the file, that it is free and open to every origin, the date to quote and a suggested credit line. No new route, no spend.
## 2026-11-18: Feedback asks: "Was this page useful?" in the footer, a /feedback page, counted by the daily triage (owner)

The owner: "We need more feedback so can we find a way to get more". One RiftCompare visitor's note (sort the movers by %
gain or loss) became a feature the same day, but across the network three weeks brought about 58 star ratings and fewer than
ten written notes. Rift's own record also holds "too many popups asking for my opinion", so every ask here is inline.

- `components/FeedbackAsk.tsx` (the same file on every site): one line at the top of the footer, "Was this page useful?
  Yes / No". The tap is sent at once (a vote alone counts); only then does an optional "What would make it better?" box
  open. Never a pop-up, nothing fixed or floating, hidden for the rest of the visit on a page already answered, and in no
  quick view (the Dex / MTG quick-view A/B, 20 Nov to 3 Dec, is untouched).
- `/feedback`: the full form (an idea, something wrong, something missing) and "You asked, we built it", the changes
  visitors' notes have led to; add a line there when a note leads to a change. noindex, linked from the footer and the menu.
- Both post to `/api/report` as kind `feedback` (`lib/reports-github.ts`). A note is an inbox file like any report; a bare
  vote is `votes/<site>/<day>/<time>-up|down-<rand>.json`, counted from its file name by RiftCompare's daily *Reports
  triage*, which now prints a 7-day feedback table per site and flags every note for a look. No email address is asked
  for or kept: the thanks shows the site's inbox for anyone who wants a reply.

## 2026-11-18: Share for a deal, and guides and set pages count their shares (owner)

Owner: a share feature people pass around, and "if you share … you can open Deal Finder … gives incentive". The share button,
tagged links and share images already existed (2026-11-02), so this adds a 50/50 share-for-a-deal test: half of browsers
(`share_arm` in localStorage, `pickShareArm` in `lib/share-link.ts`) see "Share · get a deal", and after a share completes a
small card under the button (their own tap, ✕ to close) points to Deal Finder. Nothing that was gated is unlocked; Premium is
unchanged. Events `share { medium, arm }`, `share_unlock { medium }`; read the share rate per arm after two weeks. The blog's
`ShareRow` shared bare URLs: it now shares `utm_source=share&utm_medium=guide` and counts each tap. Set pages get the button.

## 2026-11-18: Amazon's button is amber, and the quick view's "See full page" is a real button (owner)

Owner: the Amazon row's button must be visibly its own colour, not the store red or eBay and TCGplayer blue. `.btn-amazon`
(`globals.css`): amber `#ffa41c` (hover `#fa8900`, 1px `#e08a00` border) with dark ink `#111` in both themes, used by both
buttons of the Amazon row (`AmazonLiveSlot`). This reverses the 2026-11-02 "never in Amazon's own colours" line for the button
only; rel, tracking, "Ad" label, row order and prices are unchanged. The quick views' full-page link is now a full-width
`btn-primary` (44px) reading "See full page: price history and details" (card: top of the left panel; sealed: right under
the header instead of a small ghost button at the bottom). `tests/amazon-button.test.ts`.
## 2026-11-18: The cart is off; the buy button is the row's one action again

Owner, 2026-11-18: "I never intended the cart to be like a very big feature … we need to be promoting, getting more clicks rather than
losing clicks … this is top priority." Measured in Vercel (buy_click, visitors): the share of visitors who clicked a buy link ran
20-31% every day from 1 to 13 Nov (about 30 clickers and 100 clicks a day on about 150 visitors), then 11% and 12% on 14 and 15 Nov,
the day labelled "Add to cart" buttons went on every price row and the quick view (#146, #147), with visitors flat. Card-page board
rows fell from about 25 clicks a day to about 4. So the cart is switched off with one constant, `CART_ON` in `lib/cart-list.ts`:
no row draws an Add to cart button, and the header and bottom-nav cart appear only for a visitor who already has lines, so nobody
loses a cart. The cart code stays; `CART_ON = true` brings it back. Read buy clicks per visitor for 19-25 Nov against 14-17 Nov.

## 2026-11-18: the amber of the Amazon button is not Amazon's own orange

The first cut used #FFA41C, which is Amazon's brand orange. Amazon's Associates agreement bars styling that could pass for Amazon, so the button is now a distinct, calmer amber (#F5A524, hover #DC8A0B, border #B7791F, dark text #111): still clearly different from the site's normal buy button, not Amazon's colour.

## 2026-11-18: a return-visit beacon, so retention has a number on every site

Owner, 2026-11-18: "we want new visitors and we want to retain those visitors". Vercel Web Analytics cannot tell a returning
visitor from a new one, and Google Analytics runs on only four of the sites (consent-gated on two). `lib/return-visit.ts` keeps one
small localStorage record (`rv`: first day, last day, visit days) and `components/ReturnBeacon.tsx` (root layout, renders nothing)
sends ONE `return_visit` event the first time a returning visitor opens the site on a new day. New visitors send nothing (Vercel's
visitor count is the denominator), so it costs at most one event per returning visitor per day. Properties are buckets only:
`k` = "<days since last visit>:<page type>", `age` = days since first visit, `n` = visit days, `via` (direct, search, email, share,
social, ai, other), plus the arm of each live 50/50 test (`rn`, `ln`, `share`, `cart`, `watch`) so every retention lever reads its
return rate on against off. No id, date or URL leaves the browser. The identical file is in every Compare repo; read weekly by the
retention thread. Rollback: remove `<ReturnBeacon />` from the layout.

## 2026-11-18: the return-visit beacon also carries the `since` arm

Retention lever 2 ("Since your last visit", on the sister sites) is a 50/50 test under `since-arm`; `ARM_KEYS` in
`lib/return-visit.ts` gains `since` so the file stays the same in every repo. Nothing changes on this site until it runs the lever.

## /movers gets its own share image and a share button (owner, 2026-11-18: "we need more shareable artefacts")

`/movers` shares as this week's five biggest risers worth $3+ (`pickMoverRows`, one row per card name, the page's own
7-day change), drawn by the price guide's composition with the title "Price Movers" and the 7-day column always on
(`moversOg`, a thin `opengraph-image.tsx`, the day-old image catalogue like every other image). Under three risers
(no week of history) it draws the price guide's image instead. When the move column shows, it borrows 34 px from
Set · No. so a four-digit move never touches the number. The page uses `pageOgOwnImage` and a share button (medium
`movers`, tagged `utm_source=share&utm_medium=movers`).

## 2026-11-18 — Health flags: ShadowPOS pages of 20, tracked suggestions close themselves, email-off is not a fault

- **ShadowPOS (TCGLocal) caps a search page at 20.** Since about 16 Nov every one of the 26 ShadowPOS stores failed with
  HTTP 400 "Search pagination is invalid. Please restart your search.": the platform now refuses any `limit` above 20
  (checked 18 Nov on metatcg.com and darksidegames.com: 20 answers 200, 21, 24 and 100 answer 400; its own search page asks
  for 20). `SHADOWPOS_PAGE` is 20 and `MAX_PAGES` 200 (4,000 listings; the deepest store held ~2,150). Five times the
  requests, the same bytes (a page is ~700 KB instead of ~3 MB), still a second apart and two stores at a time.
- **A store suggestion for a store already in the registry is closed by the import** (`closeTrackedSuggestions`,
  status `added`). The watchdog flagged TCGandChill's suggestion for 8 days although the store had been added.
- **Email off is shown, not flagged.** The owner chose no Resend on 2026-11-01, so `evalEmail("off")` is `ok` with a note
  saying how to switch it on; a yellow line nobody intends to act on hid real warnings on Empire HQ.
## The weekly Hot 100 at /hot-100 — 2026-11-18

**What.** `/hot-100`: the cards whose TCGplayer market price rose most over the last seven days (the catalogue's `change7d`,
the number `/movers` ranks by), biggest first, up to 100, worth US$3 or more (`lib/hot100.ts`, pure, from the cached
`getCatalog()` only). A short week is the Hot 37, never padded (RiftCompare's Hot 40 rule). No last-week places here: those need
every card's history file, and the page stays on the one cached read. Share image: the site's default (`pageOg`).

**Why.** Owner, 2026-11-18: one stable URL per site to post on Reddit once a week as a link and title (tagged
`utm_source=reddit&utm_medium=social&utm_campaign=hot100-opcompare-<date>`). Rides the weekly release.

## 2026-11-18 — "Should I grade this?" calculator (growth test #3)

Owner approved three growth tests on 18 Nov (thread "Find new growth ideas we haven't tried"); this is the grading one. Grading hit
a record 3.61 million cards in July 2026 and PSA's trading-card grading rose 81% year on year (SI / GemRate, 5 Aug 2026), and the
/graded guide already holds the live US PSA 10 / PSA 9 asks at no extra eBay call. `/tools/should-i-grade` reads the US rows of
`getGradedGuide` only (USD beside TCGplayer's USD raw price, never a conversion), so it never reads a cookie. A copy that misses a 10
is valued at PSA 9, or raw when no PSA 9 is listed; we never guess a PSA 8. The grading cost is never pre-filled (graders change
tiers often), the odds are the visitor's own slider, and the copy says asking prices, not sales. Math in `lib/grade-math.ts`,
pinned by `tests/grade-math.test.ts`. Read on 9 Dec: Search Console impressions and clicks for the page; drop it if it has none.

## 2026-11-18: The dock A/B: the phone ad dock stays up above the bottom nav for half of the visitors

Owner, 2026-11-18: "right above the nav bar, we should have those ads show up … very, very visible for mobile phone users." Since
the phone bottom nav went on (18 Nov) the eBay/TCGplayer dock (`AdDock.tsx`) yielded to it: one bar at a time, the dock only while
scrolling down. `dockArm()` in `lib/dock-arm.ts` puts each visitor in localStorage `dock-arm` "on" or "off" (50/50; storage that
fails is "off"). "On": the dock no longer yields to `html[data-bottomnav]`; it is lifted 57px (the nav's height) with `translate`
while the nav shows, so both bars are visible and neither covers the other (dock 64px + nav 57px, about 15% of a phone screen,
under Better Ads' 30% line). Every other dock rule stands: never on the first screen or a product page, yields to other ad units,
the footer, dialogs and the keyboard, ✕ for the visit, labelled Ad, rel sponsored. "Off": unchanged. Every `buy_click` carries
`dock_arm`. Verdict 2 Dec: buy clickers and paid buy clicks per arm. EPN's Network Agreement (Exhibit A §1.4, §2.5) puts any
promotional method it does not expressly permit under prior written approval; the dock has run since 2026-11-06, this changes only
when it shows. Not on Dex or MTG Compare (their phone A/B runs to 3 Dec).

## 2026-11-18: "Best price" is loud only on a paid row

Owner, 2026-11-18: when the cheapest row is a plain store we earn nothing from, stop drawing it as the thing to click. `lib/best-price.ts`
(`bestTreatment`) decides: a cheapest row that is eBay, TCGplayer or a partner/affiliate link (`isPaidLink`) keeps the green edge, the green
"Cheapest" chip and the primary button exactly as before; a non-affiliate cheapest row gets a small neutral "Best price" tag (no fill, no green),
a plain white price, a ghost button, and one muted line under it, "Prices and stock change: also check eBay and TCGplayer", naming only the
marketplace rows really on that list (no line when neither is there; never a claim that eBay is cheaper). Applied on the price board, the card
and sealed quick views, the phone's top buy block and the pre-order board. Row order, sorting, labels, `rel`, tracking, the deal and price-drop
badges, JSON-LD, feeds and alerts are untouched (display only). Pinned by `tests/best-price.test.ts`.

**Why.** The loud green on a non-paying store pulled clicks away from our paid rows. **Measure:** paid clicks per 100 buy clicks (`buy_click` with
`data-paid`) for two weeks before and after the release that carries this.

## 2026-11-18: An unnumbered spoiled card is not a sealed product

`/op18-preorders` listed "Pell" (US$3.99) and "Eyelashes" (US$1.99) as OP-18 sealed products, and the promo set held two "Nami (Heroines
Battle Vol.2)" rows priced at a single's price. TCGplayer lists spoiled cards before they carry a number or rarity, `isSealedProduct` reads
"no number, no rarity" as sealed, and `sealedKind`'s last line filed any unknown name as a "Collection". Now that fallback needs a word only a
product's name carries (set, pack, box, case, deck, display, binder, bundle, collection, kit, tin, sleeves, playmat, storage); anything else is
refused and becomes a card once TCGplayer numbers it. Every real Collection on 2026-11-18 still matches (`tests/catalog.test.ts`). The import
also drops the Sealed row of any product TCGplayer listed today that is no longer read as sealed (only ids seen in today's groups, so a group
that failed to load removes nothing). Their `/sealed/<slug>` pages, days old, are gone: they were wrong products, not a path change.

**Why.** A wrong product on a launch page is worse than a missing one, and these sat on the OP-18 page two days before release.

## 2026-11-18: The ad-look A/B: half of the visitors see the sponsored units in their brands' colours

The owner (18 Nov): the banner ads "can look more attractive … more decorated and more highlighted so people can actually click on
them". Since 12 Nov the units have been drawn in the calm palette (ink button, no brand colours). Now half of the visitors
(`lib/ad-look.ts`, localStorage `ad-look`, 50/50, storage failure is the old look) see look "b": the inline eBay / TCGplayer block
gets its brand's stripe along the top (eBay's four colours, TCGplayer's blue), a tint, a filled brand-colour button with a slow
shine, a lift on hover and the price in the brand colour; the phone dock gets the eBay stripe and a filled button; the leave
nudge gets the stripe and a stronger shadow. Paint only (globals.css, "The ad-look A/B", under `html[data-adlook="b"]`): no size,
position, timing, label, wording or rule changes, CLS 0, every motion off under reduced motion. `<html data-adlook>` is set when
a sponsored unit mounts, and buy_click carries `ad_look`. Read on 2 Dec: paid clicks per 100 visitors, "b" against "a"; the
winner becomes the only look. Not on Dex or MTG (their phone A/B runs to 3 Dec).
## 2026-11-18 — The bottom nav is a floating pill, and closing the cart gives it back

Owner, 2026-11-18: "after you open the cart and then you close it, the little bottom navigation disappears", and the nav should be
"the little football field kind of shape … floating above the bottom a little bit" (Catchback's), with the eBay / TCGplayer ad dock
sitting on top of it.

- **The bug.** A header that mounts the cart button twice (desktop and phone copies) mounted two `CartDrawer`s. Only one draws, but both
  ran the scroll-lock effect: the second saved the first's `overflow: hidden` as "previous" and put it back on close, so the page stayed
  locked and `BottomNav` (and the ad dock) read it as an open dialog forever. Now only the drawer that draws locks scroll or checks
  live prices (`mounted` in both effects). Sites with one header button never hit it, but carry the same guard.
- **The pill.** Geometry only, colours stay the site's own: 12px from each side (at most 460px wide), rounded ends, a soft shadow, and
  `bottom: var(--bn-gap)` where `--bn-gap` is `max(8px, safe-area − 14px)`, so it floats above the home indicator without the old full
  safe-area band. `--bn-h` (54px) and `--bn-space` (height + gap) are on `:root`; the stacked ad dock, nudges and toasts sit
  `var(--bn-space)` + a small gap up, and the body's bottom padding follows it. Hidden, it slides fully off-screen (transform only, CLS 0).
- **Measured** (local build, dock stacked): Pixel 7 412×915 nav + dock take 129px (14.1%); iPhone 15 393×852 with a 34px safe area
  143px (16.8%); iPhone SE 375×667 129px (19.3%); the old flush bar took about the same plus the full safe area.

## 2026-11-18: The eBay ad carousel in the card quick view (owner)

Owner, 2026-11-18, while moving every ad that could hurt indexing below the page's own content: "Ads can show in the quick
view for example". The quick view opens only when a visitor clicks a card, so an ad there comes after engagement and is
never in a crawled page's HTML. The card quick view now draws the card page's own eBay carousel (`EbayAdCarouselLive`,
compact, up to four live listings in the visitor's market, labelled "Ad · live listings on eBay") under the buy rows. The
listings are the `EbayListing` rows `/api/card/<slug>` already read for the graded strip (`getEbayPanel`), at most four per
market, so the change adds no read and no eBay call. Display only, as everywhere: never a price row, an alert, a basket
or "the cheapest". A market with no captured listing shows nothing extra (the eBay search row already covers it), and
ad-free members get the plain search as on the card page. Read with the other ad tests on 2 Dec (`data-surface="ebay_carousel"`, `data-page="quickview"`).
## 2026-11-19: Ads below content, fewer links, who runs it (core-update quality pass)

Owner, 2026-11-19: "all the ads that can negatively impact our indexing let's remove and have more strategically placed
ads". The footer ad zone (`FooterAds`) now sits after the page's own content in `layout.tsx`, and every page's
`InlineAds` block is the last thing in its main column, never above a price board or a hero. The footer site map keeps
20 links (`FOOTER_KEEP` in `nav-groups.ts`), down from about 54. The "other card games" block (`FamilyCluster`) is off
(`CROSS_SITE_BLOCKS`): the only link to our other sites is the footer's `/our-sites`, which the about page also names
instead of listing every sister. The about page says who runs the site (Bill and George), that AI tools help with code
and guides while prices come from a program, and what the group costs to run (about A$790 a month, our books, 30 days
to 15 Nov 2026).

## 2026-11-19: The dock A/B ends: the phone ad strip sits above the bottom nav for everyone (owner)

The owner, 2026-11-19: "I want it for all the sites, so people have like an ad on their phone right there." The dock A/B of
2026-11-18 (`lib/dock-arm.ts`) ends early with its "on" arm for every visitor: the eBay (and, where the site has it, TCGplayer) dock is
stacked just above the phone bottom nav whenever it shows, instead of taking turns with the nav. Its own rules are unchanged: after a
scroll, labelled "Ad", ✕ for the visit, never Amazon. `dock_arm` on buy_click now always reads "on".

## 2026-11-19 — A 14-day free trial, a collector-first Premium page, Binder in the phone bar

Owner, 2026-11-19: Premium "very, very easy to get", with a free trial and a page that sells the collector side (the binder,
notifications, rising cards, deals), freemium, never paywalling the cheapest price; and "replace the menu with My Collection" on the
bottom nav. This reverses "Premium: ported, minus the trial" on the owner's word.

- **Trial**: `checkoutParams` adds `trial_period_days: 14` for a buyer who has never been our Stripe customer (no `stripeCustomerId`),
  so one person gets one trial. Stripe Checkout takes the card; nothing is charged until day 15. `trialing` already entitles
  (`ENTITLED_STATUSES`), and plan switching already refuses a trialing subscription. Prices and tier features are unchanged.
- **Premium page**: the headline leads with the binder and says "First time? 14 days free"; a trial question joins the FAQ. Pricing stays
  at the very top.
- **Bottom nav**: Binder (/portfolio) replaces Menu; Sealed takes the browse icon. The header keeps its menu button on phones.

**Measure (read 9 Dec):** Stripe trials started and converted on day 15 (`/admin/subscriptions`), the bottom nav's Binder taps.

## 2026-11-19: eBay calls go to sealed first, the most popular first; cards get what is left (owner)

The owner, once singles were live on several sites: "we cannot go past the eBay quota … everything goes to sealed
products first, or at least the most in-demand sealed products, and not the least popular ones … they have TCGplayer
prices, and they also have their own store prices … we cannot kill the eBay quota." A card page already shows
TCGplayer's market price and the stores'; a sealed product's eBay price is the one shoppers compare against. So every
eBay plan now searches every due sealed product, ordered by demand, before any single, and a single gets a call only
from what sealed leaves. Measured 17-18 Nov before the change: no keyset ran out, but several shared ones ended the
day at 88-96% of 5,000, and on RiftCompare the singles pass (2,081 calls on 18 Nov) ran before the sealed pass with
no ceiling of its own.

OP Compare: `tierOf` gives sealed its own tiers, PH (hot sealed, 48 h) and P1 (the rest, 72 h), ranked ahead of S1/S2/SU
(`TIER_PRIORITY`); inside a sealed tier the higher demand goes first, before never-searched or most overdue
(`comparePairs`). `planRun` already stops a market at the first pair that does not fit, so no single is planned while
a due sealed pair of that market waits. The budget ceilings (`DAILY_CALL_CAP` 2,500, live remaining minus 300) are
unchanged. `tests/ebay-plan.test.ts` pins it.

## 2026-11-19: No ads on Premium, account, collection, watches, sign-in or giveaway pages

A production check on a sister site found /premium opening on phones under ad blocks. Premium promises no ads, and these are
conversion and utility pages, so the layout's ad units (PhoneDockAds, FooterAds) stand down on them (`lib/ad-free-paths.ts`,
`AdRouteGate.tsx`, `tests/ad-free-paths.test.ts`).

## 2026-11-19: Search-engine-first audit after the November 2026 core update

Google's core-update guidance asks whether a page exists mainly to help people or mainly to catch a search, and names
content "spread across a large network of sites" and re-dating pages to look fresh as warning signs. What changed here:

- **Seasonal sale pages.** The same template put Boxing Day, January sales and Lunar New Year (and Valentine's Day where
  a site has it) pages on every Compare site, indexed all year, each listing the same deals as the Black Friday page.
  `saleIndexable` in `lib/sale-seasons.ts`: Lunar New Year and Valentine's Day pages are never indexed, Boxing Day and
  January sales only from three weeks before the homepage links them until a week after they end; out of season they are
  noindex, follow and out of the sitemap (`withoutOffSeasonSales`). The URLs stay live all year (URL freeze).
- **Honest sitemap dates.** Blog posts and guides carry the day they were published, not the build's "now".

Black Friday and Cyber Monday pages are unchanged (in season). Judge the effect on 1 to 8 Dec against 3 to 9 Nov.

## 2026-11-19: Collection check-up test

The owner's AI subscription idea is aimed at collectors (decision card, 19 Nov): a weekly "Collection Advisor" note on a
member's own collection. Before anything is built, a two-week hand-written test runs on RiftCompare, MTG Compare, OP
Compare and DexCompare. Here, `/portfolio` shows a "Free binder check-up" card (`components/CheckupOffer.tsx`) to a
member with 10+ cards. One tap posts their list (card, set, number, condition, today's value, what they paid), their
account address, an optional question and a "founder price (US$5.99 instead of US$7.99), no charge" tick to
`https://riftcompare.com/api/checkup`, which keeps the request privately (RiftCompare's DECISIONS.md, same date). This
site stores nothing and calls no AI. It ships with the Monday release. Read 3 Dec 2026.

## 2026-11-19: eBay's own blue on its button, 50/50 (eBay-button A/B)

Owner (2026-11-19) wants more eBay clicks through placement and visibility. Vercel buy clicks, 5-11 Nov vs 12-18 Nov: eBay fell
60% here (153 to 61), 45% on RiftCompare and 31% on DexCompare, from the 12 Nov calm palette that gave the pinned eBay row the same
red filled button as the best store; TCGplayer kept its own colour and rose. Test (`lib/buy-btn-arm.ts`, localStorage `ebay-btn`,
50/50, browser only): arm "b" draws every eBay link wearing the filled site button (`a[data-retailer^="ebay"].btn-primary`) in eBay
blue #0064d2 with white ink; arm "a" keeps the red. Colour only. `buy_click` carries `ebay_btn`. Read 3 Dec (eBay clicks per arm;
total buy clicks per arm check the even split). Keep: `ebayBtn()` returns "b"; drop: "a". Same test on RiftCompare.

## 2026-11-19: eBay's button is eBay blue again

Owner (2026-11-19): "our eBay clicks have still stagnated. We're nowhere near our all-time high … I really need to increase it."
Vercel buy clicks: eBay about 240 a day across the network before 12 Nov, about 170 since; 5-11 Nov vs 12-18 Nov DexCompare 706 to
489, RiftCompare 298 to 165, OP Compare 153 to 61. The fall starts on 12 Nov, when the calm palette made eBay's button ink;
TCGplayer, which kept its own blue button, rose (DexCompare 545 to 779, MTG Compare 160 to 363). So eBay's buttons wear eBay's own
blue again (#3665f3, white ink, fixed in both themes) on every site; nothing else about the rows changes (no outline, tint, order or
label), and the cheapest row keeps its mark. RiftCompare and OP Compare had started a 50/50 the same morning; it ended for
everyone. Read: eBay buy clicks per 100 visitors, the week after release vs 12-18 Nov.

## 2026-11-19 — A graded-slab variant never prices the raw card

A store can sell a raw single and its slabs as variants of ONE Shopify product (Stomping Grounds' "Shanks (Wanted
Poster) OP09-004": variants "Near Mint" A$344 and "Graded - Beckett 9.5" US$115). The product title passed
`NOT_A_RAW_SINGLE`, `conditionRank` read the slab variant as Near Mint, and `bestVariant` picked it as the cheapest, so
the card page showed a slab price as a Near Mint offer 50–70% under market. `bestVariant` and `anyVariant` now skip any
variant `isGradedVariant` reads as a slab (PSA, BGS, CGC, SGC, Beckett, TAG/AGS grades, "Graded", "Slab", ACE
grading); a product with only slab variants yields no row. The import rewrites each store's rows every run, so slab
rows already published fall out at the next import. `tests/match.test.ts` pins it with the real variant titles.

## 2026-11-19 — Two more ways a cheap wrong price reached a card (audit after the slab fix)

A live read of the 141 single-card store offers under 55% of TCGplayer's market (19 Nov) found, besides Stomping
Grounds' slabs: BinderPOS stores' "Monkey.D.Luffy [OPRP - ST01-001]" (the Revision Pack reprint, TCGplayer's OP-RP)
matched to ST01's own card, because "OPRP" was not read as a set code (`setCodesIn` now reads OP-RP / OPRP); and
zillerstore.it's "NM / Giapponese" variants priced as the English card, because the variant language filter knew only
English words (`FOREIGN_VARIANT` adds the Italian, French, German and Spanish words and CJK). Store-protection
variants ("Sleeve", "Top-Loader") and EU stores' prices under TCGplayer's US market are real prices and stay.

## 2026-11-19 — eBay stand-out row, 50/50

The owner, the same evening eBay's blue came back: the colour change moved eBay clicks, so "we can do something even more than just a
color change … make it stand out even more". Every visitor keeps eBay's blue button; a new 50/50 (localStorage `ebay-pop`, arm on
`<html data-ebaypop>`, `ebay_pop` on buy_click) gives arm "pop" a bolder, larger eBay button with a soft blue halo and tints the list
row that holds an eBay button eBay blue with a blue edge. Shape and colour only: no new words, no new claim (eBay is called the cheapest
only when it is), no position change, no extra eBay API call, white on #0064d2 passes contrast. Run on Rift, Dex, MTG and OP. Read
3 Dec: eBay buy clicks per arm, total buy clicks per arm as the check; keep the winner and roll it out to the other card sites.

## 2026-11-19 — Paid rows always there, and a tag lint that stops the build

From the 19 Nov boardroom review, on the four money sites: a row that is always there beats a perfect row that is often missing. The
price board's eBay row was already always there (a listing, else its tagged search). TCGplayer's now is too: with no TCGplayer listing
and no reference price in the market, its tagged link stands in (the product when we know it, else a search; surface `tcg_fallback`),
so `BestPriceNote` can always point at both. And `scripts/tag-lint.ts` runs first in `npm run build` (`src/lib/tag-lint.ts`,
`tests/tag-lint.test.ts`): every eBay builder in every market must carry campaign 5339155912 and a customid, every TCGplayer link must
go through Impact, and no component may hard-code a bare eBay or TCGplayer href. A failure stops the release.

## 2026-11-19: [urgent] needs eight hours too: a network ceiling of 57 builds a day

[urgent] in a commit subject used to skip the 12-hour gap altogether. On 17 and 18 Nov the network built production 94
and 137 times a day, almost all of them [urgent] (about eight builds per site per day), and Vercel reached $10.27 a day
against the $6 cap: every build rewrites the ISR cache and burns build CPU. `scripts/vercel-ignore-build.sh` now builds an
[urgent] commit only when production last built at least `URGENT_MIN_GAP_HOURS` (8) ago; a plain [deploy] still waits 12.
So one site builds at most three times a day, and the 19 production projects at most 57 a day (normally about 25).
Batch urgent changes into one release instead of one per merge. Pinned by `tests/deploy-gap.test.ts`. The same change
went to every Compare site's gate.

## Amazon API allowance: mostly ScentCompare, card sites at zero (owner, 2026-11-19)

Amazon's Creators API limit is per Associates account (one a country), shared by every site on it: 1 call a second and
8,640 a day for the first 30 days (the US until about 8 Dec 2026), then 1 a day per US$0.05 of shipped revenue the API
referred in 30 days. The owner: "be very frugal", no Amazon calls for card sites ("people aren't buying on Amazon"), and
half or more for ScentCompare, the best performer. Each site's daily calls (environment variables can only lower them):

| Site | searchItems a day (US / other) | getItems at build (US / other) |
|---|---|---|
| ScentCompare | 2,000 / 600 | 200 / 100 |
| KaeYoung | 600 / 300 | 100 / 60 |
| DexCompare | 300 | 30 |
| MTG Compare, WargameCompare | 100 | 20 |
| Compare Empire | 100 | 30 |
| CamCompare | 150 (AU only) | about 30 (AU only) |
| Rift, OP, YGO, Lorcana, Cyberpunk, Gundam (and kits), Bandai, SportsCardCompare, TCG Prices, Figure, Motor | 0 | 0 |

US total at most about 3,600 calls a day (ScentCompare about 61%, ScentCompare and KaeYoung together about 81%), against
8,640 until about 8 Dec 2026 and a revenue-based limit after it (1 a day per US$0.05 of API-referred shipped revenue).

Here `AMAZON_LIVE_ON = false` in `src/lib/amazon-live.ts`: the sealed page's route answers "off" without calling Amazon,
and the row keeps its tagged search link.

## 2026-11-19: A slab titled like the raw card is refused by its handle, tag or type

The 19 Nov snapshot published graded slabs as raw single prices where the store's
product title reads like the raw card and only the handle says slab:
151Collectables' Boa Hancock OP15 event winner (US$240, handle "...-grade-10-foil-en-psa-..."),
Beardy Cards' PSA 10 Luffy P-033 (C$850) and LA Dodgers DON!! (C$1,100), Crystal
Collectables' BGS 9.5 Luffy OP05-119 (A$440), GS GameOn's PSA 10 P-033 and Collector
Store's PSA 10 ST29-001. `NOT_A_RAW_SINGLE` reads only the title and #212's
`isGradedVariant` only the variant title. `matchStoreProduct` now also refuses a listing
whose handle has a grading word as one of its hyphen-separated words (`-psa-`, `-psa10-`,
`-bgs-`, `-cgc-9-`, `-grade-9-` ...), or whose tag or product type is a grading word
("Graded", "PSA", "Graded Cards"). Miss reason `graded`. Word-bounded on purpose: a
random handle like "product_26qj...bjpsa41..." is not refused. Rides the next import.

## 2026-11-19: Display ads on guides and explainers only

**Owner:** "Let's do it", on the board's G4: display ads on guide and explainer pages only, never on buy, product,
account or Premium pages, killed if the RPM is under A$4 or buy clicks fall more than 3%. It partly reverses the
2026-10-27 AdSense-off call on the sister sites. OP Compare carries it because it is outside the heavy/light ad test
(Rift and MTG light, Dex and YGO heavy, read 10 Dec), which these ads must not touch.

- A real AdSense unit fills ONLY the `article` slot (`ArticleView`: `/guides/*` and `/blog/*`), and only when both
  `NEXT_PUBLIC_ADSENSE_CLIENT_ID` and `NEXT_PUBLIC_ADSENSE_GUIDE_SLOT` (the console's display unit id) are set
  (`realUnitFor`, `lib/adsense.ts`). The card, price guide, movers and market slots stay house promos whatever is set.
- No site-wide loader: the root layout's `AdSenseLoader` is gone. The unit adds Google's script when it first mounts
  near the viewport, so no other page loads AdSense, and an ad-free member (`html[data-adfree]`) never loads it.
  The slot sits below the article body, as before, never beside a buy button or above a price.
- The `google-adsense-account` meta tag and `/ads.txt` follow the publisher id alone, for AdSense's site review.
- Off until opcompare.com is approved in AdSense and the unit id is set. Kill switch: unset
  `NEXT_PUBLIC_ADSENSE_GUIDE_SLOT`; the next release is ad-free. `tests/ads.test.ts` pins the slot, the loader and
  the two article routes.

## 2026-11-20: A "Join the Discord" box with a reason, linking the family's one hub

The owner asked why the Discord had 9 members after five months: the only link anywhere went (from RiftCompare's menu) to
a server the owner does not run, with two empty channels and no reason to join. The family now has ONE hub, the owner's
server "TCG Deals & Restocks" (the sealed restock and price-drop feeds on top, a channel per game). This site links its
own never-expiring invite code, so the server's Invites list counts the members each site brings with no tracking of
ours. `DiscordCta` ("Restock and price-drop alerts, free on Discord") sits under the price table on the product page and
in the footer: never above a price, never a pop-up. `tests/discord-cta.test.ts`.

## 2026-11-20: The /movers share image shows rises AND drops (owner)

A Reddit reply to a snapshot post asked for "the biggest drops. I just want to rip and play"; the owner: every snapshot thumbnail
is half biggest rises, half biggest drops. `/movers`' image (`moversOg`, `MoversImage` in `lib/og/compose.tsx`) is now the week's
three biggest rises (`pickMoverRows`) above its three biggest drops (`pickDropRows`: the import's own `change7d`, the same $3
floor, biggest fall first), each in the guide's own columns. A fall of 80% or more in a week is left out as a misread market
price (RiftCompare's movers rule): on 20 Nov the Manga Portgas.D.Ace showed −96.8% on a US$54.56 market. Fewer than three of
either draws the price guide's image, as before. `tests/og.test.ts`.

## 2026-11-20: A Santa hat on the logo and lights under the header

**Owner, 2026-11-20:** "change the logo for all of our websites so that it's Christmas themed now. Put a Santa hat on top
of the logos … and add some decorations here and there, like some Christmas lights … and yeah, Santa Claus." The owner
asked for hats and lights by name, so they come back after the 2026-11-08 tone-down, kept to the header.

- The logo mark wears a Santa hat (class `xmas-cap` on its wrapper), a string of lights hangs under the sticky header
  (`xmas-garland`), and the home page's gift-guide line, where there is one, gets a small Santa. All of it is the
  `xmas-logo` block in `globals.css`, the same block on every Compare site (RiftCompare's DECISIONS has the history).
- CSS only: three inline SVG data URIs (~2.5 KB of stylesheet), no request, no script, no animation. Every piece is
  `position: absolute` and `pointer-events: none`: no layout shift, no tap caught, nothing in the server HTML changes
  but two class names, so titles, metadata and structured data are untouched. Favicons and share images are unchanged.
- Off switch: `CHRISTMAS_FESTIVE_LAYER` (`lib/season.ts`, the `data-xmas-layer` attribute on `<html>`); the Christmas window
  also ends it on 27 December by itself. Remove after New Year: delete the block and the two classes.

## 2026-11-20: /movers sells, not just ranks (buy-clicks boardroom, move 2)

Reddit link posts land on `/movers`, and Reddit visitors almost never clicked buy (0.7–3% against 12–23% from Google).
The boardroom decided to make every snapshot and Hot 100 page buyable (target 8%+, read 27 Nov and 4 Dec).

- **"Shop the top risers"** (`MoversBuy.tsx` `RisersShop`) under the h1: the week's top three risers, each with its
  cheapest in-stock store price now in the visitor's market (`CardLite.low`, what the tiles show; TCGplayer's market
  price, labelled, where no store has it) and a Buy button. The row is a `CardQuickLink`, so it opens the quick view.
- **Every panel row** (`MoverList buy`) shows that same price in place of the TCGplayer figure, then the move, then a
  Buy pill under it, inside the row's existing quick-view link (under the price, never beside it, so names keep their
  width on a 390px phone).
- The catalogue the page already loaded, no new read; the page's cache is unchanged; the display-only last price is not
  read. No deploy marker: it rides the weekly release.

## 2026-11-20 — buy_click stays at 16 properties or fewer

Vercel Web Analytics silently drops a custom event with more than 16 properties (measured on riftcompare.com on 20 Nov: 9 to 16
arrived, 17 to 19 never did; Rift's card-row buy_click carried 19 to 21 from 18 Nov and went uncounted). OP Compare's buy_click has at
most 15 (buyClickProps' 11 and the four A/B arms), so none was lost here. `forVercel` (lib/buy-click.ts) now caps what is sent at 16,
the click's own facts first and the arms last, and `tests/vercel-props.test.ts` fails if a fully loaded buy_click passes 16. A new A/B
arm folds into an existing key instead of adding one.

## 2026-11-20: Store pages back in the sitemap (reverses SEO-4)

- SEO-4 (2026-11-10) took `/stores/<store>` out of the sitemap on the guess that nobody searches a shop's page on a
  comparison site. Search Console says otherwise: over 27 Oct to 16 Nov, 284 store pages earned 3,364 Google impressions
  while unlisted, the most of any OP template, ahead of card pages (3,274), at position 13.2. People search the shop's name.
- `SITEMAP_STORE_PAGES = true` (`lib/sitemap-core.ts`) lists each store with 10 or more products in stock, as before SEO-4.
  Listing them gives Google a lastmod and a crawl path for the pages it already ranks. Search Recovery plan, 20 Nov
  (code red boardroom); measured by the TCGEmpire maintenance task `gsc-pagetypes`. Read again ~9 Dec.
emblem is a token: rarity T, or a letter number such as E1. Only those are left out now; a card with a plain number stays.

## 2026-11-20 — Black Friday pages: products furthest under their own 30-day price, with a buy button on every line

Code red plan (20 Nov), Cyber Week buy sprint: the season's pages lead with a list a shopper can act on. `lib/real-drops.ts`: a product
is listed only when its cheapest in-stock price today is 10% or more under the median of its OWN recorded daily prices over the
last 30 days (today left out), with 14+ recorded days, wrong-listing days (under half the median) left out, no claim when the
records swing more than 2x, no placeholder prices (9999.99), and a typical price of 20.00 or more. Each line carries the
cheapest store's buy button (its own link, `offerLink`) and a tagged eBay search, surface `bf_drops`. It replaces the
"Under their own 30-day typical price" list on the same pages (same idea, no buy button, fewer guards). Copy says "under its
30-day typical" and "lowest since <date>", never "was", "dropped" or "ever" (BANNED_COPY). Read 3 Dec: `bf-drops` buy clicks
28 Nov to 1 Dec against the 4 days before. OP shows the US list (the page reads nothing about the visitor), from the 120 in-stock sealed products most stores carry, their daily lows read from the history bucket files the charts use (`getHistories`). The same file ships on Dex, Rift and MTG.

## 2026-11-19 — Black Friday strip on sealed pages

The owner's board (19 Nov): ride Black Friday on the pages we already have, no new URLs. `/sealed/<slug>` shows one short card
under the product's price summary, through 1 Dec (`lib/bf-strip.ts`, `lib/bf-strip-sealed.ts`, `BlackFridayStrip.tsx`, labelled
by `saleStrip`: Black Friday, then Cyber Monday), in the visitor's market: the cheapest open store or TCGplayer row and where (never
eBay, which keeps its pinned row), its postage only where the row or the store's own page states it (`lib/stores.ts`; nothing is
guessed, so most rows show none), when that price was read, the pre-order date, and where today's price sits against the product's
own history in that market (`visitorHistory`). The cue needs 14 priced days in the last 90; it says "Lowest price in 90 days" only
when the history reaches back 90 days, otherwise "Lowest price since <first day>"; a price that never moved says "Same price since
<first day>"; above the low it gives the window's real low and its day. A day under half the window's median is a wrong listing and
never the low, and a window whose prices (or today's against them) differ by more than 2x gets no cue. No new read, no eBay call;
the quick view and the phone strip ad are untouched. Same strip on DexCompare, MTG Compare and RiftCompare. Judge on buy clicks per
sealed-page view, 24 Nov to 1 Dec against 10 to 17 Nov.

Amended 2026-11-21 (partner terms): TCGplayer's commission rises with a calendar month's sales, so Cyber Weekend sales through us
also lift the month's rate. The strip gains ONE link, on its own line under the facts: an "Ad"-labelled, tagged TCGplayer search
for the product ("See Black Friday prices on TCGplayer", `data-surface="bf_strip"`). It claims no price and no deal, ranks nothing,
and never takes the cheapest badge; the board below stays sorted by price. Counted in the 3 Dec Cyber Week read. When TCGplayer's
own Cyber Weekend landing page is available it replaces the search.


## 2026-11-21: A Cyber Weekend sign-up under the real drops (owned audience)

The Black Friday and Cyber Monday pages carry one sign-up directly under the real-drops block: the weekly drops email (KeepUpStrip,
placement `black-friday`, email only because the Discord box sits lower on the page) on the sister-alert sites, a free-account
prompt on the account sites. The weekly email has its own Black Friday (27 Nov) and Cyber Monday (30 Nov) editions on RiftCompare's
service (TCGEmpire DECISIONS, same day), so a sign-up before 26 Nov gets the Black Friday one. Inline, never a pop-up; real drops only.

## 2026-11-22: Bot rules never untag a real person

The owner (22 Nov): "make sure that there are literally zero false negatives when you filter bots, and false positives are okay."
A buy link sent untagged to a real person is a lost sale; a bot sent tagged costs nothing we can see. `lib/bot-click.ts` had
untagged anything with no Accept-Language, no Sec-Fetch-Mode, or a Sec-Fetch-Site of "none" or "cross-site". Real people
send all of those: iOS before 16.4 and some in-app browsers send no Sec-Fetch-*, and a link opened from Discord, an email, a
pasted URL or a translate proxy is "none" or "cross-site". "yandex" and "baidu" also matched real browsers' UAs (YaBrowser
builds, baiduboxapp). Now `looksLikeBot` (the one thing that untags) is only an empty User-Agent or a self-named crawler or
script; the header checks moved to `suspectClick`, which at most leaves a click out of the server-side click log, never the tag.
The 10-14 Nov crawler with full browser headers will reach the networks tagged again: accepted by the owner's rule.

## 2026-11-22 — A One Piece giveaway, entered by email, run by RiftCompare

Owner, 2026-11-22: a giveaway on five sites (Rift, Dex, MTG, YGO, OP), one OP-18 booster pack under A$20 here, closing
14 Dec 23:59 Sydney and drawn on 15 Dec, then a new round every two months; featured on the home page.

- RiftCompare runs every giveaway (points, the drand draw, the winner's claim and the owner's notice). This site holds no
  entry: `/giveaway` and the home banner (`components/giveaway/`) post to `https://riftcompare.com/api/sister-giveaway`
  and read its `/api/giveaway/leaderboard?site=op`.
- OP Compare's accounts are its own, not RiftCompare's, so an entrant confirms an email address instead: RiftCompare
  mails a one-time link back to `/giveaway#c=…`, trades it for a RiftCompare session token kept in this browser's
  localStorage (`op_giveaway_v1`) and nothing else. No address is stored here and no mail key is used here.
- Points as on Rift: enter 10, bonus 40 (free with one press, so no purchase is ever needed; RiftCompare Premium gets it
  automatically), +5 per Sydney day checked in, +25 a confirmed friend (+100 a star friend), at most ten friends.
- `src/lib/giveaway.ts` must match RiftCompare's `GIVEAWAYS` entry with key `op-op18-2026-12`.

## 2026-11-23: "Share this deal with your group chat" on the product page

`components/DropShare.tsx` (ported from DexCompare) sits under the sealed page's header: the phone's share sheet, else one line copied with
the cheapest in-stock STORE price in the visitor's market (`dropText` in `lib/share-link.ts`, written on the server for the visitor's country: never eBay, TCGplayer or Amazon, never
converted, "Pre-order: " when that offer is one) and this page's link tagged `utm_source=share&utm_medium=drop`. A separate component,
so ShareButton's share-for-a-deal A/B test is untouched; event `share { medium: "drop" }`.

**Why.** On 22 Nov a CA$89.99 Delta Reign ETB pre-order at Cardboard Hero took ten referral orders in 41 minutes, almost none through
a click we tracked: the store link had been pasted into a restock chat. People share drops anyway; this makes the link they paste ours.
Owner, 2026-11-23: "apply all these learnings to all the other sites". Read `share` medium `drop` and `share_visit` a week after release.

## 2026-11-23: A real profile page, and sign-in slides on /login (no self-opening slider)

**Decision.** `/profile` gets a header band (avatar, name, email, a Free/Plus/Premium chip, sign out) and four tiles, each a door to
what the account holds: Dashboard, Watching (the count, one bounded `watchedCardIds` read), Binder, and the giveaway while it is
open (Membership otherwise). The setup checklist and Account & security stay below. `/login` puts the sign-in slides
(`components/account/LoginSlides.tsx`: watchlist, binder, the Deal Finder's top three, no password) beside the buttons; on phones
they sit under them. They sell the free account only: no price, no Premium. Event `signin_prompt` {surface: "login", step: "view"}.

**Why.** Owner, 2026-11-22: "Can we significantly uplift the profile pages and the sign in and login incentive for all our other
websites". DexCompare, MTG Compare, YGO Compare and TCG Prices also got a corner card, the visit's one self-opening prompt. OP Compare
did NOT: the owner's 2026-11-03 rule here ("get rid of all the sliders regarding the premium and the signups. People can do it if
they want to") still stands, and the home page's one promo banner is the giveaway's (ops/product-ux/page-budget.md). Revisit only if
the owner asks for a prompt on OP Compare.

## 2026-11-23: Hub intros are three lines and "Read more" on a phone

Owner: the pages past the home page should feel as good as the home page ("the database pages, the filters, the guides
… and hubs"). The page budget's rule 6 is the page's own content on a phone's first screen. On a 390px phone the hub intro
(`HubIntro`, two or three paragraphs under the h1 on 16 pages) put the first product of `/sealed` about 1,150 px down and the
first set of `/sets` under two screens of text. Now, below 640px, the intro shows its first three lines faded out and a "Read
more" that opens it; `/sealed`'s first product is about 580 px down.

CSS only (`globals.css` `.hub-intro`, a checkbox and `:has()`): every paragraph is in the HTML at every width, there is no
script, and from 640px up, or in a browser without `:has()`, the intro shows whole as before. The intro stays directly under
the h1, its links and words unchanged. `tests/hub-intros-catalogue.test.ts` pins it. Rides the weekly release.

## 2026-11-23: The stores page folds and the home page's guides are one row on a phone

Second pass on the pages past the hero (owner, 23 Nov). On a 390px phone `/stores` was 20,000 px (the US table alone has 151
stores) and its table scrolled sideways; the home page's six guide cards stacked to about 2,000 px.

- `/stores`: each country's table shows its twelve biggest stores (it is already sorted by listings matched) and a "Show all"
  control opens the rest. CSS only (`.store-fold`, a checkbox and `:has()`): every row is in the server HTML and a browser
  without `:has()` shows them all. On a phone the table drops its 520px minimum and the store's domain, so all three
  columns fit. 6,100 px.
- Home: `HomeGuides` is one sideways row below `sm`, the grid above. Same six links and images.

No URL, title, heading, prompt, banner or ad changed.

## 2026-11-23: A header dropdown's label is a link

Owner, 2026-11-23: "every time I click on the drop downs, I expect it to be a link and … take me somewhere … when I click on
one of the drop downs, it doesn't do anything. It just drops it down." Each label of `HeaderMegaMenu.tsx` is now a `<Link>` to `HeaderMenu.href`: Singles to `/browse`, Sealed to `/sealed`, Market to `/market`. Hover still opens the panel after the same
intent delay; the chevron beside the label is now the button that toggles it (click, tap, Enter, Space, ArrowDown), with
`aria-expanded` and its own label. The panels stay in the server HTML. `tests/header-menus.test.ts` pins that each `href` is a NAV_GROUPS page.

## Store pages win only their own name; Leader titles lead with the colour — 2026-11-23

Search Console (run 45220148893, 28 days to 21 Nov; `gsc-report.ts` now lists the queries behind each
fix-list page): the zero-click pages on Google's first page were `/stores/justcardstuff` (443 of 574
impressions for "just card stuff"), `/stores/finalboss` ("the final boss collectables") and
`/stores/spellroo` ("spellroo"): navigational searches for the shop itself, which the shop's own site
answers. No title wins those, so the store pages are left as they are. `/singles` and `/gallery` show
for "opcompare". The real gap was `/leaders/monkey-d-luffy-op18-022` (811 impressions, 4.6% CTR):
its searches name the Leader by colour ("green luffy leader op18", "green luffy op18 deck"), and the
title did not. Every Leader title now starts with its colour ("Green Monkey.D.Luffy OP18-022 Leader —
Prices, Printings & Cards"). "Deck" stays out of it: the guide owns "<leader> deck" (2026-10-27).

## 2026-11-24: Set pages take RiftCompare's set template

The SEO read of 21 Nov (`seo/rift-op-drop-2026-11-21.md`): OP set pages sit at about position 38 on Google, Rift's at about
10 on the same kind of query ("<set> card list"). Rift's set page puts the grid a list searcher came for straight under the
hero and the data-written read-out under the grid; ours put an eBay panel, the sealed tiles and the price guide first and the
grid last, with the set's own prose folded behind "More about". `/sets/[slug]` now runs, top to bottom: hero (with a gallery
link), stat tiles, the filterable grid, "About <code> <set> prices" (the narrative and the set's TCGplayer value, open),
the price guide, "How to read <code> prices" (method, plus the set's dearest and cheapest priced printing and the rarity that
fills its top ten: `setGuideFacts` in `lib/set-price-guide.ts`), sealed, guides, "Other One Piece sets" (internal links to
every released set with cards), and only then the eBay panel and the ad block. A released set's title leads with the count
("OP13 Carrying On His Will Card List: All 177 Cards + Prices") when it fits 60 characters, else the old title; spoiler titles
are unchanged. A CollectionPage JSON-LD joins the breadcrumb. URLs, canonicals, noindex rules and the H1 are unchanged.
`tests/set-template.test.ts` pins the order. Read on 2 Dec and judge 8 Dec against the set pages' position.

## Black Friday page: one deal list, deals above the fold (owner's review, 2026-11-24)

The owner reviewed DexCompare's Black Friday page and asked for the changes "urgently" on every site: deals above the fold with a
one-line intro, one list with a toggle, a discount badge on every row, filters and sort, sticky section chips, per-row freshness, a
sparkline, plain labels, one affiliate disclosure, aligned rows, the store button primary and eBay a text link, bigger thumbnails,
one slim alerts bar, phone rows with 44px targets, and click and scroll tracking per section.

- The page's two US lists ("furthest under their own 30-day price", `RealDrops`, and the "under TCGplayer market" table) are ONE
  list (`lib/sale-deals.ts`, `lib/sale-deals-data.ts`, `components/SaleDeals.tsx`). Each row carries one offer, the cheapest store
  or TCGplayer listing a shopper can order now (never eBay), and both discounts are measured against that price; the toggle
  ("Biggest price drops" / "Under TCGplayer") picks the basis that badges and ranks. The struck price is that basis's reference,
  labelled for screen readers, never "was".
- A row read more than 12 hours ago says so in amber (the offer's own `updatedAt`). Store shipping is not read, so every row says
  "Shipping at checkout" and no delivered price is claimed.
- Section chips stick under the header at its measured height (two rows below xl). Buy clicks keep the beacon's data-* attributes
  with surface `bf_list`; GA gets `bf_section` once per section seen (scroll depth) and `bf_filter` per filter used.

## 2026-11-24: The owner's UX review, ported from DexCompare (no interrupting cards, fresh prices, sort, typo search, stores first)

The owner reviewed DexCompare on desktop (AU) on 23 Nov and asked for the fixes site-wide, urgently (CompareEmpire #351-#353).
OP Compare already had sort and filters on /sealed, a "Did you mean" in the search box, per-row "updated" times and a phone clamp
on hub intros; this entry is what fitted and was missing here.

- **No interrupting cards (P0 1).** `lib/visitor-busy.ts`: nothing opens on its own while a dialog is open, a text field has focus
  or a key was pressed in the last 5 s. `lib/prompt-slot.ts`: ONE self-opening card a visit (sessionStorage). The rating card
  asks both. The floating "Still comparing?" eBay/TCGplayer card (`ReturnNudge`, A/B since 2026-11-18) is unmounted: an ad that
  covers content. The cart stays off.
- **Fresh prices (P0 2).** GitHub started the 07:07 and 19:07 imports up to 8 hours late (19 hours between snapshots on 22-23
  Nov). `price-freshness.yml` reads `snapshot/meta.json` every two hours, starts Import prices itself once the snapshot is 11
  hours old (alerts "none"; never while an import or the eBay pass is queued or running) and fails red at 13 hours, so GitHub
  emails the owner. The watchdog's snapshot check is amber at 12 hours and red at 16 (was 30 and 46).
- **Sort (P0 3).** /sealed adds "Price per pack" and "Most under TCGplayer market" (outside the US the market price is converted
  at the indicative rate for ORDERING only, never shown converted). Set, type, price band and stock filters were already there;
  OP sells English product only, so there is no language filter, and no era.
- **Typo-tolerant search (P0 5).** /browse answers a search that finds no card with the nearest real name (`suggestNames`) and
  says "Showing results for …"; nothing at all shows the most valuable cards. Sealed matching (the box and /sealed) takes BB, SD,
  DP, PB and one-edit typos (`sealedNameMatches`). GA4 gets `search_zero`, `search_fixed` or `search_results` per results page
  (normalised words only).
- **Less above the title (P0 6).** The Black Friday / Cyber Monday line closes with ✕ for 7 days.
- **Stores first (P1 10).** The price board lists the stores, cheapest first, then eBay and TCGplayer (the cheaper first) under a
  "Marketplaces · Ad" line, with the search rows below them. This reverses the pinned-at-top order of 2026-11-17 on the board only;
  the quick view keeps its order. The truly cheapest row keeps its Cheapest mark wherever it sits. Click guard: eBay and TCGplayer
  board clicks per 100 product views at release + 2 days; tell the owner if either falls more than 40%.
- **One action per row (P1 11):** the store thumbs are hidden on phones. The sale pages' badges, list and
  filters are the Black Friday entry's (#255). **Jump links (P1 13)** on sealed and card pages
  (Prices, History, Questions, and Printings on a card), and the sealed page's history moved up under the prices. **Intros (P1 14)**
  are two lines and "How it works" at every width (the whole text stays in the HTML). **Images (P1 15):** one retry after 1.5 s,
  then the site mark (`ImageRescue`). **Accessibility (P2 20-21):** a visible focus ring everywhere, a title on the watchlist icon.
- **Not done here, and why:** delivered price by default (P1 9: the board has no price + shipping mode to switch on; postage is a
  line on each row); the Deals menu (P2 16: OP's has two seasonal entries, not nine); visual set index (P2 17: set pages changed in
  #253 the same day). Rides the same release as the Black Friday page work (#255), so it costs no extra build.

## 2026-11-24: Cardboard Hero's code COMPEMP5 is the first store partner code

Cardboard Hero (CA, GoAffPro affiliate since 13 Nov) issued COMPEMP5 (5% off the order, not on items already
discounted) by email on 24 Nov, linked to our affiliate account, so an order with it is credited to us even when
the ref parameter is lost on a phone or app handoff. It is the first entry in `STORE_PARTNER_DEALS`, shown by
`StoreCodeChip` beside Cardboard Hero's rows and never applied to a price or a sort. The store kept the rate at 2%
(every affiliate gets the same) and that is fine: we already earn from it, and we don't push for more.

## Display ads: a guides-only test — 2026-11-24

The owner asked to reconsider display ads (report: /mnt/project-files/strategy/display-ads-2026-11-24.html). The guide-article
slot from "Display ads on guides and explainers only" (2026-11-19) becomes a 50/50 test: once the unit is configured, half of
visitors (coin in localStorage `oc_gad`) get the real unit and half keep the house promo, nobody before 2 Dec 2026 (the A/B
freeze) or ad-free. Events `gad_seen` and `gad_buy` {arm}, once a visit. The old kill rule (RPM under A$4) becomes a net rule:
keep the unit only if ad money per 1,000 guide views beats the buy clicks it costs, and guide pages do not get slower. About 93%
of OP's desktop views were bots in late November, so the unit stays on guides until those stop reaching ad pages (AdSense
invalid-traffic risk).

## 2026-11-25 — Fiverr usability review, ported from TCG Prices

A paid tester's think-aloud on TCG Prices (tcgcompare DECISIONS.md, 2026-11-25) asked whether we compare every store or only the
ones that pay us. Under the price table the product page now says "Every store we track is listed, whether it pays us or not, in
price order" with a link to /methodology, and the group-chat share button reads "Share deal" (its full wording stays as the
button's accessible name): the tester found the page's buttons too wordy. Cart and watch wording wait for their A/B verdicts.

## 2026-11-26: The header's string of Christmas lights is removed (owner)

Owner, 2026-11-26: "I don't really like the Christmas lights on the very top." The string of lights hanging under the header
(2026-11-20) is removed on every Compare site: the `.xmas-garland::after` rule is gone from the `xmas-logo` block in `globals.css`
and the class is off the header. The Santa hat on the logo stays, and nothing else of the Christmas layer changes.

## 2026-11-25: The home banners mid-page, and a TCGplayer column in the empty right side of a very wide window (owner)

The owner, 2026-11-25, on a desktop: "Why are the display ads at the very bottom of the site? … there's so much space on the left and the
right side of the website." (YGO Compare #267, DexCompare #367, MTG Compare #276.)

- **Home page:** the eBay and TCGplayer banner pair moves from the very foot of the page to right after Today's Top Deals (popular
  cards, sealed links and deals first), before the price guide callout, the sections, the guides and the FAQ. Never under the hero.
- **Gutter column** (`components/GutterAds.tsx`, `.gutter-ads` in globals.css): OP Compare's left side is the menu, and it is a LIGHT
  site (the ad-intensity test's control), so it takes ONE labelled TCGplayer column in the right-hand gutter, from 1880px wide (the
  first width with room right of the menu and the 1400px page). Sized to that gutter, at most 180px, 14px clear of the page and the
  window; absolute in the layout's content wrapper with a sticky card under the header, so it never covers the header, the footer or the
  page, and never takes width from it. Browser only (CLS 0), the same /api/chase answer the banners read, labelled Ad, tagged
  `tcgplayer_gutter`, ad-free for Plus and Premium, never Amazon. Its tiles start after the banner's four. Reverses "the side rails are
  gone" (2026-11-13) on the owner's word.
- **Read:** tcgplayer_gutter clicks per 100 desktop visitors; if desktop store buy clicks per visitor fall 10%, the column goes.

## 2026-11-26: The phone's home page, tidied (one path: the headline, a row of trending cards, the popular cards)

**Owner, 2026-11-26:** "we should still tidy up the landing page for our sites a little bit, because I think there's just too
much going on, especially for mobile phone."

**Measured at 390px before:** 11,437px tall. Above the first card: the sale strip, the creators pill, the gift pill, the headline,
the buy phrase and five lines of sub-text, "Shopping from" and six market chips, six trending chips in three rows, a line of
counts, a link to the database and the giveaway card. The first card began on the second screen, and the page then ran through
three deal lists, the price guide callout, four "how it works" steps, twelve sets, six colours, a guides row, four paragraphs
about the site and a second guides card.

**Now, below 640px only:** the headline, the trending cards as ONE sideways row of chips, then the popular cards (on the first
screen), the giveaway, the sealed links as one sideways row, Today's Top Deals (savings and price drops), the ad block, six sets,
the account card, the folded questions and the guides card. 7,113px. Hidden on a phone: the creators and gift pills while the sale
strip is showing (one promo a page; closing the strip brings them back), the buy phrase and sub-line, the hero's market chips (the
header's flag chooser is on the same screen), the counts and the database link (the header's Database link), the shelves' notes,
the third deal list (7-day climbs), the price guide callout (the bottom bar's Prices), the four steps, the sets after the sixth
and the colour tiles (both behind "Every set, starter deck and promo"), the guides row (the guides card below lists the same
posts) and the four paragraphs above the questions. The hero band loses its 30vh minimum. The giveaway moves under the popular
cards by `order`, on a phone only. The header's Log in, Sign up and menu, and the account card, are untouched.

**Unchanged:** the HTML is the same at every width, so a crawler, find-in-page and a desktop see every block; no URL, title,
heading or JSON-LD changes; no ad, partner strip or "Compare other TCGs" block is touched. CSS only, in one block in `globals.css`
("The phone's home page, tidied", above the last reduced-motion block, which must stay last); the hooks are `hero-sub`,
`hero-ways`, `hero-meta`, `home-flow`, `home-give`, `home-shelf`, `home-sealed`, `shelf-note`, `deals-cols`, `home-sets`,
`home-colours`, `home-about`. `tests/home.test.ts` pins the page wrapper's class list, so it now names `home-flow`.

**Read:** phone bounce (non-Reddit) and buy clickers per 100 on the home page, the week after release against the week before.

## 2026-11-26: Sealed product is findable from every search box (owner: "you can't search any sealed products")

The owner could not find sealed product by searching. Three causes: the sealed matcher read only the product's name, and no
name carries its set code, so "OP13", "op-13 booster box" or "EB02" found nothing; the header box filled its rows with up to
ten cards before any sealed row, so a set code (which matches ten cards) pushed every sealed row out; and Enter opened
/browse, which listed cards only and said "Nothing matches" for "booster box".

Now `searchSealed` (lib/sealed-query.ts) matches the name, kind, set code and set name, with set codes joined however they
are typed ("op 13" = "OP-13" = "op13", "op1" = "op01") and no typo tolerance on a word with digits (OP13 is never OP12).
Box before case before pack, newest set first, tournament promo packs last unless the words ask for them. The header box
always keeps up to three sealed rows (five, listed first, when the words ask for sealed: box, deck, case, BB…); /browse shows
the sealed matches above the cards (a grid of eight when the words ask for sealed or no card matches, three compact rows for
a card search such as "luffy", so its cards stay on the first screen), with "See all N sealed" to /sealed?q=. /sealed's
own keyword box uses the same matcher. The card list's Set facet opens by default with a "Find a set" box (RiftCompare's).
`tests/sealed-search.test.ts`.

## 2026-11-26: Iconic Trading Cards (UK), on the owner's request

Iconic Trading Cards (iconic-tcg.com, Ware; Iconic Trading Cards Limited, Co. 17300570) asked to be listed on
DexCompare on 2026-11-21. Vetted on 2026-11-23 (company, returns and delivery pages, GBP, Trustpilot claimed, prices at
market). Its robots.txt disallowed `/collections/*/*` for every agent, so we asked; the owner added
`Allow: /collections/*/products.json` under `User-agent: *` and named its sealed collections. We read only
`one-piece` (sealed only, English and Japanese), `sealedOnly: true`; Japanese listings are never matched. Listed on
DexCompare and MTG Compare the same day.

## 2026-11-26 — EU store sweep: 89 eurozone shops

Owner, 2026-11-26: "we need a much bigger European scene … we need all those stores in". The candidates were 213 eurozone
Shopify shops with One Piece collections that OP Compare did not list (`research/eu-candidate-bases-2026-11-26.txt`, from
the sister sites' registries and the Riftbound retailer directory). `scripts/probe-stores.ts` ran them on a GitHub runner
(`probe-stores-eu.yml`) against the catalogue snapshot; the 89 with 3+ products matched IN STOCK were added as country EU
(Japanese, Chinese and accessory collections left out; nerdbank.de left out as spielewelt.de's mirror), each with an
"unmeasured" line in `shipping-rates.json` until the next postage snapshot. The matcher is unchanged.

## 2026-11-26: eBay calls go to what visitors click to buy, and the pass stops spending the day for its own sake

Owner: "DexCompare used 2,390 of 2,500 eBay calls in a day and OP Compare used 2,310, 4,700 of the 5,000 daily allowance between
them. Add caching and prioritise calls to products with the most buy clicks and earnings, so the allowance does not run out on the
top products." The run of 25 Nov: 925 pairs were due (958 modelled calls), and the pass spent 2,220. The other ~1,260 were the
top-up (`fillPairs`, 2026-10-09: "use up all the API creds"), which refreshed rows that were still valid (rows live 72 hours):
the US had 5 pairs due and searched 1,074.

- **The top-up now refreshes only products visitors clicked to buy, only a pair a day or more old, at most 200 calls**
  (`TOPUP_MIN_AGE_HOURS`, `TOPUP_MAX_CALLS`). This reverses 2026-10-09's "spend the whole day": the keyset is shared with
  DexCompare and the two were using 94% of it.
- **Buy clicks first.** OP Compare sent no per-product buy event, so RiftCompare's /api/demand/oc had no clicks for it
  (`data/demand.json` `clicks` was empty). `ConsentGatedAnalytics` now sends `buy_product { product, region }` beside
  `buy_click` (DexCompare's event; `buyProductKey`: the link's data-card, else the card or sealed page), and the pass reads
  `data/demand.json`'s clicks (28 days + 2 × the last 7). A clicked product is hot (PH / S1, every 48 h), and inside every tier
  the pairs that earn most (clicks × price, `earnScore`) go first, ahead of the views-based demand order. Until clicks
  accumulate the order is the old one.
- **The empty-search cache.** A pair whose last completed search found no listing (`EbayCheck.matched = false`) is not searched
  again for a week (`UNMATCHED_INTERVAL_HOURS` 168) unless the product has buy clicks. On 25 Nov, 1,138 of 2,220 searches
  matched nothing.
- Unchanged: the US$20 floor, sealed before singles, DAILY_CALL_CAP 2,500, the 300 reserve, the shares and US first.

Expected: about 950-1,150 calls a day instead of 2,220 (the due pairs, fewer once the cache holds, plus up to 200 top-up).
Read the run log's "top-up" and "buy clicks" lines from 27 Nov.

## 2026-11-27 — Empire design system v1 on OP Compare (CSS only)

A visitor on a sister site asked us to hire a designer "so it wasn't giving claudeslop". RiftCompare took the shared
standard first (TCGEmpire #699, `rift-ds`); OP Compare runs Rift's hero, so it gets the same pass as an `op-ds` block in
`globals.css`, placed before the last reduced-motion block (tests/design-system.test.ts keeps that one last). The hero is a
masthead, left-aligned from 640px (centred on phones); the creators link is a plain bordered link (no gradient pill, no
pinging dot); the search has a firm 1.5px edge and the brand focus ring; 10px radius on cards, inputs, buttons and the
market picker, 6px on chips; the giveaway card and trophy are flat. The motes canvas (`HeroSparks`, 2026-11-03) is no
longer mounted. No markup, word, order, URL or heading changed; OP red, the Santa hat and the seasonal lines stay. Rules and
the list of tells: the project's design-system/README.md. Never add those tells back.

## 2026-11-27 — Black Friday mode for one day (owner)

Owner, 27 Nov: "for one day, have the site turn into Black Friday mode … advertising way more about products and links". For
Black Friday in every time zone (00:00 UTC 27 Nov to 10:00 UTC 28 Nov, `lib/bf-mode.ts`) the promo line under the header becomes
one bold Black Friday bar: the Black Friday deals page, and a labelled TCGplayer sale link (subId tcgplayer, page bf-mode). Same
place as the line, in the server HTML, never a pop-up, fixed or floating; ✕ hides it for the visit. The browser re-reads the
clock, so a cached page reverts on time with no build; the files can go after Cyber Monday.

## 2026-11-27 — Empire design language v2, "Ledger"

The owner (2026-11-27) asked for a rework so the sites look state of the art and expert-designed, not vibe-coded. v1 (`op-ds`)
took the template tells off. v2 (`empire-v2`, right after `op-ds` in `globals.css`, before the final reduced-motion block; the
project's design-system/README.md) gives the look a point of view, a price ledger:
- Geist is now the one family for words and headings, and Geist Mono for figures. Both are bundled through next/font/local, so the
  weekly build fetches no font. They replace Google-served Inter, JetBrains Mono and Archivo, whose variable names are kept.
- Dark surfaces and the slate text ramp are neutral greys (the navy cast is gone), still 4.5:1 on every surface
  (`tests/theme.test.ts`). OP red stays the one accent.
- Sealed photos sit on one inset paper plate, table heads are mono and uppercase, and nothing blurs or rises in on scroll.
- Buy buttons keep their fill, and the light palette is unchanged.
CSS, fonts and the two tests' pins only: no word, order, URL, heading or ranking changed.

## 2026-11-27 — Penny, the mascot who suggests a first search

Owner, 27 Nov: "cute little things that are smiling, welcoming, inviting … a little mascot saying, hey, search this term
here … people really like being told what to do". Penny, a smiling ginger cat who waves (our own flat SVG, no game or
character art), sits under the home page's search with "New here? Search your first item. Try one of these:" and three
example searches for this game. A tap types the example into the search box and runs it (a plain GET form is sent).
`components/MascotGuide.tsx` is the same file on every card site; only the examples differ.

- Inline in the hero, server-rendered, no layout shift. Never a pop-up, an overlay or a second prompt (one prompt per visit).
- One short wave on load and on hover, none under reduced motion. Neutral bubble that reads on dark and light.
- The h1, title, meta, URLs and order of the page are unchanged; the hero gains one line of text and three buttons.

## 2026-11-27 — Black Friday mode runs to the end of TCGplayer's sale (owner)

The owner asked the same day for "a lot more effort this weekend into Black Friday and Cyber Monday … capture this
opportunity with TCG Player", so the bar (`lib/bf-mode.ts`, `BfModeBar`) no longer stops at 10:00 UTC on 28 Nov: it runs
until 04:00 UTC on 1 Dec, when TCGplayer's sale ends (11PM 30 Nov New York). Its label follows the weekend (Black Friday,
Cyber Weekend from 28 Nov 10:00 UTC, Cyber Monday from 30 Nov 05:00 UTC), and on Cyber Monday it links the Cyber Monday page.
Same place, same ✕, no pop-up; it still switches itself off with no build. Delete the files after the sale.

## 2026-11-27 — "Sale: 10% store credit" on the TCGplayer row while its sale runs (owner)

The first hourly read of Black Friday (27 Nov, 00:00 to 12:00 UTC) had buy clickers up 48% across the card sites, but TCGplayer
was only 9 to 20% of them, and the owner asked to "capture this opportunity with TCG Player". So TCGplayer's own row in every
product price table carries a small chip saying what its sale is (`TcgSaleChip`, 9AM 27 Nov to 11PM 30 Nov New York time,
`lib/bf-mode.ts`). It is drawn only in the browser after the clock is read, so cached HTML never shows it outside the sale. It
ranks nothing and marks no row the cheapest. Delete it with the bar after the sale.

## 2026-11-27: A 3-day Premium pass, emailed to free accounts

Owner, 27 Nov: email the registered accounts that aren't Premium, in batches per site, with Premium's features laid out
clearly, and give them a 3-day pass. RiftCompare sends it for the shared-Premium sites; OP Compare has its own accounts, so
it sends its own, script-side like every OP email (`scripts/premium-gift-pass.ts`, dispatch-only `email-premium-pass.yml`,
dry run by default, 60 a batch, 90 at most).

- **The email is the pass:** just before each send the account gets 3 days of Premium (`premiumUntil` extend-only, tier set
  only when no period was active) and Counter `gp3:<id>`, in one transaction; a refused send is put back as it was. This is a
  new, named writer of `premiumUntil` (CLAUDE.md, Plus & Premium).
- **Who:** non-paying, non-admin accounts with a verified address (emailed link or Google), not opted out of this email or of
  alert email (`AlertMute`), not welcomed in the last 72 hours, newest first, never twice.
- **Opt-out:** the address signed with a key derived from `EMAIL_LINK_SECRET` (its own label), so no token table; the page only
  asks on GET (link scanners) and opts out on POST (button or RFC 8058 one-click), stored as Counter `gp3-optout:<email>`.
  Read at request time only through `lib/premium-gift-pass-access.ts` (per-user exception list), which never sends.
- **Fits the Premium tests:** sends stop 1 Dec 2026 12:00 UTC by a hard constant; a pass holder may still check out while the
  pass is their only Premium.
- The opt-out route ships with the next release (Monday), so the first batch is sent after it, inside the window.

## 2026-11-27 — TCGplayer's sale card, once a visit, to the end of its sale (owner)

The owner asked for "a pop-up on every single website" for TCGplayer's Cyber Weekend sale, naming the 10% store credit and
"some items to get started". `TcgSalePopup.tsx` (drawn by `HolidayStrip.tsx` beside the Black Friday bar) is a small labelled
Ad card in the corner, or a short sheet along the bottom on a phone: no backdrop, nothing blocked, ✕ or Escape closes it for
good. It opens only while the sale runs (`tcgSaleOn`, 14:00 UTC 27 Nov to 04:00 UTC 1 Dec), nine seconds into a page, never
while a text field has focus or a key was pressed in the last five seconds, and only when it can take the visit's one prompt
slot. Its three links are this site's own tagged TCGplayer searches; no eBay and no Amazon (pop-ups are TCGplayer only). It
is off by itself when the sale ends. Not on Compare Empire, KaeYoung or ScentCompare: TCGplayer sells nothing they compare.

## 2026-11-27 — The rating card no longer asks on its own

Owner, 27 Nov: "make sure that users have a good experience … not too many pop-ups … the feedback pop-up on Rift Compare
can be taken down a little because we already have enough feedback". The rate-us corner card never opens by itself any
more (`AUTO_ASK = false`); a "Rate us" link still opens it. During Cyber Weekend the visit's one prompt goes to the sale card.

Released at 22:40 UTC: TCGplayer's sale card, owner asked for urgent releases.

## 2026-11-27 — The phone buy bar test: the paid link in the bar, from 3 Dec (Head of Conversion)

The card page's phone buy bar repeats the market's cheapest row, often a store that pays nothing; across our sites about two of
every three buy clicks go to unpaid stores while eBay earns about A$0.35 a click and TCGplayer about A$0.42 (30 days to 23 Nov).
So, 50/50 in the browser from 3 Dec (`lib/bar-test.ts`, localStorage `bar-test`), phones and card pages only, never the quick view:
"store" keeps today's bar; "paid", where the cheapest row pays nothing, shows the cheapest eBay or TCGplayer row that pays in the
same market (`cheapestPaidRow`, lib/quick-view.ts) at its real price with an "Ad" label. The top buy block and the board are
unchanged; the bar never calls the paid row the cheapest. One event, `bar_test` {k}: "<arm>:seen" once a visit, "<arm>:paid" /
"<arm>:store" on the visit's first click of each kind on a card page. Read 16 Dec: paid clickers per 100 seen visits per arm, and
that store clicks do not fall by more than paid ones rise. OP's only new test; it rides the Monday 30 Nov release and does
nothing before 3 Dec.

## 2026-11-28 — The offer calendar: the sale bar and card keep running after Cyber Weekend

The owner, 28 Nov: the Cyber Weekend bar and TCGplayer's sale card brought a record day of TCGplayer earnings, so "keep the
banners going and the pop-ups going" after the sale. From the end of TCGplayer's sale (`BF_MODE.end`, 04:00 UTC 1 Dec) the same
bar, and on the card sites the same card, carry `lib/offer-calendar.ts`: the season in New York time (Christmas from 1 Dec, last
orders from 14 Dec, after Christmas from 26 Dec, the new year 1-7 Jan, everyday deals the rest of the year), a site's own dated
event when it names one, our own page for each, and only a partner offer its own help pages state as standing (TCGplayer: free US
shipping on Direct orders over $50, help.tcgplayer.com "Buying from TCGplayer Direct", read 28 Nov). Never an invented discount,
code, credit or countdown (`tests/offer-calendar.test.ts`). The card keeps its rules: once a visit, the visit's one prompt slot,
never while typing; after the sale its ✕ keeps it away for 7 days instead of for good. Both re-read the clock in the browser, so the
switch needs no build. Change a partner line only after reading its page again.

## 2026-11-28: The 3-day pass by Gmail BCC

Owner, 27–28 Nov: send the pass by hand from Gmail (BCC) instead of a mail API. OP's batch workflow has no mail key, so
`email-premium-pass.yml` gains `grant_only`: it grants the pass to a batch (same audience, Counter row and window as the
mailed batch) and hands back the addresses and one copy of the email encrypted to a certificate given as an input (the
repository is public: an address never reaches a log or a plain artifact). The BCC copy's unsubscribe link is a reply to
compareempire@gmail.com, since a BCC carries no per-person token.

## 2026-11-28: An unpriced Display, box or case cannot cost less than what it holds

ST-37 and ST-38 got TCGplayer groups this week; their Displays have no market price yet, so `plausibleSealedPrice` let any
price through, and Ninpo Store's "Starter Deck Display ST37 (Inglés)" at EUR 19.95 (one deck) was the ST-37 Display's only
EU row (Guf's ST-20 "Starter Deck Display" at A$29.99 the same). `sealedPriceFloors` (`lib/match.ts`) now floors a product
with no market by the one unit of its set: a Display by its starter deck or double pack, a Display Case by its Display, a
Booster Case by its box (0.75 of the unit's market each), a Booster Box by its pack (3 packs). A unit with no market lends
its own floor (a new case reads its box's). Only where the set has exactly one such product and one unit (the promo set's
several Displays get none), and only refusing: a priced product keeps the 50-300% band. The slack is for pre-release unit
markets that run high (ST-37's deck is US$39.99) and old stock sold at RRP (an Ultra Deck display at A$149.95 against a
US$91 deck stays). On the 28 Nov snapshot it dropped 5 of 40 offers and kept 35. The eBay screen does not read the floor:
an eBay row there already needs a store reference.

## 2026-11-29 — The sale bar and card count their TCGplayer clicks

The Cyber Weekend bar and the TCGplayer sale card linked TCGplayer with plain anchors, which the buy-click tracking never sees, so their clicks were missing from the clicker counts (Rift and OP showed TCGplayer flat while earnings rose). Their links now go through the tracked path (data-retailer), surface `bf_strip` / `bf_popup`, page `sale_bar`. Nothing about the links themselves or the tags changes. Rides the next release.

## 2026-11-29: A ranked sealed row on the front pages again

Merch run (the coordinator, under the owner's standing rule not to ask yes/no on growth or design), partly undoing
"2026-11-17: no sealed shelf on the front pages". That call rested on "singles carry the traffic"; OP's own buy clicks now say
sealed is what buyers act on: 7 days to 28 Nov, Heroines Edition Vol. 2 box 27, Dominance of God box 14 and case 7, Time of
Battle box 12, against 9 for the most-clicked card (data/demand.json). So `HomeSealedShelf` is back on `/` and the five region
homes, smaller (four tiles, not eight) and UNDER the popular cards, which stay first; `HomeSealedLinks` stays under it. The four
are released, priced boxes, cases, displays and premium kinds (never pre-orders or promo packs), ranked by `rankSealed`
(`lib/home-demand.ts`, the shared `lib/home-rank.ts` on `/sealed/<slug>` views and buy clicks). Measured on buy clickers per
home visitor (merch experiment E12, read 3 Dec); if they fall, the row goes again. `tests/home-sealed.test.ts`.

## 2026-11-30: LAST CHANCE on TCGplayer's final day (owner: "make it bright and flashy, very urgent")

Cyber Monday in Sydney (owner, 2026-11-30): "a pop-up on all our websites … last day to get 10% store credit for every TCG player
purchase … moving … last chance, last chance". From 2026-11-29T20:00Z (`BF_MODE.lastChance`) to the sale's end (04:00Z 1 Dec) the
existing TCGplayer card (`TcgSalePopup`) turns into the LAST CHANCE card: a red scrolling "LAST CHANCE" marquee, a flashing border, a
"Sale ends in 31h 05m 09s" countdown that ticks off the real clock and removes the card at zero, and TCGplayer's own two or three
tagged links. The bar's chip flashes LAST CHANCE on the sites that carry the sale link. Facts claimed are only TCGplayer's own (10% store
credit, 11PM New York time on 30 Nov, from its Impact affiliate email of 17 Nov and its banners). It keeps every UX rule: once a visit
(the same prompt slot), never while the visitor is typing (opens 5 s in rather than 9), no backdrop, nothing moved, no eBay or Amazon
link, affiliate tags untouched, `prefers-reduced-motion` stops the movement. One deliberate exception to "closed for good": the earlier
✕ does not keep THIS card away, because the final push is a new message; its own ✕ keeps it away for six hours. The offer calendar
takes over after the sale as before. The files can lose the last-chance code after 1 Dec. `tests/bf-mode.test.ts`.

## 2026-11-30 — The offer calendar knows the year's named shopping days (owner)

Bill (2026-11-30): "make sure we are prepared for these". `offerPhase` (lib/offer-calendar.ts, the same file in every site) now
names the shopping days that have a fixed rule: Black Friday to Cyber Monday (from 2027, the day after the fourth Thursday of
November; the year BF_MODE runs TCGplayer's own sale it keeps the slot), Green Monday (second Monday of December), Boxing Day,
Lunar New Year (published dates in `LUNAR_NEW_YEAR`), Valentine's Day (9 to 14 February) and Singles Day (11 November). The
chip and the TCGplayer card's headline follow it; the words still claim only TCGplayer's standing offer. A sale whose dates its
organiser announces each year (Prime Day, Click Frenzy, EOFY, a partner's own promotion) is never guessed: a standing weekly
watch adds it as a site's OfferEvent or a new BF_MODE once it is published.

## 2026-11-30: Card titles keep a shortened variant before falling back to the printing word (crawl audit)

The crawl audit found pairs of card pages with the same `<title>`. Two Luffy OP13-118 printings, "Red Super Alternate Art" and
"Super Alternate Art", were both "Monkey.D.Luffy Parallel OP13-118 Price". Two EB01-027 promos, a Participation Pack and a
Winner Pack, were both "Mr. 1 (Daz.Bonez) Promo EB01-027 Price". The ladder dropped the variant for its one printing word, and
both printings in each pair share that word. `cardTitle` now tries two shorter forms of the variant first: "Alternate Art" as
"Alt Art", then a variant of four or more words cut to its last two. The printing-word rungs still follow, so nothing gets
longer than 60 characters. Pinned in `tests/card-seo.test.ts`.

## 2026-11-30: The sale card sits above the buy bar on phones (Click Integrity)

TCGplayer's sale card (`TcgSalePopup`) is fixed to the foot of a phone screen at z-index 60, exactly where the product page's quick-buy
bar sits, and it stays until ✕: it hid the bar's buy button. On DexCompare, phone store clicks per visit fell from about 0.50 to 0.30
(and 0.18 under LAST CHANCE) from the day the card shipped, while TCGplayer clicks only rose from 0.05 to 0.10. Now, while the bar shows,
the card's bottom edge sits above the bar (globals.css): both stay on screen, and the card's rules (once a visit, never while typing, ✕)
stand. Owner, 2026-11-29: deploy sale work urgently and ignore the deploy limits. `tests/tcg-card-buybar.test.ts`.

## 2026-11-30 — The TCGplayer sale card never covers a bar at the foot of the screen

On phones the sale card (TcgSalePopup) is a sheet along the bottom at a high z-index. On Dex it hid the quick-buy bar from 28 Nov and phone store clicks per visit fell by about a third (Click Integrity). While the card is open it now checks the bottom edge every 600 ms. Any fixed or sticky bar there (a quick-buy bar or a dock) lifts the card above it. The same code is on every card site, because each has its own bottom bars. Rides the next release: the CSS lift (Click Integrity, same day) already shipped for the quick-buy bar, and its !important rule wins where both apply.

## 2026-11-30 — A real profile, and a profile picture

Owner, 2026-11-30: "having a profile picture could be good as well. The profile needs to be an actual profile." The top of
`/profile` is now `ProfileHeader`: the member's picture, name, member-since line, three figures (cards watched, days active,
year joined), four badges and "Edit profile". The picture is `User.avatarPick`: one of the twelve drawings in `lib/avatars.ts`
(the same ids as RiftCompare's shared account, so the set looks the same across the network) or "photo", the Google or Discord
picture the account already has. Uploads are never accepted, so there is nothing to moderate or store. It is saved by
`/api/profile/avatar` (POST, same origin, signed in) through `accounts.ts`; the column reaches OP3 through the daily import's
`db-push-safe.sh`, and until it does `profileExtras` reads nothing and the save answers 503, so sign-in is never at risk. The
header menu reads the pick from this browser (`op_avatar_v1`, keyed by the address), never from the database on every page.

## 2026-11-30: Unsubscribe options: member email preferences, an admin "unsubscribe everywhere", one-click on the newsletter

A reader emailed asking to come off every list, and the owner asked for unsubscribe options on every site (Australian Spam Act 2003,
CAN-SPAM). OP already had per-flow links (alerts pause, newsletter, release alerts, the 3-day pass opt-out). What was missing:
- `/profile` now has **Email preferences** (`EmailPreferences`, `/api/account/email-prefs`): price alerts (the `AlertMute` row) and
  news and offers (the `gp3-optout` Counter row the pass reads; off also removes the newsletter and release-alert rows). Own address
  only, same-origin POST. Turning news back on never re-subscribes anyone. Account and billing mail always arrives.
- `POST /api/admin/unsubscribe-email {email}` (admin only, audited) = both switches off plus the list rows removed, for a reader who
  asks by email. Reply to confirm the same day; the legal limit is 5 working days (AU) / 10 business days (US).
- The weekly newsletter digest had only a footer link; it and the welcome now carry `List-Unsubscribe` plus
  `List-Unsubscribe-Post` (RFC 8058), pointing at `/api/newsletter/unsubscribe`, which already took a query token on POST.
Every marketing send must keep a visible unsubscribe link and the header (`tests/email-preferences.test.ts`).

## 2026-11-30: the home page's first two card tiles load first

A speed check of six sites' home pages (TCGEmpire probe-deploy.yml speed mode, five Lighthouse runs each, mobile, simulated)
put OP Compare last: score 77, largest paint 5.5 s, 980 kB, against 2.7 to 3.4 s for the others. The largest paint is a card
scan in the first tab of the popular-cards carousel, and every tile there was lazy-loaded. The first tab's first two tiles now
pass `priority` (eager, fetchpriority high); everything else stays lazy. Owner, 2026-11-30: keep site speed clean.

## 2026-11-30 — The last-day sale card is calm (owner)

Bill (2026-11-30): the flashing red LAST CHANCE card was "way too salesy". The last-day card is now a large white card labelled
"Cyber Monday · last day" with the time left as plain text: nothing flashes or moves and nothing is red. The everyday offer card
takes the same palette, and the bar's chip no longer flashes. Same rules: once a visit, never while typing, no backdrop.

## 2026-11-30 — US buy row, 50/50 from 3 Dec

The owner's US-first strategy (2026-11-22; the US growth plan of 19 Nov, item 2), run with RiftCompare's (its DECISIONS.md, same
title). OP's US visitors clicked buy 2.7 times per 100 (14-21 Nov; 4.8 the next week, much of the traffic bots). The pre-order
page's "Cheapest box at a store" tile named a price and a store with no button. For US-market visitors (`getCountry()`), arm "row"
adds a Buy button to that same store row under the price (`UsBoxBuy`); arm "off" is today's tile. 50/50 in localStorage `us-row`,
nothing before 3 Dec 00:00 UTC (the ebay-pop read ends then). Events of its own: `us_row_seen {arm, page}`, `us_row_click {arm, page}`.
The button is an ordinary `a[data-retailer]`, so its click is also a buy_click. Read 17 Dec. `tests/us-row.test.ts`.

## 2026-11-30 — A script with no ALPN (the 26 Nov TCGplayer click flood)

Impact counted 43,552 TCGplayer clicks on 26 Nov and 25,462 on 27 Nov, against a normal 1-2k a day, and sales did not move.
Most of the clicks came from the Dex, Rift, MTG and OP links. To TCGplayer, our conversion rate looks broken.

**What the data showed.** Vercel's firewall, last 24 hours on 30 Nov:
- Dex's `/go` had 46,700 requests. 32,600 of them came from ONE TLS fingerprint, JA4 `t13d131100_f57a46bbacb6_f50d94e863eb`, from Alibaba, Tencent and BytePlus clouds, under rotating Chrome User-Agents. Dex logged only ~350 `go_click` events that day, so none of those requests looked like a click on our page.
- On MTG's `/out/tcgplayer` (861 requests), 60 came from our own `CompareEmpireAffiliateAudit` crawler. It is deliberately NOT a bot: the weekly gap audit checks that it gets the tag, and would fail red if we untagged it.

The `00` at the end of the JA4's first part means the client offered no ALPN. No browser does that: every browser offers h2 or http/1.1.

**The rule** (`lib/bot-click.ts`, `tests/bot-click-ja4.test.ts`): `looksLikeBot` is now also true for a request whose `x-vercel-ja4-digest` shows no ALPN AND either (a) carries no `Sec-Fetch-Mode` at all (a script, not a browser), or (b) has exactly the flood fingerprint above and lacks the signs of a click on our page (`Accept-Language` missing, or `Sec-Fetch-Site` not same-origin or same-site).

No ALPN alone untags nobody: an office proxy that re-terminates TLS can drop ALPN for a real person, and that person's browser still sends fetch metadata. The owner's rule of 22 Nov, zero false negatives on people, holds: a person's own browser always offers ALPN, and a person behind such a proxy keeps the tag unless their request matches the flood fingerprint exactly AND arrives from off our pages. Without the digest header (dev, tests, another host) the rule does nothing.

A bot is still sent on to the page it asked for, untagged, so Impact never counts it as our click.

**Not done here.** A Mac "Chrome/150" crawler on hosting networks (Datacamp, Web2Objects, EGIHosting) offers ALPN h2 and made 462 of MTG's 861 `/out/tcgplayer` requests. It still passes, because nothing it sends proves it is not a person. Read the firewall again on 4 Dec before adding a rule for it.

## 2026-12-01 — Premium keeps the ads (owner)

The owner found that "no ads" was a Premium perk while most new accounts were on a free pass or the free week, so those visitors saw no eBay or TCGplayer links at all. Those ads are useful to a buyer and are the sites' income, so **members see every ad**. The `data-adfree` flag is never set now (the boot script is empty, the sync only clears a leftover one) and every "no banner ads" / "ad-free" line is gone from the Premium copy. The pop-up rules still hold: one a visit, never while typing, no eBay or Amazon in pop-ups.

## 2026-12-01 — Christmas gift ideas in the TCGplayer card (owner)

Bill (2026-12-01): after Cyber Monday the site should be poised around Christmas, with pop-ups that carry suggestions. From the end
of TCGplayer's sale through the offer calendar's Christmas phases, the TCGplayer card is a big, calm gift guide: the calendar's words
(TCGplayer's standing offer only) and four gift ideas, each a tagged TCGplayer search. Once a visit, never while typing, nothing flashes.

## 2026-12-01: The sale bar's paid link is its button

Owner (1 Dec): "make the see the deals underlined and the ad the actual button for all sites". The partner link (eBay Daily Deals or
TCGplayer's standing offer) is the yellow pill with its "Ad" label inside; our own deals page is an underlined link. Released urgently on the
owner's go (decision card, 1 Dec 07:36 UTC).

## 2026-12-02: "Share this deal" button retired

The group-chat share button under the best price (DropShare, 23 Nov) logged 2 shares and 0 visits from its links across all nine card sites from 23 Nov to 2 Dec, including Black Friday and Cyber Weekend. Product & UX rule (24 Nov handover): near zero after Cyber Weekend means remove it to cut clutter (UX guard, Bill 23 Nov). The component and its mount are gone; the text helpers in lib stay (tested, cheap) in case a share idea comes back as a test. The regular Share button is unchanged.
## 2026-12-02: "Is this box worth it?" on Booster Box and Booster Case pages

The box value calculator (/tools/box-ev) was linked from no box page. A Booster Box or Booster Case page of a released
booster, extra or premium set now carries one small card (`components/BoxEvCard.tsx`): the expected value of opening
one box from the calculator's own default model (`boxEvOfSet` in `lib/box-ev.ts`: TCGplayer US market prices, the
community pull-rate estimates, the box's pack count), converted for the visitor's market, beside the cheapest in-stock
store box on that page, a plain verdict (and the calculator's chase-heavy caveat), and one link to
`/tools/box-ev?set=<code>`, which now opens on that set. Under 80% of the paying pools priced (`CARD_MIN_PRICED_SHARE`,
stricter than the calculator's 50% verdict guard) there is no card; pre-sale products get none; a case page states
the per-box value only. It reads only the catalogue the page already loads: no new loader, cache or query. Its read is
buy clicks from these cards by 15 Dec (`box_ev_card` event).

## 2026-12-02: "Japanese edition" row on six English booster box pages (test, 2 to 16 Dec)

With DexCompare's 14 set rows, the Japanese edition test (pass: 150 taps in 14 days, read 16 Dec). Six English Booster Box
pages (`JA_ROW_SETS` in `lib/japanese-edition.ts`: OP13, OP12, OP09, OP05, OP01, PRB-01) carry one row for the same set's
Japanese booster box: a tagged eBay SEARCH on the visitor's own eBay ("One Piece OP-13 Japanese booster box"), labelled a
different product and a paid link, with no price. The matcher's refusal of Japanese titles stays: nothing Japanese is
matched, priced, ranked or called the cheapest. Each tap is a `ja_edition` event. The list stays at six until 16 Dec.

## 2026-12-02: Every visitor sees the ads, on every page (owner)

Bill: "every single user must be able to see the ads", signed in and Premium included. The 2026-11-19 gate that hid the layout's ad
units on Premium, account, sign-in, collection, watches and giveaway pages is gone (`AdRouteGate`, `lib/ad-free-paths.ts` deleted),
and `footerMiniAllowed` now excludes only `/admin` (and the pages that carry the block themselves). Those pages get the same ads
as the rest: the banner block under the content, the gutter column on wide screens, the phone dock after a scroll and the
once-a-visit pop-up. Unchanged: one prompt per visit, never while typing, no eBay in the pop-up, no Amazon in the pop-up or strip,
Premium keeps its ads. `tests/premium-sees-all-ads.test.ts` pins that no ad depends on the route or the visitor.

## 2026-12-02: eBay, TCGplayer and Amazon lead the one price table, as rows

Owner, urgent, with screenshots: "why are ebay and tcgplayer not in the actual page price rows? ... they should behave exactly
like the other store prices except they have an extra best price tag (if they are), are always shown on top, and have coloured
buttons", and "why does it say best deal when ebay is the best deal". This reverses the 23 Nov / 2 Dec "Marketplaces block below
the stores" layout on every price table: there is no separate block, no "Marketplaces · Ad" label row. eBay then TCGplayer (their
own pin order) are the first rows of the same list, drawn like a store row (price, postage and total, freshness, shortlist, buy
button) with the coloured buttons; Amazon (API price only, never any other number) sits right under them; the stores follow by
delivered total, then out of stock. The cheapest row, whichever it is, wears Best price; a store row never says "Best deal" or
"Best store price" while a marketplace is cheaper. Affiliate links, tracking and `rel=sponsored` are untouched, and the rows stay
in the server HTML. Pinned by each repo's row-order / price-rows / board tests.

## 2026-12-03: The pop-up advertiser test, TCGplayer's card against live eBay listings

The owner (2026-12-03): "change the pop up ad from TCGplayer to eBay listings across all sites and see if that gives us more
revenue". An explicit, one-off override of the standing "no eBay in pop-ups" rule, for this test only. Only a split can show
whether eBay earns more, so it is 50/50 by visitor, not a switch (RiftCompare DECISIONS.md, 2026-12-03, has the full entry).

- `lib/popup-arm.ts` + `lib/popup-ab.ts`: the corner card (`TcgSalePopup`) is `tcg` (today's) or `ebay` for half the visitors,
  sticky in localStorage `pop-arm`, 3 Dec 03:00 to 10 Dec 03:00 UTC (`POPUP_TEST`), then everyone is back on TCGplayer's card.
  The eBay arm keeps every rule of the slot (once a visit, never while typing, the visit's one prompt, no backdrop) and shows up to
  four live eBay listings from this site's own day-old eBay data (/api/chase): no new eBay call. Labelled "Ad · eBay", rel sponsored,
  its own EPN placement (`popup-ads`), never Amazon. A market with fewer than two listings shows TCGplayer's card and is recorded
  `ebay_empty`. The last-day Cyber Monday card is never part of it.
- Measured with `popup_shown {arm, site, market}` and `popup_click {arm, site, kind}` (3 properties each) and the networks' own
  custom id per placement; read on 6 Dec (first) and 10 Dec (earnings per exposed visitor). Keep eBay: `popupArm()` returns `ebay`.

## 2026-12-03 — Prune the thinnest templates from Google after the site-wide demotion

OP Compare fell from about 400 Google impressions a day to about 8 from 20 Nov 2026: it now shows for its own name only.
Top pages (/leaders/monkey-d-luffy-op18-022, 17 impressions a day) went "Crawled - currently not indexed" without a recrawl,
and there is no manual action, so this is a site-wide quality verdict on a six-week-old domain. 47% of the 1,337 sitemap
URLs earned no impression in 90 days (TCGEmpire maintenance task `gsc-trend`). Owner's standing rule (take the
recommended option; reversible): trait hubs, keyword pages and printing facets, the templates that earned least, are
now noindex,follow and out of the sitemap (`src/lib/pruned.ts`), and thirteen utility pages (suggest a store, partners,
feedback, embed, trade, alerts, premium, pull tracker, demand, daily, keywords index, authors, support) leave the sitemap.
Every URL stays live and linked. Don't add new page types until impressions recover; read again 17 Dec. Reverse by
removing `PRUNED_ROBOTS` and `UNLISTED_UTILITY`. `tests/pruned.test.ts`.

## 2026-12-03: Giveaway rounds, winners spotlight and next giveaway (OP)

Owner (2026-12-03): winners get a spotlight, the next giveaway starts as soon as this one closes, and the rules say what happens
if a winner does not reply. RiftCompare holds the entries, the draw, the claim form and the automatic redraws (TCGEmpire PR "Giveaway
winners spotlight..."); this site keeps a copy of the rounds (`GIVEAWAY`, `GIVEAWAY_NEXT`, `currentGiveaway` in `lib/giveaway.ts`) that must match
RiftCompare's `GIVEAWAYS` entries. The next round opens 15 Dec 2026 00:00 Sydney, closes 14 Feb 2027 23:59, drawn 15 Feb. `/giveaway` is now
`force-dynamic` with a six-hour CDN header (`next.config.js`) so it rolls over and shows the winner (read from RiftCompare's
`/api/giveaway/winners`, chosen name only) without a deploy. Never show an address, email or real name there.

Revision, same day (owner, 2026-12-03): this site runs NO next giveaway (it is not doing well). `GIVEAWAY_ROUNDS` holds only the December round, so
the page keeps showing its winner and the timeline after the close, and `nextGiveaway()` is null. RiftCompare still draws and runs the claim flow.

## 2026-12-03: OP Compare's 14-day Premium trial is off (owner)

Owner, 3 Dec: the trial converts poorly and the emailed 3-day pass already gives a taste, so the trial goes (RiftCompare's
growth report that day: network-wide 32 trials started, 11 paid, a small sample; OP has had 0 Stripe subscriptions to date).
`TRIAL_DAYS` in `lib/checkout-params.ts` is 0, so checkout charges the plan at once; the `/premium` FAQ and heading say so.
Trials already running stay on their Stripe subscriptions (`trialing` still entitles). Prices and the pass are unchanged.

## 2026-12-03: "Most under TCGplayer market" sort is Premium (owner), visible and padlocked

Owner: make the advanced filters users asked for Premium on every site. On /sealed the **Most under TCGplayer market** sort is Plus/Premium's (any paid tier). A free or signed-out visitor sees it in the sort list marked "Premium"; choosing it opens the plan dialog on `gate:sealed-under-market` (the surface rides into checkout, so the purchase is attributed) and the sort does not change. Nothing opens on page load; until `/api/me` has answered nobody sees the mark.

- **Free and unchanged:** every price row, the cheapest price, Featured, price both ways, per pack, newest, name, and every filter. The Deal Finder's own gates are untouched.
- **Limit, said plainly:** /sealed sorts on the server from `?sort=`, a cached page that reads no session (egress rules), so the gate is the control, not the URL: a hand-typed `?sort=under-market` still sorts. Making it a hard gate needs a session read on a cached page, which this repo does not do.
- /premium and the dialog list it through `TIER_COMPARISON`.

## 2026-12-03 — Pop-up ads off on every site (owner)

Bill (2026-12-03): "are the pop up ads getting any clicks on our websites? if not then get rid of them as they cause annoyance".
Measured in Vercel Web Analytics and the earnings tags. Since TCGplayer's sale ended (2 Dec 06:00 UTC to 3 Dec 21:00 UTC) the
corner card brought 9 buy clickers across Rift, OP, MTG and Dex together (Rift 0, OP 2, MTG 2, Dex 5) against about 640
buy clickers on those sites; the eBay vs TCGplayer test (from 3 Dec 03:00 UTC) showed the card to about 500 visitors for 5
clicks (1%: TCGplayer arm 3, eBay arm 2), far too few to ever read by 10 Dec. In 30 days, pop-up tags carried 5 TCGplayer
sales (A$52.54, nearly all in the Cyber Weekend sale) and no eBay sale; the deals pop-ups (KaeYoung, Scent, Figure, Compare
Empire, Cam, Motor, Wargame, Wax) and BrickCompare's corner promo send no click event and carried no tagged sale. Threshold:
a pop-up stays only if at least 2 in 100 visitors who see it click, or it earned A$20+ in tagged sales in the last 7 days
outside a sale. None passed, so the switch (`CORNER_CARD_ON` / `DEALS_POPUP_ON` / `PROMO_POP_ON`) is false. The sale bar,
in-page offers and price rows stay. The test ends early with no winner. Turn one back on only for a real sale, and measure it.


## 2026-12-03: Ad placements that get no clicks are switched off (owner)

Bill (2026-12-03): "can we also remove any of the other ads that aren't getting clicks pls", after the pop-ups went the same day.
Measured over 19 Nov to 3 Dec in Vercel Web Analytics (buy_click by placement) and over 30 days in the earnings tags. The banner
pairs, gutter columns, phone docks and strips drew about 1 clicking visitor per 1,000: DexCompare 21 of 20,352 visitors for its
banner pair and 15 for its gutters, MTG Compare 23 of 41,525 and 5, RiftCompare 18 of 6,473 and 4 (dock 3). Their 30-day earnings
across every site were about A$70, most of it in the Cyber Weekend sale; most sites' blocks earned nothing. The bar is the pop-ups'
one: a placement stays only at 2+ clicks per 100 viewers or A$20+ a week outside a sale. None of these passed, so each has an
`*_ON = false` switch at the top of its component (mounts left in place, so turning one back on is one line). What stays: the price
rows with eBay and TCGplayer at the top, the sale bar, the quick view's eBay and TCGplayer pair where it earns (DexCompare: 186
clicking visitors and about A$100 in 30 days), and the heavy-ad test's own placements until it is read on 10 Dec. Ads that stay are
shown to everyone, Premium included.

## 2026-12-04: The offer bar shows only on dated sale days

Owner, 2026-12-04 ("yep lets change it then please"), after the 3 Dec read of the top bar. Over 30 days the bar's paid
TCGplayer button drew about one click per 1,000 visitors (Dex 6 of 9,184 visitors in the sale and 4 of 5,977 after it,
MTG 4 of 4,830 and 1 of 1,914, Rift 4 of 961 and OP 3 of 355 after it). Its tagged earnings were A$0. What the bar was
worth came from sending visitors to the deals pages during the sale (Dex deal pages ~1,100 visitors with 287 buy
clickers, MTG ~950 with 112), and that traffic fell away once the sale ended.

So `offerBarDue` (lib/offer-calendar.ts) now decides whether the bar shows at all. It shows for the site's own event,
on a named sale day (Black Friday, Cyber Monday, Boxing Day), or, on a TCGplayer site, while TCGplayer's Christmas
order-by date is still ahead. Any other day there is no bar. `offerBarPaid` allows the paid button only beside that
order-by date. The TCGplayer sale card (pop-up) is unchanged. This replaces the 28 Nov rule that the bar runs all year.

## 2026-12-04: a French event entry is an event too

Games Avenue (gamesavenue.fr) listed a tournament entry, "tournoi-one-piece-card-game-st37-38-event-samedi-19-decembre-a-16h",
in its One Piece collection, and it was priced on the ST-37 starter deck at EUR 20 (here and, through the snapshot, on TCG
Prices). `isEventListing` read only English times ("1:00 PM"). It now also reads the French ones ("à 16h", "14h30") and a
French weekday with a day number ("samedi 19"), in the title or in the handle. Refuse-only, with the real title in
`tests/match.test.ts`.

## 2026-12-05, owner (Bill): paid rows blend in as ordinary price rows at the top; only the Best price tag and a small Ad tag remain; no coloured or larger pinned rows

The owner's call: in the card and sealed price boards and in the quick view, eBay, TCGplayer and Amazon rows sit at the top as ordinary rows, the same size, price size and button as a store row. The only extras are the "Best price" tag on the cheapest row and the small "Ad" tag. So: every row's button is a store's (`btn-ghost` on the boards, `btn-primary` in the quick view, as its store rows), the cheapest paid row is never outlined or given a coloured price, the Amazon row's button is the store's own (`AmazonLiveSlot`; the row still needs a real Amazon price), and the eBay-button and eBay stand-out arms no longer colour or enlarge anything (CSS removed; the arms still assign and count). The quick view's sealed rows draw every row at the compact size.

2026-12-05, owner (Bill), round 3: the leftover paid buttons match the store rows. The card top buy and sticky buy bar, the sealed and guide eBay buttons, the pre-order strip, the blog and most-searched strips, the eBay search panel and the TCGplayer reference button use the store button classes (`btn-soft` / `btn-ghost` / `btn-buy`), with only the small Ad tag. No eBay blue or TCGplayer purple buttons. Arm CSS and "Sponsored" aria labels are unchanged.

## 2026-12-06, owner (Bill): side rails, two TCGplayer tiles either side of wide pages

The gutter column is replaced by two rails: two TCGplayer tiles on the left and two on the right of a wide window, from the same CDN-held picks as before (no new request, no eBay, no Amazon). Blended into the page (no card, no border, no background), the "Ad" label in 8px print, absolutely placed so nothing moves (CLS 0), browser only (no server markup change), never on phones or in the app. `GUTTER_ADS_ON` is back on (owner, 2026-12-06), overriding the 2026-12-03 switch-off.

The gate stays where the page leaves room: 1900px here (1392px content), not the 1440px asked for, because at 1440px the rails would have to overlap the content.

## 2026-12-06: HEAD probes always untagged; WhatsApp is a bot (PR #310's real gap)
Compared #310 with main. Main already covers the flood, the no-ALPN rule and the crawler list, and deliberately keeps a missing Accept-Language tagged (30 Nov), so #310's Accept-Language rule and its raw-link redirect are NOT ported. The two gaps left were: a HEAD request on `/out/tcgplayer` went through the GET rule (a browser UA was tagged), and a WhatsApp preview UA was not in the bot list. Both now untagged; `tests/out-head-untagged.test.ts` pins them.

## 2026-12-07: the sealed page's priced Amazon row links Amazon's own vended URL, unchanged
Amazon sets a Creators API credential's daily limit, after its first 30 days (the US one ends about 8 December), from the
shipped revenue "from orders resulting from clicks through links you created using Creators API", and only when we "retain
all the URL parameters that the API returns". ScentCompare and KaeYoung (2026-11-29), then DexCompare, MTG Compare and
Compare Empire, already link the API's `detailPageURL` as returned; OP Compare and RiftCompare still built their own
`/dp/<asin>?tag=&ascsubtag=` link for the live sealed row. `amazonLivePrice` now returns the vended link when it is https,
on the market's own Amazon, for the picked ASIN and carries our own tag (`amazonVendedUrl`, `lib/amazon-live.ts`);
otherwise our tagged item link stands in as before. Nothing is appended, so a priced click loses `ascsubtag`. The live
price itself is still off (owner, 2026-11-19), so the page does not change until the owner turns it back on.
`tests/amazon-api.test.ts`.

## 2026-12-07: Amazon's live price on the sealed row is on again
The owner turned it off on 2026-11-19 to save the network's shared Creators API allowance for ScentCompare and KaeYoung
("card buyers do not buy on Amazon"). Two things changed. DexCompare and MTG Compare, which kept priced Amazon rows, draw
about 90 Amazon clicks a week each, while OP Compare's unpriced row draws none; and the API backlog the allowance was
saved for is empty. The owner chose "Turn on for Rift and OP" on 2026-12-07. `AMAZON_LIVE_ON` is true. The cap is
unchanged: the route's answer sits in the CDN six hours, so four calls a day per product and market at most, and only for
pages people open. Every other rule of 2026-11-05 stands (never a board row, the cheapest, a deal, an alert, a basket,
history or the quick view; a price shown with its time for 24 hours). If Amazon rate-limits the shared account (the
watchdog's `amazon-prices` reads "refused"), set the switch false again: card sites are cut before ScentCompare and
DexCompare. `tests/amazon-api.test.ts`.

## 2026-12-07: "See recent eBay sales" on the card page (owner Bill: build it)

In the week to 6 Dec the most-viewed card page was the Ace OP13-119 super alternate art (181 views; TCGplayer market about
US$1,023, two US stores, no eBay listing found in any market) and it had no buy click at all; the Shanks SP and Wanted Poster
printings, Zoro OP01-025 parallel and Law OP05-069 alternate art were the same. Those visitors are checking what a card is worth,
not shopping a store row. The eBay panel of a single card's page now ends with one line: "What did it actually sell for? See recent
eBay sales · Graded (PSA) sales", labelled Ad: tagged searches of eBay's own sold listings on the visitor's marketplace
(`ebaySoldUrl`, `LH_Sold=1&LH_Complete=1`, sub-ids `card-sold` and `card-sold-graded`, `data-retailer="ebay_sold"`). No Browse
call, no price of ours, never on a sealed page. Read `ebay_sold` buy clicks and OP's eBay earnings on 14 and 21 Dec; under 1 click
per 100 card-page visitors after two weeks, remove it.

## 2026-12-07: OP16 and OP19 booster box price guides (owner: more guides on what buyers click)

Two more specs of the existing box-price guide (`posts/op17-booster-box.tsx`): `/guides/op16-booster-box-price` (The Time of Battle's
box is the third most clicked sealed product in `data/demand.json`) and `/guides/op19-booster-box-price` (the next main set, 5 March
2027 by its TCGplayer listing, so the page exists before buyers search it, as OP18's did). No new page type: the same template, every
figure from the snapshot. Each is linked first on its set page (`SET_GUIDES`).

## 2026-12-07 — Advertise with us: Bronze, Silver and Gold packages for companies

Owner: "an advertise with us page and tiers for companies ... priced appropriately for pretty much all of our websites ...
connected with Stripe". He approved the prices the same day.

- `/advertise` (in the footer and the sitemap) is the companies' page: this site's real 30-day audience, the one ad format,
  the three packages with their prices, the rules and the questions, with FAQPage, Service and BreadcrumbList data. It
  links no other site of ours.
- This site stores nothing and takes no payment: the forms post to RiftCompare's shared service (as the price alerts do),
  which opens Stripe Checkout, holds the card until the owner approves the ad, and publishes approved ads in a feed.
- `components/advertise/` and `lib/advertise/` are copies of RiftCompare's files (`Specifxx/TCGEmpire`,
  `components/advertise/`, `lib/sister-ads/`): prices and audience numbers change there first, then here. The charge is
  always RiftCompare's price, shown again on Stripe.
- One advertisers' box above the footer (`SponsorAds`), drawn in the browser from that feed, nothing while there are no
  ads: Bronze on browse pages, Silver also on the home page, Gold also on product pages and first. Always labelled Ad,
  never in a price table, never a best price or a deal, never changing store order.

## 2026-12-08: TCGplayer links go straight to Impact again (owner: conversion for real people first)

Owner (2026-12-08): "focus on increasing conversion for real human traffic", "lets not worry about bots for now". Every TCGplayer
link on a page now points at the Impact deep link itself (`partner.tcgplayer.com/c/...?u=<tcgplayer url>&sharedid=<sub id>`), the
same tag and shared id as before, instead of our own `/out/tcgplayer` first. A buyer now makes one redirect fewer (two before:
our function, then Impact). `/out/tcgplayer` stays deployed, unchanged, for links already on cached pages and shared posts.

Why the hop went: it was not stopping the flood. Impact counted 45,000 to 88,000 TCGplayer clicks a day from 1 to 7 December
(about 100 to 2,500 a day before 25 November) while our route was in place, because the bot rules untag only a declared crawler
or a script's TLS (2026-11-22, "Bot rules never untag a real person"). So the hop cost every person a redirect and bought little.
It was not the cause of the earnings drop either: Impact orders held at 7.5 a day on 1-6 December against 7.6 a day on 15-24
November (with the hop) and 4.8 a day on 1-14 November (without it); the drop is the end of TCGplayer's Black Friday sale
(25-30 November: 75 orders, US$23,600 of sales).

Risk accepted by the owner: declared crawlers that follow links now reach Impact as our clicks. If Impact or TCGplayer raise
click quality, put the hop back (one line in `affiliate.ts`) and add a Vercel Firewall rate limit on `/out/*`.

## 2026-12-08 — The sealed buy button test

The owner's earnings review (8 Dec) found OP turned 668 buy clicks a week into A$10, and the sealed page's one coloured button was
"Watch this product" where DexCompare puts a large buy button. The sealed page now runs a 50/50 test (`lib/sealed-buy-test.ts`):
"watch" is today's header; "buy" shows a large button for the market's best price (never an eBay listing) and, when that store pays
nothing, the cheapest eBay or TCGplayer row beside it at its real price with "+N%" and a small "Ad" tag, never called the cheapest
(`sealedHeroRows`, `components/SealedBuyHero.tsx`). Watch shrinks to the heart. An inline boot script picks the arm before paint and
CSS shows one block, so nothing moves. Counted by `sealed_buy` {k: "<arm>:seen|paid|store"}. Read 28 Dec 2026 (two weeks after the
14 Dec release): paid and all buy clickers per 100 seen visits per arm, sealed watch taps as the guard.

## 2026-12-08: answer-engine signals (AEO plan, NOW list)

Small changes for AI answer engines, none touching a URL, title, H1, canonical or robots rule. `/about` carries an `AboutPage`
whose Organization (the layout's `#org`) names the founders exactly as the page text does (Bill and George, first names only),
and a `Dataset` with one `DataDownload` for the existing `/prices.json` (described on `/embed#price-data`; no price in the
JSON-LD). `/llms-full.txt` gets the same "Citing these prices" lines as `/llms.txt`, with the price file. The sealed page shows
"Prices checked 8 Dec 2026" above the board: the newest non-eBay listing in the page's market, from the offers already loaded,
in the server HTML. The AI-referral classifier counts Microsoft 365 Copilot (`copilot.cloud.microsoft`, `m365.cloud.microsoft`).
The plan's Instagram `sameAs` was not added: this repo has no Instagram value, and nothing is invented.

## 2026-12-08: TCGplayer side rails show sealed products, most popular first

Owner, 8 Dec: "for the TCGplayer banner ads can we have it all be sealed products instead of cards? And make it most popular first
at the top for both sides … opcompare only has cards." The live TCGplayer ad is the pair of side rails (`GutterAds.tsx`; the
banners and the phone dock are off since 3 Dec). The rails now read `/api/rail-sealed` (`lib/rail-sealed.ts`): sealed products with
TCGplayer's market price and a photo, no presale, ordered by `rankSealed` (their /sealed page's views and buy clicks from
data/demand.json times what a click can earn) with exploration off, ten at most. The tiles are dealt alternately (`splitSides`): first
top left, second top right, five a side; none is held back for the switched-off banners. Link (`affiliateUrl` of the product's
TCGplayer URL), tag `tcgplayer_gutter`, surface `gutter_ads`, the tiny Ad label and the width gate are unchanged. `/api/chase` (the
card tiles of the footer and strips) is untouched.

## 2026-12-08: TCGplayer side rails rank by strict popularity

Follow-up to the entry above (owner: "most popular first"): the rails' order is now page views + buy clicks × CLICK_WEIGHT from
data/demand.json, highest first. The home-rank value (price, stock, newness) only breaks ties and orders products nobody has viewed
yet, so a dear or new product no longer jumps a more viewed one.

## 2026-12-08 — A TCGplayer strip for phones (sealed, most popular first)

Owner, 2026-12-08: "TCGPlayer earnings have dropped and I think it's because the ads aren't showing on mobile phone." True of the ad
blocks: the side rails (GutterAds) mount only from 1880px, and the banners and the phone dock have been off since 2026-12-03, so a
phone saw TCGplayer only in the price rows and the quick view. Now, under the rails' width, the existing InlineAds mount points (below
each page's content, never above it) show ONE TCGplayer block: the rails' own sealed picks (`/api/rail-sealed`, one shared request),
most popular first, up to 8, small "Ad" label, rel sponsored, TCGplayer only (no eBay, no Amazon), height reserved in the server HTML
and hidden from 1880px by CSS (CLS 0), nothing fetched on a wide window, not fixed, no prompt. Tagged `tcg_phone`, retailer
`tcgplayer_phone`, surface `phone_tcg_ads` (`PHONE_TCG_ON` in `components/InlineAds.tsx`; `tests/phone-tcg-ads.test.ts`).
Read 22 Dec: `tcgplayer_phone` buy_click per 1,000 narrow visitors against the 3 Dec bar (2 clicks per 100 viewers or A$20 a week);
off again by setting `PHONE_TCG_ON = false` if it does not earn. The 8 Dec Impact read put most of the drop on the end of TCGplayer's
Black Friday sale (orders steady at about 7.5 a day), so this adds reach rather than fixing a fault.
## Store spotlight under the product price table (2026-12-09)

Owner, 9 Dec ("create that feature on our website and a method for him to pay"). A store that bought the Store spotlight on
RiftCompare's shared ad service (TCGEmpire `lib/sister-ads/spotlight.ts`, its own feed `/api/sister-ads/op/spotlights`) gets ONE
labelled box under a sealed product's price board (`components/advertise/StoreSpotlight.tsx`, the same file on Dex and MTG), only
for visitors in the store's own market and only where that store has the product in stock here. It links to that store's row,
tagged utm_medium=spotlight, says "Ad", and never enters the table, the best price or the order. US$49 per four weeks for Dex,
MTG and OP together; paid on RiftCompare (card held at Stripe Checkout, charged on the owner's approval).

## 2026-12-09 — OP Compare's eBay pass moves to the Compare Empire app

Owner: "give dexcompare and mtgcompare these spare calls ... in the best strategic way that maximises the quota". SportsCardCompare's
pause left 2,100 a day unspent on the Compare Empire app; OP (about 1,100 a day) moves there so DexCompare has its own app alone
(4,800). One keyset per site: never two apps behind one site. The owner's `set-ebay-quota-moves.ps1` sets this repo's
`EBAY_CLIENT_ID`/`EBAY_CLIENT_SECRET` to the Compare Empire app's and the repository variable `EBAY_MAX_CALLS` to 1,900, so OP plus
Compare Empire's fixed 2,900 stay under 5,000 (OP still sizes each run from eBay's live remaining count). The watchdog's "eBay showed
R of L left" now reads Compare Empire's spend, not Dex's. The marketplace-deletion route stays deployed as before.

## 2026-12-09: Long price boards: the cheapest ten stores, then the tools

Owner, 2026-12-09: products with dozens of price rows need a way to filter, with eBay, Amazon and TCGplayer kept in view. Ported
from DexCompare (CompareEmpire #525) and RiftCompare: a board with 13 or more open store rows (`folds`, `lib/row-filter.ts`) shows
the pinned eBay and TCGplayer rows as before, then a tools bar (Find a store, a count line with the open price range), the cheapest
ten stores, and "Show all N stores". The ten always include the open store with the lowest item price (`withCheapest`), because the
board ranks by delivered total and a store with dear postage would otherwise fold away. No In stock chip: sold-out stores are
already folded apart. Pinned rows carry no index and can never be hidden.

Every row stays in the HTML (Google's spam update runs 8-22 Dec 2026, and the Product markup counts the offers): `RowFoldBoard`
hides folded rows with one CSS rule on their `data-r` index, written with `dangerouslySetInnerHTML` (React escapes quotes in
`<style>` text) and holding only digits and a `useId` value. URLs, titles and JSON-LD are unchanged. `tests/board-row-fold.test.ts`.

## Phone ads at the top, in the first screen (2026-12-10)

Owner: "Mobile phone ads for our websites must be near the top … not near the bottom … should appear without having to scroll."
The phone TCGplayer strip of 2026-12-08 sat under each page's content, so phones saw it only after scrolling. Below md (768px) it is
now a compact 116px row at the top of `<main>` on every page (`components/PhoneTopAd.tsx`): the rails' sealed picks from the same
`/api/rail-sealed` request, most popular first, small Ad label, rel sponsored, tagged `tcg_phone_top` / surface `phone_tcg_top`,
height reserved in the server HTML (CLS 0), never fixed, no Amazon. The lower strip now starts at md, so a phone sees one TCGplayer
block. Placement only (Google's spam update runs to about 22 Dec). Read with the 22 Dec phone read.

## 2026-12-11: Free listing, paid Store spotlight on all eight card sites

Owner (card, 11 Dec): stores that ask to be listed are listed free (after the usual checks) and asked for a link back; the one
paid extra is the Store spotlight, now on all eight card sites together (DexCompare, MTG Compare, OP Compare, RiftCompare,
TCG Prices, Lorcana, Gundam and Cyberpunk Compare), US$49 per four weeks after four free weeks, same price as before. No
one-time listing fee: "stores pay to be included" would need its own disclosure and would cut coverage. Paying never skips a
check, the box is labelled Ad, sits under the price table, never changes the order and is never called the cheapest. The
List your store page now says so (free listing, three months of trading, a shop we can read, link back within 14 days, the
Spotlight and its form), and the how-we-make-money copy names the Spotlight. RiftCompare's shared service
(`lib/sister-ads/spotlight.ts` `SPOTLIGHT_SITES`) holds the list; every site's box is the same `StoreSpotlight.tsx`.

## 2026-12-11: One-off Premium passes, and no trial copy

Owner (11 Dec): "once-off premium access, like one day premium access for like $1 … 1 day access, 1 week access … like gym
memberships … on all of our compare websites", and no trial on any subscription. `lib/premium-pass.ts`, the same passes and
prices as RiftCompare's shared Premium, on OP Compare's own accounts and Stripe: a **Day Pass US$0.99** (24 hours), **Week Pass
US$2.99** (7 days) and **Month Pass US$6.99** (30 days) of Premium (the top tier), for any signed-in member not on a subscription,
as often as they like, the time added to the end (extend-only). One-off Checkout (`mode: "payment"`, inline `price_data`, no Price
object, no owner step) from `/api/premium/pass`; the webhook's `checkout.session.completed` branch for `kind: "premium_pass"`
grants it once per session (Counter `pass:s:<session>`) and records the end it gave (`pass:end:<id>`). While `premiumUntil` is no
later than that end, /api/me says `source: "pass"`: /premium shows the end, the time left and "doesn't renew", no Manage
subscription, and more time to buy. A pass holder may subscribe (`passMayCheckout`); the subscription's extend-only stamp keeps the
later end. Access ends when `premiumUntil` passes (`tierOf` reads the clock), nothing to run. The checkout has had no trial since
3 Dec (`TRIAL_DAYS` 0); trials already running live on their Stripe subscriptions and run out by themselves.
Roll back: take `<PremiumPasses>` out of `PremiumPlans.tsx`; passes already bought run out.

## 2026-12-11: A plan that starts while pass time is left takes the account over

Review of the one-off passes (same day). A pass holder may subscribe and the plan's extend-only stamp keeps the later end. When
the pass time left was longer than the plan's first period (two Month Passes, then a monthly plan), `premiumUntil` stayed at the
pass's end, so the subscriber still read as a pass holder: passes offered, "doesn't renew" shown, a second subscription allowed.
`stampFromSubscription` now calls `passSupersededBySubscription` (`lib/premium-pass-server.ts`), which forgets `pass:end:<id>` for
a subscription that is entitled now; the time left then reads as a subscription's. The paid pass time is kept.
`tests/premium-pass.test.ts`.

## 2026-12-11: The smart ad test: three calm ad formats against a holdout, four weeks

Owner (11 Dec): MTG Compare and DexCompare test a deliberately intrusive eBay and TCGplayer pop-up for two weeks, RiftCompare is the
untouched control, and "for other websites like OP Compare, we can test other ad types … more subtle … more smart … more attention
gathering, but doesn't affect the usability". `lib/smart-ads.ts`, `components/SmartAds.tsx`, `/api/smart-ads`. Four arms, 25% each,
sticky per browser (`oc-ads`), picked before first paint by an inline boot script (`<html data-oa>`):

- **hold**: today's site (the control).
- **fit** (contextual): under the price comparison of a card page, its set's booster box ("Pull it yourself") and the set's other
  dear cards; of a sealed page, the three dearest cards in its set ("Worth pulling") and the set's box. Each tile: TCGplayer's market
  price and a "Search eBay" link.
- **picks** (tailored): "Picked for you" on card, sealed and home pages, from the sets this browser looked at (`op:ad-sets` in
  localStorage, written on every card and sealed page, never sent anywhere): each set's box and dearest card, popular sealed after.
- **bar** (the right moment): one slim bar at the foot of the screen, once a visit, only after the visitor read the price comparison
  and scrolled past it with no buy click (or half the home page), 10 s in; this product on TCGplayer plus an eBay search, ✕ to close.
  It takes the visit's one prompt slot, never opens while typing or over a dialog, sits above the phone bottom nav, and stays off a
  phone's card page (its own buy bar is there).

TCGplayer through Impact and eBay through EPN campaign 5339155912, tagged `smart_<arm>`; small "Ad" label, rel sponsored, no Amazon,
no eBay price of ours, never "the cheapest", shown to Premium too. The inline arms reserve the slot's height in CSS from the boot
mark (CLS 0); the server HTML holds an empty slot only (no SEO change during Google's December updates).

**Counting:** one event `op_ads`, k = `<arm>:<stage>` (seen once a visit on any page, shown, ad, and the visit's first paid / any buy
click anywhere), read by RiftCompare's A/B reader as three lines (op-fit, op-picks, op-bar: each arm against hold), deciding goal
**paid clickers per 100 visits**. **Why four weeks (14 Dec to 10 Jan, read 11 Jan):** OP has about 2,300 visits a week, so each arm
gets about 575 a week; at an assumed 6 paid clickers per 100 visits (not measured per visit yet; 2,722 buy clicks on 9,769 visits in the 30 days of the advertise page) two weeks could only show a lift of about +45%, four weeks about
+30-35%. Christmas falls in it for every arm alike. Keep a winner: hand everyone that arm in the boot script. End early: move
`SMART_ADS_END` to the past.

**Also fixed:** the sealed buy test's `sealed_buy` "seen" was sent on mount, often before Vercel Analytics exists, and `track()` drops such
events (the 7 Dec pitfall on DexCompare and MTG Compare). It now goes through `trackWhenReady` (`lib/track-ready.ts`), so from this
release its seen counts rise in both arms alike; read its 28 Dec rates on the days after 14 Dec.

## 2026-12-11: The smart ad test, reviewed in a production build before it starts (six fixes)

Owner's rule (8 Dec): a big change is built by one model and tested by another. The review ran `next build`, opened the home, a card
and a sealed page in each arm at 390 and 1440 px with the clock moved into the test window, and measured. What it found and fixed:

- **The bar could never open.** `visitorBusy()` counted every `[aria-modal="true"]` in the page, and the nav menu and the cart drawer
  stay mounted (inert, aria-hidden) while closed, so every visitor was "busy" for ever: the bar arm would have been a second holdout.
  Only an open dialog counts now (BottomNav's and AdDock's rule). Side effect, wanted: the rate-us card (the other self-opening card)
  can open again; it shares the visit's one prompt slot with the bar, in every arm alike.
- **The reserved height was too short** (292 / 156 px against a drawn 325 / 194), so the row pushed the page down 33 to 38 px as it
  drew. Every line of a tile now has a fixed height and the reserve is the measured height: 322 px (two columns), 330 px from 640 px,
  192 px (four columns). Layout shift per arm now equals the holdout's on all six page and screen pairs.
- **"fit" on the home page** reserved 292 px, asked for the index, drew nothing and closed the gap. No reserve and no request there.
- **The empty slot doubled its parent's gap** (an empty block inside `space-y`) in every arm, and the page jumped 24 px when the bar
  opened. An empty slot is `display: none`; the bar no longer swaps an in-flow element for a fixed one.
- **Phones:** the tile's "why" line and price were cut off beside the picture ("PULL IT YOU…", a US$2,728.89 running out of the
  tile): each now has the tile's width. The bar slid under the feedback button, which covered its close button while the bottom nav
  was away: below 1024 px it always sits at the nav's top edge. Its picture sits in a fixed 40 px box (a failed image drew 124 px).
- **A card tile opened a TCGplayer name search** under one printing's price; it opens that printing's product page (the card's id is
  TCGplayer's product id).

Checked and sound: four arms from one coin before first paint; eBay campaign 5339155912 with `oc-<market>-smart_<arm>-<page>`,
TCGplayer through Impact with `oc-smart_<arm>-<page>`; rel sponsored; a small "Ad"; no Amazon; no eBay price; one prompt a visit; never
while typing; never on a phone's card page; `op_ads` seen, shown, ad, paid and buy each once a visit, in the holdout too; `sealed_buy`
seen now sent in both arms. On a phone the bar takes the phone dock's place while it is open (the dock yields to every ad unit), so
on phones the bar arm swaps one foot-of-screen ad for another.

**What four weeks can show (honest power).** About 2,300 counted visits an arm (if every visit allows analytics and Christmas traffic
holds; fewer otherwise). Two-sided 5%, 80% power, one arm against the holdout: a lift of **+33%** in paid clickers at 6 per 100 visits,
**+40%** at 4 per 100, **+47%** at 3 per 100; with the three comparisons corrected (Bonferroni) +38%, +47%, +54%. And the lift is
measured over ALL of an arm's visits while a format reaches only part of them (the bar: visits that read the prices, scroll on and
stay 10 s; "fit": card and sealed pages), so a format seen on a third of visits must lift those visits by about +100% to read as
+33%. So: this test can prove a format does no harm and can find a large win; "no difference" on 11 Jan will NOT mean a format is
worthless. Read the `ad` stage (clicks on the format per `shown`) beside the verdict, and treat a p under 0.05 on one of three lines
with care.

Not checked here: the live site with real images and the phone dock (the container cannot load TCGplayer's or eBay's images or reach
the site). Look once after the 14 Dec release.

## 2026-12-11: One-off passes are the plan cards' third tab, on the first screen

- **Owner, 11 Dec:** "there should also be one off passes - it should look like how riftcompare does it … the actual prices and
  plan … at the very top so people can see it without scrolling".
- `PricingCards` now has **Monthly / Annual / One-off pass** tabs. The third shows the Day, Week and Month passes as stacked
  rows (`PassRows`: name and length left, one button with the price right) where the two cards were, and under the cards
  "Rather not subscribe? One-off Premium passes from US$0.99" opens it. `?tab=passes` opens it after sign-in. The separate
  passes section under the cards is gone for visitors; a pass holder keeps "Add more time" (now rows too).
- **No price-rise note here:** RiftCompare's rise to US$5.99/US$49.99 on 1 January 2027 is for the shared Premium service;
  OP's own prices (`lib/plans.ts`, its own Stripe) have no decided rise, so the page does not claim one.

## 2026-12-12 — Premium rises to US$5.99 / US$49.99 on 1 Jan 2027, as on RiftCompare (owner)

Owner, on the card "Should OP Compare's Premium also rise to $5.99 on 1 January?": "Yes, same rise on OP".

- From `PREMIUM_RISE_CUTOVER_MS` (1 Jan 2027 00:00 Sydney, RiftCompare's cutover) NEW Premium subscribers pay US$5.99/month or
  US$49.99/year (`PLAN_CENTS_RISE`, `planCents`). Plus stays US$2.99 / US$23.99. Nobody already subscribed is re-priced: they stay on
  their own Stripe Price.
- The risen Prices get their own lookup keys (`opcompare_premium_<interval>_2027`), created beside the current ones by
  `scripts/stripe-setup.ts`, so nothing has to be done on the day. `lookupKey` and `planCents` read the clock per call. If the risen
  Price was never created, `priceIdFor` falls back to the current Price: selling at the old price beats a broken checkout.
- The billing portal keeps offering only the current Prices: no subscriber is shown the higher Price there.
- The plan card shows "Premium price increasing soon: lock in US$4.99/month now" above the tabs until the cutover
  (`PriceRiseNote`, checked in the browser, so a CDN copy from before the cutover never shows it after). This replaces the
  2026-12-11 entry's "no rise note on OP".

## 2026-12-12: Premium page review fixes (the plan stays on a phone's first screen; the card follows the price rise)

Review of the 11 Dec change that put the plan card, the passes and the price-rise note at the top of `/premium` (owner: "at the very top so people can see it without scrolling"), run at 390px and 1440px.

- **The phone top ad strip is off on `/premium`** (`PhoneTopAd`): at 390px it sat above the plan card and pushed the price and the button off the first screen. Every other page keeps it (owner, 2026-12-10).
- **On a phone the page opens with the title, then the tabs and the two plans**: the eyebrow and the intro sentence show from `sm` up, so both prices and both buttons fit the first screen.

## No pop-up ads for Premium members (owner, 2026-12-13)

A paying member wrote in, angry that a TCGplayer pop-up kept coming back. Owner: Premium members (plans, passes, lifetime and
granted Premium) never get a pop-up ad. `NoPopupsForPremium` wraps every pop-up surface (the takeover tests, the sale / eBay
pop-up card, the deals pop-up, the floating phone dock) and renders it only once the browser knows the visitor is signed out or
free. Price rows (eBay, Amazon, partners) and the in-content ad block still show to everyone: the 2026-12-02 "Premium sees all
ads" rule now excludes pop-ups. /premium lists "No pop-up ads". Ad test reads (takeovers, pop-up arms) now exclude members.

## 2026-12-13 — eBay foreign-spend guard reads our own cap, not 2,500

Since OP moved to the Compare Empire keyset (2026-12-09: OP 1,900, Compare Empire 2,900 of 5,000), the foreign-spend guard
still assumed the other site's share was `dailyLimit − DAILY_CALL_CAP` (2,500). Compare Empire's normal 2,900 tripped it and
every eBay run was cut to 50 calls (HQ: "Something other than OP Compare is spending this eBay keyset"). The other site's
allowance is now `dailyLimit − EBAY_MAX_CALLS` (the clamped run cap, 1,900 → 3,100), pinned in `tests/ebay-client.test.ts`.

## Christmas send-by dates on the gift guide (owner, 2026-12-14)

Owner: "position our sites with a good draw in strategy for last minute christmas gifts". From 1 to 24 December the gift
guide opens with "Will it arrive by Christmas?" (`lib/blog/posts/xmas-order-by.tsx`, `lib/xmas-delivery.ts`, the same data
file on every card site): the market's national carrier's last recommended send dates (USPS, Canada Post, Royal Mail,
Australia Post, read 13-14 Dec 2026, linked), order two working days earlier, and "too late to post?": the market's own
stores (ask about collecting in person) and, in the US and Canada only, TCGplayer's emailed gift card that can be scheduled
for Christmas morning (sharedid `oc-<market>-xmas-giftcard`, labelled Ad). EU and SG get the plain advice. From 14 December
the home gift card reads "Last-minute gifts and send-by dates". No new URL or ad slot (core update pending).

## 2026-12-13: Meta AI's crawler is allowed; every AI assistant's visits are counted

Owner, 13 Dec: "we need to get visitors from gemini, claude, muse, grok, etc. as well". Vercel's referrers (28 days to 13 Dec, all
sites) show ChatGPT far ahead, then Meta AI (l.meta.ai, ~32 visitors), Perplexity (~30), Gemini (~10), Claude and Copilot (1 each),
Grok none. Every site had blocked Meta's crawler (meta-externalagent) for cost since 2026-10, yet Meta AI, and its Muse agent
(Sept 2026), was already sending visitors. It now reads everything except the card long tail (`/card/`, each fetch a billed render); meta-externalfetcher (a person's own request) reads every page. `lib/ai-referral.ts` also counts Duck.ai, Poe, Kimi, Qwen, Doubao and Manus. `tests/robots-ai.test.ts`.
Grok fetches with ordinary browser strings, so robots.txt neither helps nor blocks it; Claude's search reads Brave's index; Gemini
and AI Overviews read Google's; Copilot reads Bing's. Those are worked on through search, not robots.txt. Bytespider stays blocked.

## 2026-12-14: Fetch TCG is a paid row, pinned under Amazon (owner)

Owner: "Because we can now make money from fetch we should move it higher on the price rows." Fetch TCG opened its referral
programme to us (Dhanish Semar, written terms 14 Dec): one code for all our sites, BCOMPARE, added to any Fetch page as
`?invitedBy=BCOMPARE`; 50% of Fetch's fees on each new customer who signs up through it, for 6 months, capped at $250 a person;
sign-ups and earnings in Fetch's affiliate portal; paid monthly by Wise on request. This reverses the 2026-11-12 "ordinary store
row, we are not getting paid" rule. In Australia the Fetch row now sits with the paid rows, right under the last pinned row (eBay / TCGplayer) on the board and in the quick view
with the small Ad tag, outside the price order and never "Best price" (it shows "+N% vs cheapest" when it costs more, like the
other pinned rows). Its links go through `affiliateUrl` (click events keep data-retailer `fetchtcg`, surface `board_pinned`), which adds the code and `utm_source=opcompare.app`,
`utm_campaign=<sub id>` (`fetchAffiliateUrl`, lib/affiliate.ts). Fetch counts sign-ups by code, not by site, so our click events
are the per-site split. `tests/paid-rows.test.ts`, `tests/fetchtcg.test.ts`.

## 2026-12-15: The set code leads sealed titles, and new-set pages answer first ("op18 booster pack")

Bill saw cardwatch.com.au first on Google for "op18 booster pack". On a clean desktop Google (14 Dec) it was not in the top
18, which were stores' product pages, TCGplayer, the official page and PriceCharting, so his result was likely personal or
local. What it does that we did not: the code people type ("OP-18") in the title and H1, a dated stock answer at the top, and
a page made for the set's release. Ours: the sealed pages were titled by TCGplayer's name alone ("The Dominance of God Booster
Pack Price", no "OP18" anywhere in title or H1), /op18-preorders kept a doubled title after release ("OP18 Booster Box Booster
Box Prices Compared: Now Out") and the homepage dropped its link on release day. Search Console: 28 impressions for any op18
query in 28 days, none for buying queries.

- `lib/set-wording.ts`: a sealed page's title and H1 lead with the set code when the name lacks it ("OP18 The Dominance of God
  Booster Pack Price & Where to Buy", 60 characters max); the description gives the hyphenated code and the cheapest in-stock
  US STORE price. Same URLs, additive.
- A dated one-line answer under the H1 of sealed pages and released set pages: the cheapest in-stock store price, where, and
  how many stores. Store rows only (`isRealStore`: never eBay, TCGplayer, Amazon or Fetch).
- `PreorderConfig.releasedTitle` for a set that is out; the generic released title no longer doubles "Booster Box".
- Homepage "Just out" line (`justReleasedPages`): a dedicated set page stays linked for 60 days after release.

## 2026-12-15 — Winners from all our card sites on /giveaway

Owner (15 Dec): one central list of every giveaway winner, on every site, linking each site's giveaway. /giveaway gains a section from
RiftCompare's /api/giveaway/winners (every site's winners and open rounds); the links to our other sites live only in that section,
nofollow. Winners are named only after they claim and say yes ("Winner drawn · prize on its way" before).

## 2026-12-16: The "Japanese edition" row is removed (test failed)

The 2 to 16 Dec test (entry 2026-12-02) needed 150 taps across DexCompare's 14 set rows and these six box rows. DexCompare's rows
were on the pages and got none in two weeks (Vercel Analytics, `ja_edition`); this site's taps go to GA4 only and were not read, and
its six box pages get far less traffic than Dex's sets. Shoppers on an English page are not looking for the Japanese box, so the row,
its eBay search and `lib/japanese-edition.ts` are gone. The box value card stays.
## 2026-12-16: Card pages answer in one sentence

AI assistants quote the first plain sentence that states a price, a place, a store and a date. The card page carried those facts
only in tiles and buttons, and the headline tile can read "Cheapest US$18.78 at eBay" (it ranks every row by delivered total),
which an assistant repeats as the cheapest place to buy. ChatGPT sent OP 32 visitors in the week to 16 Dec against Dex's 188.
Now `/card/[slug]` renders `cardAnswer()` (lib/card-answer.ts) under the h1 in the cached HTML: "Cheapest in-stock price for
<card> in <place> (checked <day>): <price> at <store>. N stores we track have it in stock." for the baseline market (the US).
Store rows and TCGplayer only, by item price: eBay, Amazon and stale rows are never named (owner's standing rule); no open store
row, no sentence. Title, meta description, h1, tiles and URL are unchanged. `tests/card-answer.test.ts`.

## 2026-12-16: eBay is never the card page's Cheapest

The top buy box (CardTopBuy), the phone sticky bar and the buy-bar test took the board's first row (`cheapestBuyRow`), and the
board ranks eBay by delivered total like every row, so a card page could open with "Cheapest US$18.78 at eBay". Owner's standing
rule: eBay and Amazon are never labelled the cheapest or the best price. Now `cheapestBuyRow` returns `cheapestStoreRow`: the
board's order, a live store or TCGplayer row only (`isAdMarketSource`, no stale row). eBay keeps its pinned row on the board and
can be the "or US$X on eBay · Paid link" line under the box at its real price (paidAlternativeRow and cheapestPaidRow now measure
against that store row). No store row: no Cheapest box. The catalogue's `low` (tiles, sorts) is unchanged.

## 2026-12-16: the takeover pop-up on OP Compare

Owner, 16 Dec: "apply the optimal recommendation to all our other sites too", "deploy these urgently. All sites should have popups",
"opcompare has TCGPlayer and eBay", "Turn them on - the core update is not important". The shared kit (`lib/takeover-kit.ts`,
`components/TakeoverKit.tsx`, the same files on every site; DexCompare's 11-16 Dec "h3" rules: every page, 5 s close lock, once more
45 s after a close, at most 12 a visit, never while typing, never Premium, never Amazon) through `components/SiteTakeover.tsx`, 16 Dec
to 16 Jan 2027. Each browser gets TCGplayer (the side rails' sealed products, Impact `oc-<page>-tcgplayer_takeover`) or eBay (a tagged
search per product, EPN `takeover_<market>`), 50/50, kept. The smart-ads test (14 Dec-10 Jan) now runs under it in both arms.
Event `takeover` {k, v: "<arm>:<device>:k1…"}. Off: `SITE_TAKEOVER_ON = false`; CORE_QUIET also stops it (left off).

## 2026-12-17: link-or-leave retired; L'Atelier TCG back on

Owner, 17 Dec: "take your recommendation ... fix it based on what actually works now". The rule that a store listed on request
must link back or be removed is over: store links sent about 21 visitors in 30 days across our sites, and a link required in
exchange for a listing is a link scheme in Google's spam policies. #413 is reverted: L'Atelier TCG is listed again (sealed only)
and /stores/ateliertcg is its page again. Stores are now asked for an affiliate code, a shopper discount code, a post to their
followers and Spotlight; a link is welcome, never a condition.

## 2026-12-17 — f1: paid rows first, the cheapest store, then "Compare N more stores" (A/B)

The owner (17 Dec): "we want ... 80% of the buy clicks to be on eBay or TCG Player or Amazon ... if we aren't achieving that ... we're
giving the other ones too much room". 3-16 Dec (Vercel buy_click) only 257 of OP Compare's 1,260 buy clicks (20%) reached a paying row;
the unpaid ones came from the card quick view's store rows (489), the sealed quick view's (263) and the card page board (217).

Test f1 (`lib/fold-test.ts`, `components/F1Fold.tsx`), 18 Dec 2026 to 1 Jan 2027, 50/50 per browser (localStorage `f1-arm`, its own coin,
independent of the smart ad test's `oc-ads`, so the two cross evenly). Arm "fold": the card quick view, the sealed quick view and the
card page's board show the paid rows (eBay, TCGplayer, Fetch while pinned), then the FIRST store (the cheapest open one: its price,
badge and button untouched; the cheapest price is never hidden), then "Compare N more stores", which opens the rest in place (the
board's filter bar and "Show all" line open with it). Arm "off": today. Nothing is re-ranked, renamed or restyled; every row stays in
the HTML (one tree for both arms, folded by CSS on `<html data-f1>` set before the first paint, so no layout shift).

Counted through ONE event, `op_f1` {k: "<arm>:<stage>"}, each stage once a visit: seen (a foldable list was drawn), open, paid, buy
(paid/buy only after seen). RiftCompare's reader line op-f1; sequential looks from 21 Dec. Win = more paid clickers per visitor who saw
a list, with buy clickers not down more than the bar. The same test runs on DexCompare and MTG Compare (xp f1) and RiftCompare.

## 2026-12-17 — Wrong cheapest sealed: Japanese and French editions, other sets, peer guard

The Reddit batch found OP-18's box at US$94.99 (Smoke and Mirrors, "The World's Strongest Warriors OP-18 J": a Japanese box under
OP-17's name) and OP-16's at US$100 (Galactic Gamez's "OP16 Loyalty Box") as the cheapest English box, against US$165+ everywhere
else. Across the 17 Dec snapshot, 74 sealed rows and 1,080 single rows were another language: stores in Europe write it in their own
words ("japanisch", "japones", "japans", "japonaise", a trailing "fr") and often only in the handle.

- `FOREIGN_LANG_MORE` (`lib/match.ts`) adds those words and Bandai's "J" after a set code ("OP-18 J", "OP18J", "[J]"); `isForeign`
  reads both. `matchStoreProduct` also reads the store's handle (`isForeignHandle`), as it already did for graded and event words.
- A sealed title that says one set's code and another set's whole name is refused ("set-conflict").
- "Loyalty", "mystery", "brick only", "cards only", "no box" are not a sealed product; "full art" is a single.
- `underpricedSealed`, run in `aggregate()`: a store row under 65% of the median of the other in-stock sellers in its market (stores
  and TCGplayer, never eBay) for a box, case or display, 50% for anything else, is deleted once there are three others to judge by.
  The Japanese boxes sold under their own translated names ("Fist of God Speed", "Bonds of Master and Disciple", "God Rule") have no
  language word to read; this is what catches them (29 rows on the 17 Dec snapshot). It only refuses.
- Follow-up the same day: a row at 75% of TCGplayer's market or more is never dropped by the peer guard. On TCG Prices' data the
  peers alone dropped old stock sold at its shelf price (a 2023 Yu-Gi-Oh! box at US$49.95 against a US$41 market, US$99 elsewhere).
  23 OP rows on the 17 Dec snapshot still fall to it, the two wrong OP-18/OP-16 boxes among them.

## 2026-12-17: set names lose TCGplayer's unhyphenated code ("OP19 OP19: Come In, World")

From OP17 TCGplayer names its groups "OP17: ...", "OP18: ...", "OP19: ..." with no hyphen, and `setDisplayName` only stripped
"OP-16:"-style codes, so the set page title, h1 and lists read "OP19 OP19: Come In, World". The hyphen is now optional in
`setDisplayName`. The slug is NOT changed: `setSlug` keeps building from the old rule (`slugName`), so
`/sets/op19-op19-come-in-world` and the OP17/OP18 URLs stay exactly as they are (URL freeze; set slugs are recomputed on every
import, not stored). Found in the 17 Dec release freshness audit.
## Flagship sites link each other from the home page (owner, 2026-12-17)

Bill: "our flagship website should have some really, really strong links to each other … like Dex Compare on the homepage, somewhere
near the top … also play MTG, check out MTG Compare", and the same between RiftCompare and OP Compare. This reverses, for the five
flagship card sites' home pages only, the 2026-11-19 core-update pass that left `/our-sites` in the footer as a page's one family link.
`FlagshipSisters` draws one thin row of chips under the hero ("Also play Magic? **MTG Compare** →"), one sideways row on a phone, so
nothing paid or priced moves off the first screen. Picks: Dex → MTG, OP, TCG Prices; MTG → Dex, Rift, TCG Prices; Rift → OP, Dex,
TCG Prices; OP → Rift, Dex, TCG Prices; TCG Prices → Dex, MTG, Rift, OP. Why home pages only: a block on every product, set or browse
page is the sitewide mesh Google reads as a link network; one block on five home pages, with anchors that say what each site is,
is a recommendation. Card side only (two-sides rule), plain followed links to each site's own home, the same for Premium members,
no new URL. A click sends `cross_site_click` {from, to}; read clicks per site pair on 31 Dec 2026 and drop a pair that earns no clicks.

## 2026-12-17: hb1, a box-first home tested against today's

The owner asked to turn the front pages from singles to sealed, booster boxes and cases first, newest sets first ("booster packs
aren't going to make us much money"; "we need to encourage people to buy cases"). The read that day (30 days to 17 Dec): about 91% of
TCGplayer commission across the sites came from sealed pages; packs were 5% of buy clicks or less everywhere. But the home page itself
carries only about 2.5% of OP's buy clicks, so a new home is a guess worth testing, not a sure thing. hb1 (`lib/home-box-test.ts`)
puts eight booster boxes and cases (pre-orders first, then sets newest first, box before case, never packs) right under the hero for
half the visitors (`HomeBoxFirst.tsx`, `boxShelf` in `home-data.ts`); the old four-tile sealed row steps aside in that arm and the
popular cards follow. Coin in <head> on the home page only, CSS shows the arm, so one HTML for everyone and no layout shift. Event
`op_hb1` {k: arm:stage}: seen, buy, paid, nav (not a bounce). Read by RiftCompare's reader line op-hb1, sequential, 18-31 Dec. Rift
runs the same test (TCGEmpire, hb1). Other card sites wait for this read, so the Dex/MTG/TCG Prices tests running to 31 Dec stay clean.

## 2026-12-17 — dfn1: the Deal Finder's name, A/B/C (Deal Finder vs Flip Finder vs Arbitrage Finder)

Owner: "can we do some A/B testing on the wording of deal finder with arbitrage and flip finder etc." The same test as RiftCompare
(TCGEmpire DECISIONS.md, same day), on the same event `dfn`, pooled in Rift's reader (dfn1-flip, dfn1-arb). The tool is drawn as
"Deal Finder" (control), "Flip Finder" or "Arbitrage Finder" in the menus, footer, Premium plans and comparison table, the upsells
(Movers box, plan dialog, launch pop-up, welcome checklist, proof line, share unlock, top deals, records, alerts, login slides) and the
tool's h1 and "How it works" heading. The server HTML always says "Deal Finder" (titles, meta, JSON-LD, breadcrumbs, FAQ): the variants
are drawn by CSS (`components/DealFinderName.tsx`, `.dfn` in globals.css) from `<html data-dfn>`, set before the first paint
(`lib/deal-finder-name-boot.ts`, coin `dfn1-arm`, a third each, no coin for crawlers). Events go through trackWhenReady (the consent
gate). Live with the 21 Dec weekly release; reads to 1 Jan. `tests/deal-finder-name.test.ts`.
## 2026-12-17 — A member still sees the plans on /premium

Owner, 17 Dec: "for all our sites we should still have the prices and page home despite saying you're premium so people have
the option to change plans etc". Under the membership card and quick links, the member view now repeats the Plus / Premium
cards ("Plans and prices"), opening on the billing tab they pay. Their own plan reads "Your current plan"; every other plan
points up to the membership card's in-place switches (SubscriptionActions: upgrade, downgrade, annual), never to a second
checkout. A pass holder, whom checkout accepts, keeps the ordinary buttons. No lock-in note for anyone already paying.
`tests/premium-member-plans.test.ts`.

## 2026-12-18: The box-first home goes to every visitor, no holdout, cases first

Owner, 18 Dec, a day into hb1: "can we not do half and half? Lets just change it to boxes for now and see how it performs in 7
days", then "and cases - cases are important". The coin is gone: globals.css shows the box shelf to everyone (the old four-tile
sealed row steps aside for everyone), and inside a set the case now comes before its box (`boxShelf`). The boot script only labels
the visit `all` for counting (a new label, so the 50/50 day's counts never mix in). RiftCompare's reader reads op-hb1 as a
before/after: on 25 Dec, buy and paid clicks per home visitor after the release against 10-17 Dec. OP releases on Mondays, so the
change reaches visitors on 21 Dec unless an urgent release is asked for.

## Bot traffic and the analytics bill: scripted browsers send no events (2026-12-18)

Owner, 18 Dec: "follow the same principle that TCGplayer uses, like their type of bot protection". Read from TCGplayer's public
responses that day: every page is one static app shell served from CloudFront (`x-cache: Hit`, the same ETag on the home page
and a product page), so a bot costs them a cache hit; prices load from separate APIs behind their own protection. Nothing a bot
does on a page touches anything billed per request. Here the closest billed-per-request line a bot reaches from a page is Vercel
Web Analytics: the 15-18 Dec billing export showed MTG 47,546 events (US$1.43) and Dex 34,871 (US$1.05) in four days, while
scraper fleets running real Chrome had already inflated MTG's visitors ~10x (26 Nov) and its ebay_pop "seen" counts.

So `<Analytics beforeSend>` drops every page view and custom event from a browser that is scripted (`lib/automated-browser.ts`):
`navigator.webdriver` is true (WebDriver/CDP automation, never a person) or the user agent names itself a crawler, script or
headless browser (Rift's `lib/bot-click.ts` list, Cubot taken out). It ONLY decides what analytics sends: no link, affiliate tag,
click, redirect or page changes, nothing is challenged, and every in-app, privacy and old-phone browser still counts
(`tests/automated-browser.test.ts`). Expect visitor, buy_click and A/B "seen" counts to drop slightly from the first release that
carries it: the drop is bots that were never people; compare tests within one side of that date.

## 2026-12-18: Advertising prices cut to the rate rule (owner: "way too expensive ... around $50 a month")

The copy in `src/lib/advertise/` follows RiftCompare (TCGEmpire DECISIONS.md, same date): Bronze US$1.50 per 1,000 monthly
visits, ending in 9, min US$19 (Silver 2x+1, Gold 3x+2, all nine 40% off); single listing US$19 a week; Store spotlight US$49;
shops may pay on results through their own affiliate programme. Prices only change in RiftCompare first, then here byte-for-byte.

## 2026-12-18 — The takeover is TCGplayer only

Owner, 18 Dec: "TCG player is our biggest lever … the pop-up ads should be more focused around TCG player." The takeover kit's arms
were TCGplayer and eBay 50/50 (plus the holdout) from 16 Dec. Takeover tags 12-18 Dec across the network: TCGplayer tiles A$191.56 from
14 orders against eBay tiles A$29.98 from 4; tile clicks per browser shown 16-18 Dec, Rift 3.5% against 1.4% and OP 3.2% against 2.6%.
`SiteTakeover.tsx` now offers TCGplayer only. The holdout stays, so the pop-up's net effect stays readable; a browser that kept "ebay"
is dealt again (`kitArm`). No Amazon, the Ad tag, the close lock and the window are unchanged.

## 2026-12-19: calmer pop-ups (owner)

A visitor wrote that a site of ours was "really annoying … mandatory pop up ads, with countdown timers … avoid it". The owner: "make
the pop-ups less mandatory … like 3 seconds". The takeover pop-up now locks its close button for 3 s (was 5), shows at most every
second page, never comes back on a page after it was closed (the 45-60 s same-page repeat is gone), and shows at most 6 times a visit
(was 8-12). Holdouts, Premium exclusion and the window are unchanged. Events carry a new settings version so the old and new periods
read apart.

## 2026-12-19: Ads and pop-ups wait for traffic (traffic gate)

Owner, 19 Dec 2026: "tone it down, the pop-up ads and like even ads in general on our growing websites, until it reaches ...
consistently 100 visitors a day ... the usual ads. And then pop-ups should be like 200 visitors a day consistently. Whereas our
flagship sites ... can have those pop-up ads." Flagships (RiftCompare, DexCompare, MTG Compare, TCG Prices) are not gated.

- RiftCompare's daily job (TCGEmpire `traffic-gates.yml`, `scripts/traffic-gates.mjs`) reads each growing site's Vercel Web
  Analytics visitors, China left out (script-running bot traffic, no market there), and publishes on/off per site (no counts)
  to TCGEmpire's `traffic-gates` branch. "Consistently" = the median of the last 7 full UTC days at or above the line; once on,
  a switch stays on until the 14-day median falls under 80% of the line.
- This repo reads it once per build in `next.config` (`traffic-gate.cjs`) into `NEXT_PUBLIC_TRAFFIC_ADS` /
  `NEXT_PUBLIC_TRAFFIC_POPUPS`; `src/lib/traffic-gate.ts` gives `ADS_ON` / `POPUPS_ON` (pop-ups never without ads), falling back
  to the committed `src/lib/traffic-gate.json`. Every ad switch (strips, rails, in-content blocks, docks, banners) carries
  `&& ADS_ON`, every pop-up switch `&& POPUPS_ON` (`tests/traffic-gate.test.ts`). The gate only turns things off: a switch that
  is false stays false. Paid price rows, buy buttons and Premium are not ads here and are never gated.
- The site switches on by itself at the first build after it crosses a line. Never hand-edit the JSON to force ads on.

## 2026-12-19: Set-launch reveal hubs: spoilers on pre-order pages, OP19 card list

Owner, 19 Dec (traffic plateau, picked "Hubs + weekly movers + Reddit"). The card list posts were the biggest search pages while each
set was revealed (14 Dec review), so: every upcoming set's pre-order page (`PreorderPage`, hand and automatic `/preorders/<code>`)
now shows "<code> spoilers: N cards revealed so far", the catalogue's cards of the set in chase order (top nine, with art and price)
and a link to its card list post; and OP19 Come In, World gets `/blog/op19-card-list` (`preReleaseCardList` in
`lib/blog/posts/set-reveals.tsx`, the EB06 post's shape). Cards come from the catalogue at render time, so new reveals appear with
each import. No title, URL or robots change to existing pages.

## Guides high on the home page, on phones too (owner, 2026-12-20)

Bill: "blogs and guides are our biggest lever to get visitors ... I see a lot of sites putting it on the homepage ... I'll take
your recommendation." On RiftCompare the guides and blog brought about half of all Google clicks from about 5% of URLs in the
September-October boom, while its editorial block sat under the hero. `HomeGuides` (six newest posts, real card art from their
share images) now sits right after the first product rows (popular cards, sealed shelf) on "/" and on every region home (which had
no guides row at all), instead of near the bottom; it shows on phones as the sideways row (the 2026-11-26 phone pass had hidden it).
Products stay first (2026-11-13), no ad moves, EditorialHub stays at the bottom. `tests/home.test.ts` pins the order.

## Tournament decks every Monday, and what the meta costs — 2026-12-21

**Why.** Owner's pick from the 21 Dec ideas list (item 2): Search Console already sends "op18 green luffy decklist" searches at
position 8.7 with a 20% click rate, the deck library and its whole-deck TCGplayer cart existed, and the library held almost nothing
to search for. TCGplayer credits the whole cart to the first click, so one deck is worth far more than one card.

**The source, and the ones we may not use.** Limitless TCG's public developer API (play.limitlesstcg.com/api; documented for
third-party apps, no key needed for tournaments, a key optional for higher limits): the standings of events run on Limitless Play,
with each player's submitted list. Read only through the API, one request a second, credited on every deck ("Decklist from Limitless
TCG"). Not used: TopDeck.gg (its developer terms forbid commercial or marketing use of API data), Piltover Archive (terms forbid
automated collection), riftdecks.com (robots.txt bans competing services), onepiece.limitlesstcg.com (pages, no API). One Piece runs
three 60-120 player events a week on Limitless Play; Riftbound has had one 32-player event there in a year, so RiftCompare gets none.

**What is taken.** `scripts/import-meta-decks.ts` (`meta-decks.yml`, Mondays 05:23 UTC; watchdog JOBS row, 8 days): Standard events
of 32+ players from the last 8 days, biggest first, their top 4 with a list, at most 20 a run, through `publishDeck` as source
`meta` (the same resolution and shape check as a player's publish; an unreadable list is skipped, never guessed). Title: colours,
Leader and number, finish and event ("Red/Green Monkey.D.Luffy OP18-001 · 1st of 102 · [OP18] ChinoizeCup #148 Monday"); the
description names the event, the date and the record; the player's Limitless name is the author. One row per title. If the public
API withholds the lists (a 21 Dec read of two events showed standings without a `decklist` key), the run says so in its summary and
imports nothing; set the secret `LIMITLESS_API_KEY` (requested on play.limitlesstcg.com, account settings, API) and it is sent.
`getCatalogUncached` reads the snapshot without `unstable_cache`, which needs Next's runtime.

**The pages.** A tournament deck's page leads with "Buy the whole deck on TCGplayer" (Ad), credits Limitless and links
`/decks/meta`: every tournament deck of the last fortnight, cheapest first in the visitor's market, each with its Leader's TCGplayer
photo (the guide-thumbnail rule; the top deck's Leader is the link preview) and its cart. Noindex and out of the sitemap below 5
decks. The cart link is Impact's deep link around the Mass Entry URL (`tests/meta-decks.test.ts` pins host, account 7385758, the
inner massentry URL and a length under 4,000 characters for 51 cards).

**The guard (op-meta).** The "This week's tournament decks" strip on /decks and /deck shows for 80% of browsers (`data-om="on"`,
CSS before first paint); 20% are the holdout, kept small because the owner dislikes half-and-half (2026-12-18) but kept because
RiftCompare's cut rule needs a control. Event `op_meta`, k = "<arm>:<stage>": seen (both arms, pages with the strip), buy, paid,
cart. RiftCompare's reader line op-meta, sequential, 21 Dec to 17 Jan; CUT NOW mails the owner if buy or paid clicks fall 20%+.
Read cart clicks and Search Console for /decks/meta and the deck pages on 4 Jan 2027.

## 2026-12-18: Address-bar search (OpenSearch)

Bill asked how to get people to check us instead of Google. `/opensearch.xml` (lib/opensearch.ts, one static file) and a
`<link rel="search">` in the root layout let Chrome, Edge and Firefox add the site as a search engine (type the address,
press Tab, search). The template is the page the site's own search box opens, tagged `utm_source=browser-search` so these
searches are counted (Vercel query params). No suggestions endpoint: it would be a function per keystroke.

## 2026-12-21: the top banner ad is gone, and phones see the products sooner

Owner, 21 Dec: a visitor opened the site on a phone and saw "a search bar and 21 things I could either click or toggle" before any
product, which "made me not want to delve further"; then "The top banner ad … adds nothing … we probably should just get rid of it
completely". The compact top ad strip of 2026-12-10 is switched off for good (`PHONE_TOP_ON = false`, the same switch pattern as the
other ad switches; set it back only with the owner). It is not moved anywhere else: phones keep the price rows' paid links and the
quick views. Where the home hero had extra rows on phones (the season line, Penny's "Try" chips, the market flags, the rating line and
the sister-sites row), they now show from md (768px) up only, so a phone shows the title, the search, one row of ways in and then the
products. The header keeps the market switcher and the search.

## 2026-12-18: OP on the Dex/MTG engine's shape: sealed first

Owner, 18 Dec: "move all our card game sites except riftcompare to the dex/mtg engine pls and focus on sealed products". OP and
DexCompare already share the Ledger look (Geist, the dark/light palette, the bottom bar, the takeover, the price rows), so the move is
in what leads, not a re-platform: OP's accounts, Premium, Stripe, decks, binder and every card page stay, because Premium and the
binder are built on single cards. What changed, the DexCompare way:
- The hero says "Compare One Piece booster box & card prices"; its six ways in are booster boxes, cases, starter decks, pre-orders,
  deals and, last, the card database; Penny suggests sealed searches. The title and meta are unchanged (no retitle during the core
  update).
- The home (and every region home) runs box shelf, sealed shelf, guides, sealed links, deals, then the popular cards.
- /sealed leads with "Compare One Piece sealed prices in <market>" and the in-stock count, then the grid; pre-orders and the newest set
  are one row of chips instead of cards above the results.
- The phone bottom bar runs Home, Sealed, Cards, Cart, Binder. The header keeps its one ungated "Database" link (owner, Sept: "the most
  important one").
Ships with the Monday 28 Dec release, not 21 Dec: hb1's before/after read (25 Dec) needs the home unchanged between 21 and 28 Dec. The
smart-ads test (to 10 Jan) runs on, its arms all see the same new page. Rollback: revert this commit before the next Monday release.

## 2026-12-21: Boxes and cases on OP Compare (the programme's sweep after the engine move)

Owner, 18 Dec: "we need boxes and cases everywhere" (plan `strategy/boxes-cases-plan-2026-12-18.md`, run from RiftCompare's thread).
OP's engine move (#450) is in, so OP gets the parts that are due now. Owner, 21 Dec, turned OP's side rails and top ad strip off ("too
much of us, repels people"), so nothing here adds an ad block: it changes ORDER and MEASUREMENT only.
- Shared files, the same bytes as Rift/Dex/MTG: `lib/sealed-rank.ts` (popular set first, then case, box, bundle; boxes per case only
  from the case's own title), `lib/bx-boot.ts` + `lib/bx.ts` (the programme's one 20% holdout, from Tue 22 Dec; `.bx-only` hidden
  outside the "on" arm in globals.css), `lib/ad-seen.ts` (`ad_seen` {k, w:5}, 1 page view in 5, for every `data-place`/`data-ad`).
- Measurement (`BxTracker`, and the buy-click listener inside the consent gate): `bx` k=<arm>:seen|buy|paid|sealed|case, and
  `buy_tier` {k: case|box|bundle|other|none, placement} on a click inside a `data-tier` or placement (the sealed page's wrapper carries
  its product's tier). No placement on OP is `.bx-only` yet, so the arms see the same site until OP's gated items (11 Jan, after the
  smart-ads test): OP joins RiftCompare's bx reader lines then, not before.
- Search (W3, `lib/search-box-first.ts`): a query naming a set ("OP13", "op-13", the set's name) or a sealed word leads the dropdown
  with that set's case, then its booster box (live price only), sealed first; event `search_sealed` k=seen|click. From 22 Dec.
- In-content TCGplayer block and phone dock (W4): `/api/rail-sealed` serves `railSealedS0` (same products and popularity, S0 order).
  The takeover (`?k=takeover`) and the smart-ads test's picks keep `railSealed`'s plain order.
- Guides and posts (W6, `lib/guide-set-box.ts`): a post about one set (most of its hero cards and named products) leads its existing
  shop strip with that set's case and box. No second block, no new button: the strip's eBay searches as before.
- Not here, on purpose: the case line, case chip and return card (11 Jan, after the smart-ads test on product and card pages); the home
  (hb1's before/after read needs it unchanged). Everything rides the Monday release.

## 2026-12-22: Nothing uninvited floats over the page any more (owner: "I want all the intrusive stuff removed")

After the pop-ups (2026-12-20) and the top banner (2026-12-21), a live check of every site still found cards that open on their own
over the page. Off here behind a hard `false`: the return nudge card (`RETURN_CARD_ON`) and the smart-ad test's "bar" format, which slid up over the foot of the screen (`SMART_BAR_ON`; its arm now sees nothing, so read op-bar as no change; fit and picks stay, they sit inside the page). What stays: ads inside the page (price-table rows, in-page rows and
strips), the bottom nav, the product page's buy bar, and alerts or sign-in a visitor asks for. Turn any back on only with the owner.

## 2026-12-22: Visit signals: steps to a buy click, real page speed, searches that find nothing (owner: "collect more data and keep improving")

We counted buy clicks and page views but not where a visit stops, and robots that only load a page hid it. One visit in three now
sends (`lib/visit-signals.ts`, `components/VisitSignals.tsx`, the same files on DexCompare, MTG Compare, TCG Prices, OP Compare and
RiftCompare): `visit_step` {k: "<phone|desk>:<landing page>:<step>", w: 3}, each step once a visit (`act` is the first real tap, key,
scroll or mouse move, so rates are out of people), and `page_speed` {lcp, inp, cls}, bucketed, once a visit for the page it landed on.
Searches that find nothing reach Vercel on every one of the five, through `missWords`, which sends nothing when the words hold an
email address or a long number. No id, no URL, nothing kept past the tab, no visible change. RiftCompare reads them once a day into
the Monday report's "What the data says, what we change" list. Never add a step or page class without keeping every key under 100
(Vercel answers 100 groups a query; `tests/visit-signals.test.ts`).


## 2026-12-22: Crawl audit: pages Google can read whole, and reach

Bill: "I want fully optimised for crawling", and visitors first. From a crawl of the network's sites as phone and desktop Google.

- **Long lists are sent once.** A list drawn by a server component goes out twice: as HTML, then again as React's data. Google reads only the first 2 MB (uncompressed) of a page. /sets/one-piece-promotion-cards was 2.2 MB and is now 1.44 MB. The rows are now a `"use client"` component fed plain values: the server still writes the same HTML, but the data is only the values. Keep long lists that way; `tests/long-lists.test.ts`.
- **The hero's market toggle is made of links.** Its chips were buttons that called the router, so no crawler could reach /au, /uk, /sg, /ca or /eu from the home page. They look the same and still call `setCountry`.
- **/learn and /gallery are in the footer.** They were in the sitemap with no link to them.

## 2026-12-22: No floating Feedback button (owner: "make it better")

After "I want all the intrusive stuff removed", the owner took our recommendation: the floating Feedback button is off
(`FEEDBACK_FLOAT_ON = false`), so nothing floats over the page. Feedback stays inline: the footer's "Was this page useful?" line
and the /feedback (or /contact) page.

## 2026-12-22: Sitemap leaves out one-deck Leader pages; privacy and terms get their own descriptions

From the 22 Dec SEO and AEO audit. `/decks/leader/<leader>` is noindex under two decks, but the sitemap listed it from one: a page we
ask Google to read and then refuse. The sitemap now uses the page's own rule. `/privacy` and `/terms` carried the home page's description.
## 2026-12-22: Pages that hold still, lighter pictures, more life

Owner: "surely opus 5.6 can further help improve other areas of the website", then "easier to use and more inviting and more
dynamic", with page visitors as the first goal. An audit of Rift, Dex, MTG, TCG Prices and OP (Playwright in Actions, phone at 4x
CPU slowdown and desktop, axe) set the list. The page body and the pages drawn in the browser keep their height while they load, so
the footer no longer jumps. The share button says "Share" from the first paint (its "get a deal" label test ended: the longer label
pushed the price table down on phones; the deal itself stays for everyone). Discord and Telegram buttons, the vote buttons and small
dots and arrows meet contrast and tap sizes. Guide cards on the home page and /blog draw the post's own card photos (`PostCover`) in
place of its 500 KB share image: 3 MB off the desktop home page. The share image itself is unchanged.

Released the same day instead of with the weekly build: the owner tapped "Release OP today" (2026-12-22).

## 2026-12-22: The first line of a pre-order page answers the question (AI answers)

Bill, 22 Dec: "Im starting to realise how important AEO is so we need to focus". Studies of ChatGPT's own index this month found that
its free, instant answers use a page's title and about 200 characters from its heading on, and open no page at all. `/preorders/eb06`
is the page its reader opens most here after the home page, and it began "EB06 is "Extra Booster East Blue", an extra booster set.
Nothing has shipped yet, so every seller is simply picking an opening price…": no price, no day, no name to credit.

- A pre-order page now opens with the cheapest open STORE booster box, where, the day we read it, and who checked (`preorderAnswer`,
  `lib/preorders.ts`); no store box open says so, and never names eBay or TCGplayer in its place. The paragraph under it is shorter
  and gives the release date.
- `/sealed` opens with the count in stock, the day of the last import and the lowest booster box price. The answer lines sealed, card
  and released-set pages already had now say "OP Compare" where they said "we"; the released line's day is the day the older of its
  two rows was read.
- No title, heading or link changed (Google freeze to 25 Dec).

## 2026-12-22: The Hot 100 opens on its chart, a misread price is no rise, and the Buy buttons look like buttons

Bill: "we need to 1. understand why our sites wer eperforming well before / 2. Implement changes to help us reach a higher peak". The
best week the sites had came from ranked lists opened on a phone, so every such list was opened on one.

- **`/hot-100`** was names and percentages, cut short, with no picture. Each row now has the card's photo, its whole name, the price
  that rose (TCGplayer's market price), the rise, and a Buy button with the cheapest copy in stock in the visitor's market
  (`RisePrice`, `MoversBuy.tsx`). The first card is 287 px down a phone. The weekly email box stands after the tenth row; the share
  button and how it works stand under the chart. Title, h1, description and address are unchanged.
- **A misread price is no move** (`moveOver`, `lib/history.ts`, used by the import for the 7- and 30-day figures, so every list, chart
  and card page follows). The manga Portgas.D.Ace (OP02-013) read $54.56 from 14 November to 16 December between $1,700.00 and
  $1,336.67, and led the Hot 100 and `/movers` at +2,349.9% when it came back. A four-fold move is left out only when the card's own
  record contradicts it. A plain cap would have hidden the best real stories of the season: PRB02-005 did go from $2.11 to $14.52 in
  a week. Of 114 four-fold weeks on record, three are left out, all misreads.
- **`btn-buy` and `btn-soft` had no style here.** Both came over with markup from the sister sites (20 November, 5 December), so every
  Buy on `/movers`, "Buy on TCGplayer", and the eBay Buy at the top of a card page and in the sticky bar were plain words. `btn-buy` is
  the site's red button now; the eBay ones use the class a store's button has there, as the 5 December decision meant.
  `tests/buttons.test.ts` fails on any button class with no style.
- `tests/hot100.test.ts`, `tests/history.test.ts`.

## 2026-12-22: Released the same day, on the owner's yes

The owner asked for one urgent release of everything merged on 22 December ("When all pending tasks are done do an urgent deploys of all
these changes"), rather than waiting for the next scheduled build. This entry is that release; no code changes with it.

## 2026-12-22: The home and sale pages open with a price, a store and a day

- We counted which pages ChatGPT opens for its users on every site (Vercel's own request counts, 24 hours to 07:00 UTC). Home pages lead,
  57 times in the day here, and ours held no price and no day in the first 200 characters, which is all its free answers read.
- `homeLine` (`lib/answer-lines.ts`), on `/` and each country's home page: "Cheapest EB05 One Piece Heroines Edition Vol.2 Booster Box in
  US stores on 22 December 2026: US$174.99 at Gamelandia." The released box people want most (`rankSealed`) whose lowest store price a
  second store backs up (it asks at most a fifth more). Never eBay or TCGplayer, a pre-order, a stale row or another country's price. No
  such box, no line: Singapore has none today. It is one HTML for everyone, so `/` states the US price and says "US stores".
- The line follows "Booster boxes, cases and decks at the best price", and the sentence after it is shorter to make room. The hero still
  hides it on phones and short laptops, as before.
- Boxing Day, January sales, Lunar New Year and Valentine's pages name the two deals people want most, or the home line on a day with
  none. Their table shows the 30 most wanted of everything under market; it showed the 30 widest gaps, nearly all promo and judge packs.
  What the sale is moved under the lists.
- Titles, headings, descriptions and links are unchanged (Google's freeze to 25 December). `tests/answer-lines.test.ts`.

## 2026-12-22: The quick view's first screen shows a whole shop button

Measured on the live site on 22 Dec (iPhone SE 375x553, iPhone 390x664, tablet, laptop 1366x657) after the "View deal at" button left the quick views: on a phone the first screen of the panel had no whole shop button. Sealed: the watch button with its Plus note and, on phones, the price history stood above the rows; the watch button now follows the rows on every screen, and below sm the history follows them too (from sm it still leads, owner 2026-11-17). Cards: on a phone the photo is a thumbnail with the full-page button beside it. No button and no ad was added. Not measured locally (the site needs its database to render products): to be measured on the live site after the release, as RiftCompare's twin change was.

## 2026-12-22: A store that ships nothing is no longer the cheapest

- Five stores here say on their own pages that they take no online orders or post nothing (Columbus Card Shop: "Our online store is not
  currently accepting orders"), while their feeds say "in stock". One of them was the lowest price on 74 products, and two were the first
  deals the January sales page would have named.
- DexCompare and MTG Compare open a page of every shop they read and publish the ones that say so (`data/public/closed-shops.json`). The
  store import reads both lists (`lib/closed-shops.ts`) and writes those stores' rows as sold out, as TCG Prices and WargameCompare do.
  An entry lapses 72 hours after the shop last said it; a list that cannot be read closes nobody. Undo: the last block of `importStores`.

## 2026-12-22: The Hot 100's link shows its five cards

- A week's Hot 100 post is a link post, and Reddit, Discord and X draw the link's own picture beside its title. `/hot-100` had none of
  its own, so every post showed the site's general price guide. Ranked lists brought the network's best week (16 to 22 November): MTG
  Compare's Hot 100 alone was opened on 4,717 phones.
- `src/app/hot-100/opengraph-image.tsx` (`hotOg`, `HotImage`) draws the chart's top five: art, place, seven-day rise, market price,
  and the day the prices were read. The rows are the page's own (`pickHotRows` reads `hotCards`), so a place in the picture is the
  place on the page; a card without art is passed over and its place kept. Under five cards it draws the week's movers instead.
- Drawn at most once a day from the image loaders, like every share image (owner, 2026-10-14). `tests/og.test.ts`.

## 2026-12-22: Second release of the day, on the owner's yes

The owner picked "Release now" when asked whether to release what merged after the first release of the day or wait for the next scheduled
build. This entry is that release; no code changes with it.

## 2026-12-22: A shop's page says which language its box is, and the import reads it

- The lowest European price of the OP-13 box (€299.90) was the French print. Its title ("One Piece - Display 24 boosters OP-13 :
  Successeurs") and its address name no language; the page's own text does: "Langue : Française". The same shop sells the English box
  under the same style of title with "Langue : Anglaise". Five more led their products the same way: Double Pack Sets 11, 12 and 13 and
  starter decks ST-20 and ST-29.
- `foreignByLabel` (`lib/match.ts`) reads only a label ("Langue", "Language", "Sprache", "Lingua", "Idioma", "Taal", then a colon) that
  names a language first. A label naming English as well is no refusal, a title that says English outranks the label, and a language
  word anywhere else in the text counts for nothing.
- Run over all 482 Shopify stores before merging (107,070 listings, 71,222 matched): 2,821 carry such a label, nearly all refused by
  title already, and 56 more go, every one a French, Japanese or Chinese print from seven European shops. No store outside Europe loses
  a row. The text comes with the listing (`body_html`), so no store is asked for anything more.
- Undo: drop `foreignByLabel(meta.body)` from `matchStoreProduct`. `tests/match.test.ts`.

## 2026-12-22: One "most valuable cards" post for Starter Decks 37 and 38

- The weekly new-set check found both decks (18 December) priced and without a value post. TCGplayer lists a special printing of all 34
  cards, and on the day those held 93% of the value, so `/blog/st37-st38-most-valuable-cards` covers both decks and answers "deck or single?".
- It is its own post, not a `SET_VALUE_SPECS` row: that shape talks about Manga Rares, SPs and booster boxes, none of which a deck has.
- Bandai's pages list a 3-card Bonus Pack without saying what it holds or any odds, so the post says that is unknown.
- The two Leader guides link to it.

## 2026-12-22: Closed shops, from one daily list of every shop

- The rule of this morning (a shop whose own pages say it posts nothing is sold out here) knew only the shops DexCompare and MTG Compare read. A
  read of every shop on our lists found more, and here they led the most prices of any site: Atomili ("Order online and pick up at the
  counter"), CardRush UK ("for local pickup only at the Newcastle store") and Evolution Trading Cards ("collection from store only") were the
  cheapest on 559 cards and products and the only shop on 80. With them in the list Trafalgar Law OP01-002 is £362.75, not £324.
- RiftCompare now asks every card and wargame shop once a day, on its home page and shipping policy, and publishes one list (`closed-shops`
  branch of TCGEmpire). `lib/closed-shops.ts` reads it beside the two it had. Same terms: only the shop's own words, 72 hours, a list that cannot
  be read closes nobody.
- **A shop may post some things only.** Game Grid Lehi posts single cards and nothing else ("All other items we are unable to ship"), so the import
  asks for cards and sealed products apart: its cards stay, its boxes are sold out.
- `tests/closed-shops.test.ts`. Undo: the `EVERY_SHOP` line in `loadClosedShops`.

## 2026-12-22: Box, pack and card pages say the price before the name

ChatGPT's own index keeps about 200 characters of a page, from the heading on, and that is all most of its answers read. Our product pages say
the name in the heading, the set and its release day under it, and then said the name again before the price. Measured on today's snapshot:

- **455 sealed pages** (`sealedLine`, `lib/answer-lines.ts`): on 106 the price stood past 200 characters, and 295 had no sentence at all because no
  US store has them, only TCGplayer. The line reads "As of 22 December 2026: US$3.99 at … is the cheapest price in US stores for OP18 …, in stock at
  12 stores OP Compare tracks." None is past 200 now. Without a store TCGplayer's price answers ("US$3.50 on TCGplayer for …. No US store OP Compare
  tracks has it in stock."), and 39 products with no price at all have no line.
- **"in US stores", never "in the United States":** on 93 products TCGplayer's own row on the same page asks less than the shop the line called the
  cheapest. Its price now stands beside the shop's: "(US$3.50 on TCGplayer)". eBay and Amazon stay out of the line, as before.
- **7,438 card pages** (`cardAnswer`): past 200 on 1,514, now on 3 (names over 80 characters). Same facts, same rows, new order.
- **/movers** opens with the week's biggest rise and fall and the day (`moversAnswer`): the first card of the page's own two lists.
- Text under the heading only: titles, headings and descriptions are unchanged (title freeze to 25 Dec). `tests/answer-lines.test.ts`,
  `tests/card-answer.test.ts`.

## 2026-12-23: The home page's link shows five real cards

- The picture Reddit, Discord, X and WhatsApp show for a link to the home page, a market's home and every page without a picture of its own was, since
  2026-10-16, the data-free price guide: an empty table with grey bars. A look at the live pages found it.
- It is still ONE static file, so nothing is drawn on a visit. It now shows Nami, Zoro, Luffy, Shanks and Trafalgar Law in TCGplayer's own photos (the
  official pictures, Bandai's "SAMPLE" mark included), the site's name, what it does and the six markets. No price: nothing refreshes a file.
- `scripts/draw-home-picture.tsx` draws it from `HomeImage` (`lib/og/compose.tsx`). The photos cannot be reached from the work container, so it was drawn
  in a one-off GitHub Actions job on the branch and looked at before the commit. A photo that does not load stops the script and leaves the file as it was.
- A 256-colour PNG of about 230 KB: WhatsApp shows no picture over 600 KB. `tests/og.test.ts` pins the size, the file and that the alt text names the cards.

## 2026-12-22: A listing under a product's name that is something else, and two shops that sell another print

Thirteen of our lowest sealed prices were not the product: a US$17 single card as Starter Deck 4, a €5.95 release-event pack as the OP-12 pack, packs
opened on a live stream (EB-01 US$37, PRB-02 US$19), a C$24.99 event ticket as Starter Deck 37, a C$14.95 deck without its box, a Dragon Ball pack as
Starter Deck 2. The matcher reads WHICH product a title names. Nothing asked whether the listing IS that product.

- **`lib/stray.ts` asks it**, after a sealed match and only to refuse: another game, a single card (every option a card condition, a card's number, a
  card's whole name in front), opened on a stream, an event or its pack, not posted, a deck without its box, damaged, a cover for it, several of them, one
  pack of it. A word in the product's own name is no reason ("Tin Pack Set"). All 9,588 sealed listings of the 502 shops were read through it:
  355 refused, 132 of them in stock. The miss is `sealed-stray` in the store report.
- **A listing's options** (`ownOptions`): the box, its packs and the case are often one listing, and the cheapest option, the pack, stood for the box. The
  price band then dropped it, so the shop's real box price was missing, or showed wrong where TCGplayer has no price. The options that name the product's
  own unit are priced; 78 listings change.
- **Language**: German and Dutch endings ("Koreanische Version", "Koreaans"), "(JAPAN)" (not "MADE IN JAPAN", where an English card was printed), and an
  option that is a language: Eldar TCG's 73 French cards ("Français / Near Mint") were priced as the English ones. A sentence of the page about its own
  goods ("Cartes Officielles Japonaises", "10 cartes en japonais") counts only where the page names English nowhere (`foreignBySentence`).
- **`defaultPrint` in `lib/stores.ts`**: Cartes Pokémon ships its cards "en direct du Japon" and calls its boxes "Cartes Officielles Japonaises", but its
  4,549 card titles name no language; it led Europe's price on 271 cards. LorenZone's own cards are the French ones. There a listing counts only where a
  title, an option or the page's label says English. The shops stay on the list, so their store pages do too. Only for a shop that says so itself.
- **One shop, one product, two prices** (`listingBySetName`): Collectors Emporium asks US$214.99 for the OP-18 box and US$114.99 for "God Rule OP-18 (Box)",
  the Japanese set's name. When two listings are over a quarter apart and one alone carries the set's name, that one is priced. A Japanese set name
  alone refuses nothing: four other shops sell the English box as "Fist of God Speed".
- Checked before the merge: old code against new over all 502 shops (632 of 670,380 matched listings change, all read), then the last version over every
  European and Canadian shop again: beyond those two only 12 listings differ, seven of them English cards the first version had refused.
- Undo: the two `isStray` lines, the `foreignBySentence` and `defaultPrint` lines (`lib/match.ts`), the `ownOptions` and `listingBySetName` calls
  (`lib/import.ts`). `tests/stray.test.ts`, `tests/match.test.ts`.

## 2026-12-23: eBay is asked for English copies, and a cheap box has to be the box

The eBay row stands first in every price table. The photos of 187 doubtful first rows were read by eye (single cards under 62% of TCGplayer's price, boxes
under 72%, Europe's rows with no English word in the title). 44 of the 111 cheap cards were not the card: 43 Japanese or Chinese copies and a proxy, under
titles that say neither. So were 23 of 53 in Europe, and 17 of 23 boxes and decks (8 Japanese, 7 decks without their box, a French one, an acrylic case).

- **The language is in a field beside the title.** eBay's search takes it (`aspect_filter`, inside its card games category 2536), so the US, the UK, Australia and
  Canada are asked for listings filed as English, at no extra call. One listing in twenty there leaves the field empty, and those were mostly
  Japanese or could not be told. Matched products in 66 pairs asked both ways: US 16 and 16, UK 14 and 14, Australia 14 and 13.
- **Europe leaves it empty half the time.** It is asked for everything first, and a second time for English only when a title that does not say English could
  become the row (54 of 76 doubtful pairs). A listing counts when the field or the title says English. All 48 titles there with a bare "EN" or "ENG" were
  English cards. eBay has no value for "not stated": `{Not Specified}` is ignored and returns everything.
- **Europe is asked for its own sellers** (`itemLocationRegion:EUROPEAN_UNION`). It was asked for the world and the rest thrown away: a page of a hundred was
  full of Japan before it reached Germany (13,234 listings a pass).
- **A sealed row asks at least 70% of the lower of TCGplayer's price and the cheapest shop** (`SEALED_FLOOR`; it was half of TCGplayer's). Of 1,284 stored rows
  thirteen asked less, and none was the product. No such floor for cards: real English copies sit in the same low band, played ones above all.
- **Refused by their words:** "(read description)" (it led the UK on Koby EB04-044 at £384), a box "Open Live", "UNSEALED" or "Dinged", a deck "Deck Only" or
  "DECK BLOCK ONLY", "ProxyFoil", "miscut", and the language written another way: Jap., giapponese, japonés, chinesisch, "OP-10-J", "(JP)", a flag.
- **What the new search picks for the same doubtful products:** 178 of 215 have a row (28 of the 37 without one are in Europe). 138 photos read: 125 English, 13
  Japanese that their own seller files as English, none of them in Europe (48 rows, all English). Nothing in the listing tells those 13 apart, so they stay.
- Undo: the `aspects` line in `ask` (`lib/ebay-import.ts`), `SEALED_FLOOR`, the `EBAY_READ_ON` and `EBAY_NOT_AS_SOLD` lines (`lib/ebay-match.ts`).
  `tests/ebay-match.test.ts`, `tests/ebay-client.test.ts`, `tests/match.test.ts`.

## 2026-12-23: The lists open with a price

A free ChatGPT answer is written from a page's title and about the first 200 characters from its h1 on (22 Dec). Product and card pages have answered there since
then. The lists its index reads most (market index, graded prices, price guide, compare pages, pre-orders, sets) still said what they are instead.

- **Lists of cards** (`/price-guide`, `/browse`, `/cards/all`, `/singles`, the compare pages) name one of the 24 cards visitors search for most, its lowest price,
  the store, the number of stores and the day, then what half of the cards in stock cost (`cardLine`, `lib/wanted-card.ts`). Passed over: a price no second
  store comes within a fifth of, and a card eBay sells for less than every store. TCGplayer counts as a store here, as on the card page.
- **`/sets` and `/preorders`** name the newest or the next set, its day and its box (`setLine`). `/release-dates` starts with the next set. `/leaders` says what half
  of the Leaders cost, `/cards` the median price of each printing, `/market` where the index stands and what one of each of its cards costs, `/hot-100` its week.
- **`/graded` had dropped its cheapest cards.** The list stopped at 250 while 434 cards had a slab for sale in the US, and it said "every card". The cap is 600
  (`GRADED_GUIDE_MAX`); a list that reaches it says nothing about "half". The line names a searched card's PSA 10, never one asked under the ungraded price or
  at over ten times it.
- **The home and sale pages** no longer name a box as the cheapest when TCGplayer has it for less (`worthNaming`).
- **Every post** says its first statement under its title, above the byline and the photos; "The short version" keeps the rest. Statements about today's prices
  carry the day.
- **Two posts were empty.** The most valuable cards of both Premium Boosters asked the catalogue for "PRB-02" and "PRB-01"; TCGplayer now writes PRB02 and PRB01.
  `setByCode` reads a code with or without its hyphens.
- **Phones:** an intro with an answer shows that answer whole and folds its explanation under "How it works" (`HubIntro` `lead`), where two cut lines stood.
- Undo: take `cardLine`, `setLine` or `lead` off a page; `GRADED_GUIDE_MAX`; the `summary[0]` paragraph in `ArticleView`. `tests/lists-open-with-a-price.test.ts`.

## 2026-12-23: Boxing Day sales take over from Christmas Eve

The owner, 23 Dec: "We need to start re theming the site for boxing day", "I don't think any of the Christmas theme is going to
convert to any money as none will be buying at this time", "We want to leverage as much boxing day promotions as possible".

- **The sale calendar (`lib/offer-calendar.ts`, the same file on every site):** `boxingDay` now runs 24 to 26 December in the
  visitor's own time (Amazon AU and many AU and UK shops open their Boxing Day sale on Christmas Eve), labelled "Boxing Day
  sales"; 27 to 31 December is "Boxing Week" (`afterChristmas`). The bar under the header (`OFFER_BAR_PHASES`) now shows on
  Boxing Day, through Boxing Week and in the January sales' first week (`newYear`, 1 to 7 January), still without the paid button.
  On a site with a Boxing Day page the bar links it on Boxing Day too (`hrefs.boxingDay`).
- **The Christmas look ends on 23 December** (`lib/season.ts`): the hat, the red and green line and the gift card go on Christmas
  Eve, three days early. No palette, snow or new decoration replaces them: the winter look test (wt1, 21 Dec) lost buy clicks.
- Copy says only what is true: Boxing Day sales, our own prices today, TCGplayer's standing offer. No invented discount.
- Undo: `if (d >= 24 && d <= 26)` back to `d === 26`, `OFFER_BAR_PHASES` back to the three sale days, the Christmas window back to
  26 December. Pinned by `tests/offer-calendar.test.ts` and the season tests.

## 2026-12-23: A set's page opens with its most valuable card and its box

The set pages were the last kind of page ChatGPT opens here without a price in its first 200 characters (4 of 4 on the live check of
23 December). They began with the release day, the number of printings and how prices are counted.

- **Under the heading now** (`setPageLine` in `lib/answer-lines.ts`): "As of 22 Dec 2026, its most valuable card is Sabo (Red Super
  Alternate Art) OP13-120, US$4,800 at TCGplayer's market price. Its booster box is US$389.75 at Common Lands, the lowest of 10 US
  stores." A starter set says its deck first, because its cards are worth cents; a set that is not out says its box "to pre-order" and
  no card. The day comes first: the longest headings are 90 characters.
- The card is the one the "Most valuable" tile already names. The box follows the rules of `setAnswer`: a store's price only when a
  second store asks at most a fifth more, eBay never. Where TCGplayer asks less its price now comes first ("US$12.97 on TCGplayer and
  US$17.99 at Wulf Gaming"). Romance Dawn has two boxes, so its line names neither.
- The two paragraphs below are one, and shorter. Titles, headings and descriptions are unchanged.
- Read on all 92 sets in the six markets (snapshot of 22 December): 89 have a line in each, with the price and the day in the first 200
  characters on every one. The other three have no cards and no box to price.
- Undo: take `answer` off `app/sets/[slug]/page.tsx`.

## 2026-12-23: Link pictures are JPEGs, light enough for WhatsApp

WhatsApp asks for link pictures "under 600KB in size" and says a link may otherwise be "not previewed"
(https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews/). The Hot 100's, the one we share most, was 792 KB.

- **Why it was heavy:** `next/og` writes PNG and nothing else, and card art makes a heavy PNG.
- **Now** `ogResponse` turns every drawing into a JPEG of quality 88 (`lib/og/jpeg.ts`, the same file as RiftCompare's; `jpeg-js` is all
  JavaScript, so there is no binary for the build to pack). Built on GitHub's runner from today's snapshot with the real card photos, asked
  one by one and looked at, 25 pictures weigh 87 to 245 KB (the Hot 100's is the 245). The home page's picture is a finished file and stays
  a PNG of 232 KB.
- **A drawing that fails** gives the plain fallback picture for a minute, as a failed read already did: the routes now wait for the drawing
  inside their `try`. The two fixed pre-order pictures throw instead, and Next keeps its last good copy.
- **The watchdog asks for `/hot-100/opengraph-image`** and is red when no picture comes back. RiftCompare's links went out without one for 15
  hours on 22 December and nothing said so, because the pages themselves looked right.
- **A pre-order page's picture says "store prices" once the set is out**, and so does the description beside it. OP18's still said
  "pre-order prices" a month after its release and EB05's two months after, under a page title that had changed on the day.
- `tests/og.test.ts`. No address, title or heading changed.

## 2026-12-23: Tables show their price on a phone

A table was as wide on a phone as on a computer: 480 to 760 pixels in a page of 360. The reader saw the name and had to push the table
sideways to find the price, and nothing said there was one. It was so in nearly every guide, in the price guide of every set page, on the
leader, market, rarity, graded, release and sale pages.

- **Below 640 px a row is two lines** (`.pt` in `globals.css`): its name and the number people came for on the first, the rest small on the
  second, each after its column's name. The table's own HTML is the same at every width, so nothing is sent twice and a computer sees what it saw.
- **`phoneTable()` in `lib/phone-table.ts`** says which column stands beside the name. The column names travel once, on the `<table>`, not on
  every cell: the promo set's page is close to the 2 MB Google reads.
- **`SimpleTable`** (the guides) does it by itself from four columns up: the cheapest price, or else the last column, stands beside the name.
  `phone` names another one, or "each" where every column is a price of its own (one market each). Up to three columns fit as they are.
- **The graded guide** shows a phone only the grades that have a price, and the eBay link beside the card.
- Measured on every guide and one page of each kind at 320, 360 and 390 px: no table is wider than its box, and each priced row shows a price.
- `tests/phone-tables.test.ts` refuses a table whose width is not kept for `sm:` and up. No address, title or heading changed.
- Undo: `sm:min-w-[…]` back to `min-w-[…]` and the `phone` lines off a table.

## 2026-12-24: On eBay, "Full Art" alone does not say Alternate Art

The first eBay pass that asks for English cards only (23 December) was read by eye. The language is right now; one kind of wrong row was left. Shops write
"Full Art" for the Alternate Art, and the matcher reads it so. On eBay sellers put the words on any foil whose picture fills the card, so the ordinary Super Rare
"Nico Robin EB03-055 SR Foil Full Art" at US$9.99 stood first on her Alternate Art's page (market price US$31.93). Yamato EB05-046 and Nami EB03-053 were the same.

- **On eBay only**, a title that says the printing with nothing but "Full Art" is refused (`identityReject`, "full-art-only"), for the ordinary card as before and
  now for the Alternate Art too. "Alt Art", "Alternate Full Art", "Parallel" and the like count as before, and so does "Full Art" where it is the printing's own
  name (102 cards: 50 in the first Premium Booster, 50 in Starter Decks 29, 30, 37 and 38, EB01-037 and OP16-108).
- 15 first rows said "Full Art"; 13 name no other word in the 70 characters we keep of a title. Six of them asked under 70% of the card's price; the
  others could be either card.
- Stored rows go at the card's next search, within three days. Shops are read as before (`lib/match.ts` is unchanged).
- `tests/ebay-match.test.ts`.

## 2026-12-24: Cardland Market (US) added, sealed only

Its owner asked to be listed. A Shopify store in California, US dollars, whose `robots.txt` allows the product feed; its web shop has run since
August 2026. The One Piece collection held 32 products that day, about half in stock: English boxes, cases and special sets, some Japanese
boxes and five graded cards. No raw singles, so `sealedOnly`: a graded card there is never priced as a single, and the matcher refuses the
Japanese boxes. Postage stays `unmeasured` in `shipping-rates.json` until the next measurement.

## 2026-12-25: A bold Boxing Day band on the home page, with its own eBay and TCGplayer tiles

Owner, 25 Dec 09:40Z: "boxing day deals need to be more fancy and more ads for the websites to maxiamise our earning potential - we
dont want to miss it". From 24 to 31 Dec (`lib/boxing-push.ts`, the same as RiftCompare's) the home page shows a red band after the
sealed shelf: the visitor's market's real count of cards under TCGplayer's market price today (`savingsTotal`), a link to /boxing-day,
then the eBay and TCGplayer tiles, labelled Ad, under the page `boxing-home` (`InlineAds` `boxing` prop, still behind the traffic gate
`ADS_ON`). Browser-only tiles, nothing fixed, no pop-up, no "was" price, the h2 outline unchanged. Off on 1 Jan; read `boxing-home`
clicks on 27 Dec and 2 Jan, then delete `BoxingDayBand`.

## 2026-12-25: The full-screen hero, scroll motion, and one guides section

Owner, 25 Dec: "I like the old hero was better, where it's just one massive screen, and it filled up the entire screen. And I want more
scroll animations ... whilst keeping our ads there as well"; on RiftCompare, "why do we have 2 guide sections?". Ported from RiftCompare
(its DECISIONS.md, same day). It reverses the masthead hero of the 27 Nov design system and the short-laptop hero of 16 Dec.

- The hero fills the window under the header: the same h1, sentence, search and market switch, then a hand of five of the boxes
  buyers open most, with the visitor's price (`lib/hero-cards.ts`, `HeroCards.tsx`; boxes, not cards: TCGplayer's One Piece card photos
  are stamped SAMPLE), fanned open by the scroll, and the six ways in as one bar.
- `EditorialHub`, the second guides band at the foot of the home pages, is gone; `HomeGuides` after the first products is the one guides
  section. The creators pill left the hero (the footer still links /creators) and so did the second logo.
- One block near the end of `globals.css`, `show:start ... show:end`: gold and sea-blue light behind the hero and the top of every page
  (`PageStage` on card and sealed pages takes it from the product's picture); rows, tiles and headings settle into place as they come into
  view. CSS scroll timelines only, transforms only, never opacity, so nothing is hidden. Reduced motion turns it off. Delete it to undo.
- Unchanged: URLs, titles, h1, JSON-LD, ads, the Boxing Day band, the giveaway banner (it shows while a round is open).

## 2026-12-25: a TCGplayer price stays in US$ in every region (owner)

Owner: "even let's say if rifcompare is in Australian mode ... you can only buy it in USD and it ships to Australia. We should keep the
USD there. Like we should indicate it like in the native currency." TCGplayer's ad tiles (rails, inline block, phone strips, dock,
takeover, deals bubble) show the US$ price TCGplayer charges, written "US$" outside the US, and say so in the block's note. This reverses
the ≈ conversion of 2026-12-10 (his earlier ask); a price in a currency the shop does not charge is not a price anyone pays. The history
chart's TCGplayer line is still converted, and labelled so: two currencies cannot share one axis. `tests/ad-native-currency.test.ts`.
Here the same goes for TCGplayer's reference row on the price board and in the quick view, and for the cart line it adds (the cart totals each
currency on its own). Figures that rank or compare across stores (deals, last known prices, collection values) stay in the visitor's currency.

## 2026-12-25: Bronze, Silver, Gold, Diamond

Owner: "Bronze is free tier. Bronze, silver, gold, and then diamond ... diamond is the LGS functionality, and it should be quite a lot
more expensive ... silver should start at our lowest price currently, and then gold should include some more features and cost a bit more",
with a Premium drop-down in the navigation, on phones too, on every site.

- Silver is what Premium was, at its price (US$4.99, 5.99 for new buyers from 1 Jan). Gold US$9.99 / 79.99 a year. Diamond US$79.99 / 799.99.
  The `premium` key stays in code, database and Stripe, so no member changes. Two plans under Gold would make five columns, so Plus
  (US$2.99) is not sold to new buyers; a Plus member keeps it at its price until they change it.
- An upgrade bills the difference now and is refused whole when the card fails (`pending_if_incomplete`). A downgrade is Gold to Silver only.
- Gold: nine lists over the stores' own daily prices. Diamond: a pricing report and stock gaps for one shop. Built here because the
  shared account on the other sites is not OP's. TCGplayer's and eBay's figures stay out: their terms do not allow a paid tool on them.
- `data/gold/seed.json.gz` starts the history from the snapshot branch's past; the lists that need weeks fill as days pass.
- No money-back line (the sisters' terms have it, OP's do not), no "ad-free" (page ads stay), no invented reviews.

## 2026-12-25: The sitemap offers fewer, better pages with true dates (owner: "completely redesign the way we get SEO"; "make sure we redesign the other sites too")

- **Pages for shops, partners and lawyers are not offered** (contact, creators, widgets, embed, advertise, list your store, legal), nor the Black
  Friday and Cyber Monday pages outside 1 October to 7 December. They stay live, linked and allowed. One list: `lib/sitemap-rules.ts`,
  `tests/sitemap-rules.test.ts`.
- **A date is the day something changed.** Every address said "changed today", which teaches Google to ignore the date. Only the lists rebuilt from the day's
  prices keep it (`DAILY_LISTS`). Cards, sets, sealed, shops and guides carry none: no change date is recorded here.

## The sign-in page: a pale, drawn panel (2026-12-25)

Owner: "I hate the block on the left where it's just one solid color … it should be a lighter color … even in like dark mode". The panel beside the sign-in form is pale in both themes, with drawings (`JoinArt.tsx`: sealed boxes, cards, an alert envelope) on layered washes of colour; its palette is the `--join-*` list in the `join:start … join:end` block at the end of globals.css. Never one flat colour, never red. On a phone the form comes first and the panel after it.

## The card database and the lists: the picture is the tile (2026-12-25)

Owner: "the other pages can be designed so it's much nicer … probably a better one for SEO as well … we got to redesign all the other pages". On
/browse, the set, colour, rarity and type pages a card is its picture on a soft light of its own colour, with no box around it; on /sealed a product is
its photo on a lit plate. The filters people use most (set, colour, price; on sealed the type, in stock, price) are pills above the cards
(`list/FilterDeck.tsx`, `list/SealedDeck.tsx`); everything else opens in a sheet ("All filters", `list/FilterSheet.tsx`), so the cards take the whole
width. `WallView` switches between pictures and a price list (CSS from `html[data-wall]`, remembered in the browser). /sets shows each set as its box
with its dearest card, and a product with no photo yet as a drawing of the shape it is sold in (`list/TypeArt.tsx`, ours, never a maker's box). A card tile gets one
market's price only (`lib/tile-card.ts`). The long text sits under the cards, and /browse links to every set and colour page there. All of the styling is one
block in `globals.css`, `wall:start … wall:end`.

Unchanged: every URL, title, h1 and JSON-LD, the filters and what they do. The eBay search panel on /browse is one line and stays above the cards.

## 2026-12-25: US visitors read "After-Christmas deals", not "Boxing Day"

Owner: "I'm really focused on the US." Americans do not shop "Boxing Day"; the days after Christmas are after-Christmas sales. The deals
band and the offer bar keep their dates, deals, links and placements, and only the name changes for the US (`pushForMarket` by the
market on the page, `usTimeZone` in the offer bar, which knows no market). Canada and every other market keep Boxing Day and Boxing
Week. The page stays `/boxing-day`. `tests/boxing-push.test.ts`.

## 2026-12-25: The first visitor after a release no longer waits

A release and an import both empty the page cache, and the next visitor to each page waited while it was built. Timed on 25 Dec
minutes after a release: `/decks/<deck>` 3.6 and 8.1 s, the sale pages 2 s, `/cards/all` 1 s; half an hour later the same pages took
under 0.1 s. `scripts/warm-pages.mjs` now opens the main pages once, three at a time: the list in `scripts/warm-pages.sh` plus every
link on the home page, 90 at most. `warm-pages.yml` runs it after each production release and `import-prices.yml` after it refreshes the
site. It is not a build-time prewarm: nothing is prerendered, no route gained `generateStaticParams`, and these are pages visitors
open within the hour anyway, so the cost is the same renders a little earlier. Never fatal, and nothing depends on it.

## 2026-12-25: /premium is a member's dashboard (owner)

Owner: "for users who are already premium ... Can we design the premium dashboard a bit better? And like when they click premium, they
immediately enter the dashboard, and then within the dashboard, they have the option to like change the plan as well."

- **A member's /premium is their home** (`components/plans/MemberHome.tsx`, the same file on every site): their plan and its next date, four
  counts and a board from today's Gold file, their own watches, the alerts in their account, and every tool their plan opens. `/dashboard` sends
  them there. A visitor, a free account and a Plus member still see the plans; a Plus member's card stays above them.
- **Premium goes straight there.** In the header the word is a link for a member (hovering still opens the list of tools); the phone menu
  opens with "Premium dashboard".
- **"Change plan" opens the plans in place.** Up to Gold, over to yearly, down from Gold to Silver, and keeping a plan that is set to end all
  happen on the subscription the member already has, behind a second press that says what happens to the money. Never a second checkout.
  The steps are the routes OP already had (`/api/premium/upgrade`, `downgrade`, `switch-to-annual`, `resume`).
- A Silver member sees the free top rows of the Gold tools, labelled so. Only shops' own prices and shop counts, as in the tools.

## 2026-12-25: Product, set and guide pages: the photo leads

Bill, 25 Dec: "Now we've got to focus on our other pages ... So yeah, we got to redesign all the other pages of our websites now
that we got the homepage right."

- **Card and box pages.** The card stands on the page lit in its own colour and a box on a bright plate, the name and the price are the large things beside it, and only the price table keeps a panel. What is read (about, questions, details) has a hairline above it instead of a box.
- **Set page.** The set's three dearest cards are fanned beside its title on wide screens (`SetFan`).
- **Posts.** The card photos stand on a soft gradient. The buy buttons of the sealed test (read 28 Dec) are untouched.
- **Unchanged:** addresses, titles, headings, structured data, price tables, paid rows and their order, ads.
- Styles are one block, `stage:start ... stage:end`, near the end of `globals.css`.

## 2026-12-25: a Boxing Day guide that answers "is it cheaper than Black Friday?"

Owner: "We need some boxing day guides to capture SEO for our websites that should be indexed ASAP". `/guides/one-piece-boxing-day-sales-2026`
is one address for both names of the sale (Boxing Day in Australia, the UK and Canada; after Christmas in the US). `/boxing-day` lists the
deals; the guide answers the buying question. Today's price is live (`SealedLite.low`, stores only); the Black Friday one is a fixed table in
the post (`BLACK_FRIDAY_LOWS`), taken from TCG Prices' daily record of the same stores, because the price snapshot keeps no store low per day.
A gap of 40% or more shows no row. The two pages link to each other.

## 2026-12-23: Four pruned pages are back in Google

Bill: "I'm sure there's stuff we can revert back to when we were doing things correctly." Every drop was laid beside what we changed that day.
OP Compare's came on 20 November, in the last days of Google's November update, 13 days after our nearest index change, and most of the old
top pages are "crawled, not indexed": no change of ours explains it, so there is no single one to undo.

The prune of 3 December did go too far on four pages. `/cards/printing/treasure-rare`, `/cards/trait/elbaph`, `/cards/trait/supernovas` and
`/keywords/when-attacking` were among the 40 pages Google showed most from 20 October to 24 November, and two were still indexed today.

- `PRUNE_KEPT` in `lib/pruned.ts`: they ask to be indexed again and are in the sitemap. The other hubs stay noindex.
- No address, title or heading changed. Undo: empty the list.

## 2026-12-26: The inbox audit prints no visitor's words, and can close worked store suggestions

Bill asked for every website inbox to be actioned and closed. This repo is public, so `inbox-audit.yml` now prints only each open row's id, date and what
it is about, never a message, subject, note or address: read those on /admin/messages. Its `close` box runs `scripts/close-inbox-items.ts`, which
closes the store suggestions named in its list (shop address and day sent) with the outcome each one earned, and nothing else. The four open ones were closed on 26 Dec.

## 2026-12-26: No star rating on the home page (owner)

Bill: "I think we can get rid of our rating from our website homepages - i think its pointless for now. 39 is too few and a rating
under 4.5 isnt particularly good". The home page no longer shows the score or the reviews beside it. Visitors can still rate the site
from the footer, and the scores keep being collected, so the block can come back when the number helps. `ReviewsSection` stays in the code, used by no page.


## 2026-12-26: One lost script file no longer blanks the page

Google's live test of a DexCompare page (same Next.js version, 25 Dec) came out as an empty `<body>`: two script files did not load and React
wiped the page the server had sent. Broken on purpose, 19 of 26 files blanked a YGO Compare page and 11 of 15 a FigureCompare one.
`src/lib/keep-page.ts`, an inline script first in `<head>`, keeps the page as sent when a `/_next/` script fails and puts it back if it is wiped.
Every browser gets the same; it does nothing while nothing fails. Not proven to be why Google leaves pages out. `tests/keep-page.test.ts`.

## 2026-12-26: the Premium button on a phone

Owner: "the premium button on mobile is still a bit glitchy". Tapped on every site in an iPhone browser. Rules that came out of it:

- **An open menu survives a small scroll.** It used to shut after 3px, which is a thumb resting on the screen. It shuts after 80px of page scroll, a tap outside, Escape or a second tap on the button.
- **On a phone the menu is a sheet from the header to the foot of the screen.** Its own list scrolls, never the page under it, and "See Premium plans" stays in reach above any bottom bar.
- **A star button opens the same menu;** it does not jump to the plan page. The button never sits on another control or disappears on a common phone size.
- Check it by tapping and scrolling at 360, 393 and 430px, not from a photo. `tests/premium-menu-phone.test.ts` pins the parts a test can read.

## 2026-12-26 — /boxing-day opens as a poster, with its own link picture (owner)

Owner, 26 Dec: posts must link to "a Boxing Day like landing page … very nice, very cool … very understandable, and very artistic and graphic", and
"the link thumbnail should also mention Boxing Day". The address is unchanged and the day's live deal lists stay under it.

- `components/boxing/` draws it (the same files on every card site; styles in `boxing.css`, imported by the page, never by the component).
  `content/boxing-day.json` holds each product's cheapest in-stock shop, read on the shop's own page on 26 December, beside our lowest price of
  Black Friday weekend. From 27 December 06:00 UTC the site's own lowest price stands in (`withLivePrices`); one far from what we read is left out.
- Never a "was" price, a countdown or a converted price: a higher price says so ("Cheaper on Black Friday").
- `/bd26/link.jpg` is one fixed picture (the open box, "Boxing Day", the site's name) and names no price. The cut-out product photos in
  `public/bd26/` are drawn once for this page, like the other share pictures; product pages still hotlink theirs.

Same day (owner: "make each thumbnail a different graphic rather than a standard one"): this site's link picture is its own drawing (`public/bd26/link.jpg`), under a new file name so no app keeps the first one. Never reuse another site's.

## 2026-12-26 · The phone header is one row, and Premium is one steady button

Owner: "Premium is still super glitchy on mobile phones and also I don't want two rows for the header. Fix pls".

- One row on a phone: logo, Database, Premium (its star or medal until 430px), search, flag, Sign up or the account, menu. The search
  button lays the same box over the row (`PhoneSearch`); the home page's hero shows its big search on phones again. The cart is in
  the bottom bar, "Log in" in the menu (Sign up opens the same screen).
- What glitched: the button was a `<button>` until the account answered, then a wider link in its place, so it moved under the finger
  and a tap in between was lost; and its panel was fixed inside a blurred header, which is the box such a child is placed in.
- `PremiumMenu` is now ONE link for everyone, the same width before and after the account answers (this browser remembers the last
  plan). For a visitor a tap opens the list; a member goes to the dashboard. A tap before the scripts arrive still leads there. The
  list hangs from `<body>` and on a phone is a sheet under the header with its own scroll. `tests/premium-menu-phone.test.ts`.

## 2026-12-27 · A set Bandai has announced gets an early page before TCGplayer lists it

Owner said yes to three ideas from the day's news; this one is PEB-01 "The Drawing of Your Dreams" (Premium Extra Booster, 23 April 2027).

- The automatic pre-order page needs TCGplayer's group, which comes weeks after the news. `lib/announced-sets.ts` holds what the publisher's
  own product page states (day, pack price, cards in a pack), and `/preorders/<code>` draws `AnnouncedSetPage` from it. It shows no store
  price, no box price (Bandai has not said how many packs a box holds) and nothing second-hand.
- When the catalogue has the set, the automatic page takes the same address over with no edit; if TCGplayer writes the code with a hyphen,
  the early address redirects to it. So an entry can stay. The hub, /release-dates and the sitemap list it until then.
- `PEB` is a set code now: `setKind` files it as an extra booster, titles naming it are read as that set only, and search joins "peb 01".

## 2026-12-28: Filters are all in view on a phone

A RiftCompare visitor on a phone could not get at the card filters ("il est plutôt difficile d'accéder aux différents filtres des cartes en
haut"). Checked on every site at 360 and 390px: the card list showed 2 of its 12 or so domain/colour and price pills and 2 of its set pills beside "All filters"; the rest ran off the side with nothing to say so. Bill asked for the fix on every site at once.

Below 1024px those rows are replaced by one button per kind of filter, all in view in two short lines, and "All filters". Each opens the
same sheet at its own part, with every part open and two choices to a line; the one-tap price ranges are in the sheet. From 1024px the pills
stay and wrap instead of scrolling. The query string, headings and links are unchanged (`tests/filters-in-view.test.ts`).

## 2026-12-27 · dfn1: "Flip Finder" cut early

The 20 Dec cut rule fired on the pooled Rift + OP read: buy clicks deal 250, flip 196, arb 263 (goal counts at the coin's even split,
flip -22%, p 0.007; OP alone 65 / 28 / 72). `DFN1_FLIP_END` in `lib/deal-finder-name-boot.ts` (the same as RiftCompare's): from
2026-12-27 09:00Z a flip browser sees "Deal Finder" and is not counted. Deal vs Arbitrage Finder runs to 1 Jan.

## 2026-12-27 · Boxing Day look off, and the in-page ad where people decide

The owner, 27 Dec: "boxing day is now over so the sites should now go back to default theme with smarter ad placements".

- **Look:** the Boxing Day and Boxing Week dressing ends on 26 Dec (it was set to run on to 31 Dec, then a January sales bar). The deal band and its ad row on the home page are gone; the usual hero leads again.
  The `/boxing-day` and January sales pages keep their addresses and plain text links: Reddit posts point at them.
- **Ads, what was wrong:** the side rails and the phone top strip went off on 21 Dec, but the in-page TCGplayer block still hid itself on
  phones (for the top strip) and on wide windows (for the rails). Neither was there, so those visitors had no in-page ad at all.
- **Ads, now:** the block hides only while another TCGplayer block really shows (`phoneTcgHide`). On a product or set page it leads with
  that set's own products and names the set when three or more are from it, else "Popular sealed". One block a page, moved from the very end to
  right after the prices (product) or the products (set). Never above prices or content, never beside a buy button, never floating.
- **Kept off:** the top banner, the side rails and the eBay strips. Tags are unchanged (`tcg_phone`), so clicks compare by date: before 27 Dec
  against after. No A/B test. `/api/rail-sealed?set=<id>` gives a set's
  products first, one CDN copy a set. Still behind the traffic gate (`ADS_ON`).

## 2026-12-28 · Links to our other sites stop counting for Google

The owner's card, 28 Dec: "Yes, one site per game" (YGO, SWU, Fab, Gundam cards and release-date product pages hidden from Google only;
links between our sites stop counting; all stay open, and it can be undone). Why: a dozen of our sites carry the same prices of the same
products and mostly link to each other, and Google has taken most of them out whole. That this is the cause is our best reading, not proven.

- **Links between our own sites are `nofollow`** (the sister row under the home hero, the footer cluster and `/our-sites`, "Compare other TCGs" and the authors page). They look and work the same for people. Rift Compare's change waits for
  February (its release push). Undo: take `nofollow` off again; the tests that pin it say where.
- This site itself stays in Google as it is: it is the one site for its game.

## 2026-12-28 · A box for people who want our prices

The owner's card, 28 Dec: "Yes, add the box". The paid data offer on TCG Prices had been seen by a few dozen people, while the real interest
came from people who wrote to us first. So the four main card sites (RiftCompare, DexCompare, MTG Compare, OP Compare) now ask.

- **Where:** one form at `/advertise#use-our-prices`, with a link from the footer and the contact page. No new page, no sitemap entry, no pop-up.
- **What it offers:** a free sample for a visible credit link, or a price the person names (owner: "whatever price they want to pay"). The
  owner approves any price before we answer; the form says nothing is agreed until then.
- **What we may hand over:** only shop prices we collected ourselves. Never eBay, TCGplayer or Amazon figures, never visitor data.
- **How:** it posts to RiftCompare's `/api/sister-ads/enquiry` with `kind: "data"` (same origins, limit and honeypot). Nothing is stored; the
  company inbox gets it. `tests/use-our-prices.test.ts`.
- **Not linked from the box:** `/prices.json`. Its `low` is the cheapest ask anywhere, eBay and TCGplayer included (`lib/import.ts`), so it is not a shop-only sample.

## 2026-12-28 · Premium, quieter (owner)

"i feel like premium has too much now and looks way too flashy. I want it more subtle and the same vibe as mtgstocks". Newer than, and in
place of, the gradients, medals and graphics of 25 Dec. The same change on every site.

- **Header:** plain "Premium" text with a small arrow. The menu is one column of about ten names, a line, then "See Premium plans". The other
  tools are one press away, on the plan page, the dashboard and along the top of every tool.
- **Plan page:** a headline, two lines, the billing switch and four flat cards. Only Gold has a solid button. The full comparison is folded under
  the cards, and the questions are down to four. The art, the photo fan, the ribbon, the medals and "What's inside" are gone.
- **Home page:** one tool, two real rows and two faded ones, one button. No tabs.
- **Dashboard:** a plain heading, and the tools as a list of names.
- **Older gold pieces** went too: the gold Premium buttons and boxes in the dialog, the tools and the limits are plain now.
- Plans, prices, what each plan includes, checkout, and every address are unchanged. `tests/premium-quiet.test.ts` keeps the look.

## 2026-12-28 · The free price file really leaves eBay out

`/prices.json` said "never eBay" from the day it shipped, but it read the catalogue's `low`, which is the cheapest row of any source. On the
28 Dec snapshot eBay set the Australian price of 122 of 6,072 cards and 49 of 125 sealed products. People reuse this file on their own sites, and
eBay's prices are not ours to hand on. It now reads `shop-lows.json.gz`, which every snapshot writes from the same offers without the eBay rows
(`lib/shop-lows.ts`). A product only eBay has in a market has no price there in the file. TCGplayer's US price stays for now: a separate question
to the owner. The pages are unchanged. The file changes with the first release after a price job has written the new snapshot file.

## 2026-12-28 · A shop's own page tells its owner about the Store spotlight

The owner asked for more partners. Cold pitches to shops have brought no paying customer; the shops that were interested wrote to us first. A shop
owner reading their own store page was offered a badge to paste and never told the Spotlight exists. The badge section now ends with two sentences
and a link to `/advertise#store-spotlight`, the same on RiftCompare, DexCompare, MTG Compare, OP Compare and TCG Prices. Existing pages only: no pop-up,
no email, and the order of stores never changes. Read it by visits to `/advertise` and applications in the inbox.

## 2026-12-28 · The quick views open on the ads (owner)

"It needs to be at the very top", with a sketch: the photo with a TCGplayer listings box under it on the left; eBay listings at the very top of
the right, then the price history, then the price rows. "If they don't have TCG Player or eBay, that's fine. Just don't put it there."

- **Computer:** left: photo, name, one line with the cheapest price and its store (the row the table marks), the full-page button, up to five
  TCGplayer listings (this product, then its set's). Right: up to eight eBay listings, four in view; the 90-day history, 140 tall; the rows.
  Watch, share, alert, collection, graded copies and the rest come after the rows. The popup is 1,024 wide.
- **Phone and tablet:** small photo beside the name and price, eBay, TCGplayer in one sideways row, a 110-tall history, the rows, the rest.
  This replaces "history under the rows on phones" (22 Dec) and "history leads the panel" (17 Nov).
- **Data:** nothing new is asked of eBay. The listings are the ones the daily pass stored (`getEbayPanel`, eight a market, was four; the sealed
  popup had none), the TCGplayer prices are its US market price, always US$, and say "market price". `lib/quick-ads.ts`, `components/QuickAds.tsx`.
- **Tags:** eBay tiles keep `card-panel` / `ebay_carousel`; "Search eBay" keeps `ebay_more` and `ebay_search`. New: `tcgplayer_quickview`, surface
  `tcg_quickview`. Display only: never a row, a rank, an alert or the cheapest. The paid price rows are unchanged.
- An empty block draws nothing, not even its heading. While loading, the eBay block's height is held. `tests/quick-ads.test.ts`.

## 2026-12-28 · TCGplayer in the price rows outside the US (owner)

"TCG Player does ship to Australia ... It should be in the price rows", at the very top. The card page and card popup already had the row; the
sealed page and the sealed popup did not, and the card page drew it above a live eBay row. Now every price table outside the US has it right
after eBay's row, and before Amazon's: TCGplayer's market price in US$, "check shipping at checkout", our tagged link. Display only: it is not
an offer in our data, so it is never ranked, counted, the best price, in an alert or in JSON-LD. No price on file, no price shown.
`tests/tcg-abroad.test.ts`.

## 2026-12-28 · The home page: ads right under the hero, cards falling in, one moving section (owner)

The same home page work as DexCompare, MTG Compare and RiftCompare. The owner: "move the ad positions to the very, very top … right under the
hero"; "dont make our givaway take up the entire top - just have a small signage in the top right hand corner"; "cards are falling down and
shifting and blurring in and out"; "have all of that inside the see what's moving before you buy ... and get rid of the need to have multiple of
the same thing".

- **Ads:** two wide blocks under the hero, TCGplayer and eBay (`BrowseAds`), and two small ones beside the headline (`HeroAd`; a slim strip under
  the search on phones). Six boxes each at most, from `/api/home-picks` (static data, CDN six hours): TCGplayer's market price in US$, eBay's from
  the listings the daily pass already stored. No new eBay call, no Amazon, all under the traffic gate. Shown to everyone. Tags
  `tcg_hero` / `hero_<market>`, `tcg_browse` / `browse_<market>`, `tcg_suggest` / `suggest_<market>`.
- **"Suggested for you":** RiftCompare's panel, never for Premium members, never on the first page of a visit, no timer, no backdrop, one prompt a visit, never over a buy button.
- **Hero:** five boxes fall into place across the whole width, blurred then sharp, and drift apart on scroll. Boxes, not cards: TCGplayer's One
  Piece card photos are stamped SAMPLE. CSS only; a still picture under reduced motion.
- **Giveaway:** a small sign in the hero's top right corner, drawn only while a round is open (none is today).
- **"See what's moving before you buy"** (`HomeMoving`, `lib/home-moving.ts`) replaces the boxes-first shelf, the sealed shelf, Today's Top Deals,
  the deal rows and the Premium band. Boards: boxes, movers, vanishing stock, price gaps, at their lowest, price drops, climbing cards. A
  board with under three real rows is not drawn. Gold boards show two rows and blur the rest; the savings list is still Silver's and is
  fetched for members only. The old shelf's budget tabs went.
- **`op_hb1` ended:** the boxes-first test's shelf is gone, so its boot script and counting are too. RiftCompare's reader of it gets nothing new.
- Title, h1, meta, JSON-LD, URLs and `revalidate = 21600` are unchanged. `tests/home-ads.test.ts`, `home-moving.test.ts`, `home-shelf.test.ts`,
  `suggest-panel.test.ts`, `show-look.test.ts`.

## 2026-12-28: A job or a build asks GitHub again for a snapshot file

The price imports of 27 Dec 22:50 UTC and 28 Dec 14:12 UTC stopped at "the snapshot is missing core, prices, cards or sealed" while all
four files were there: GitHub had turned the runner away for a moment and one refusal counted as "no such file". `snapshotFile` now asks
up to four times, 30 seconds in all, in a GitHub job or a production build. A visit still never waits, and a 404 still means "no such file".

## 2026-12-28 — The sealed buy button test ends: everyone gets the buy button

Read of `op-sealed-buy` (15–27 Dec, growth report of 29 Dec): visits that saw the large buy button clicked a paid row (eBay or
TCGplayer) 12.2% of the time against 3.7% with Watch as the main action (11/90 vs 4/108, p 0.024); clicks to shops that pay nothing
fell (2.2% vs 5.6%, p 0.24, not significant). Paid clicks are what earn, so "buy" ships to every visitor: `SEALED_BUY_BOOT` now always
sets `data-sb="buy"` and stores it, so a browser that had "watch" moves too. The `sealed_buy` events keep counting `buy:*` as a guard;
the small samples mean the next month's paid clicks per sealed visit are the check, not this test's +230%. No-JS visitors (mostly
crawlers) still see the Watch header; the h1 and outline are unchanged either way.

## 2026-12-29 · The home page says what we are, and stops lagging on phones (owner)

"I want people to know we are a price comparison website not a store"; "the dynamic home page is quite laggy on phone so make it better".

- **A line above the headline at every width:** "Price comparison site · N stores" (`components/home/CompareTag.tsx`). Above the h1, not after it: assistants
  keep about 200 characters from the h1, and those stay today's price.
- **Every product in the hero says how many stores its price was picked from** ("lowest of 38 stores"; a phone's side cards say "16 stores"), in the visitor's market.
- The bold line reads "Every store's price on boxes, cases and decks" (was "Booster boxes, cases and decks at the best price").
- **Phones and tablets (under 1024px) draw the same picture for less work.** The cards never stop falling, and a photo enlarged six times under a blur
  filter, masks over the stage and floor, the glass bar's backdrop blur and two breathing lights were all drawn again for every frame. Plain
  gradients stand in for them there; the falling cards, their blur-in and the scroll motion stay. A computer is unchanged.
- Measured on a phone screen with a processor slowed four times: Gundam 13 to 60 frames a second at rest and 26 to 42 while scrolling the hero, Rift 10 to 60
  and 22 to 44. Never put a filter, mask or backdrop blur back on the stage under 1024px: `tests/hero-phone.test.ts`.

## 2026-12-29 · The free price file holds independent stores' prices only (owner)

Bill's answer to the question left open on 28 Dec: TCGplayer's US price leaves `/prices.json` too. `shopLowsOf` now takes "store:" sources
only, so a product only TCGplayer has in the US has no US price in the file. The pages, alerts and every other file are unchanged. The
file changes with the first release after a price job has written the new `shop-lows.json.gz`.

## 2026-12-29 · The new-year guide, with blocks that move as you scroll (owner)

Bill asked for new-year guides on every site with scroll animations on the posts themselves. Ours: `/blog/one-piece-pre-order-or-wait-2027`: what each
2026 box did from 3 October to 29 December, how EB05 and OP18 fell through release, and the three dated 2027 booster sets.

- `lib/story.ts` + `styles/story.css`: a timeline, bars and figures in plain HTML with CSS scroll timelines. No script; every word and number is in the
  page with motion off; reduced motion turns it off. `blog/[slug]/layout.tsx` imports the stylesheet.
- Its prices are dated figures from our own history files, not live ones, so the before-and-after stays true. No forecast.

## 2026-12-29 · "See what's moving" changes calmly, in place (owner)

"the scoll animation that swaps the tabs from deals to movers etc is way too crazy and shifts way too fast and doesnt look modern." The boards
slid sideways, tilted and blurred, one every 480 ms, and a fast scroll played every one of them.

- The boards now lie on one stage that stands still while the page scrolls a stretch below it (38% of a screen a board). One fades into the
  next where it is, over about a second, with a short upward drift; the pictures follow a beat apart. Only opacity and transform move.
- `components/home/use-moving-stage.ts` (the same file on every site that has the section) decides: at least 0.9 s between two changes, none
  while the page is only passing through, straight to the board the scroll rests on. The line under the chosen tab fills with the scroll.
- A tap, an arrow key or a sideways swipe goes straight to a board. Nothing is pinned under reduced motion or where the stage does not fit the
  window (short phones): plain tabs then. Without scripts every board shows. All rows stay real links in the server's HTML.
- On a phone the four products are a list, so a whole board is in sight at once. `tests/home-moving.test.ts`.

## 2026-12-29 · The home page shows what the site does while you scroll, and the search box can be tried with a tap (owner)

"when you scroll down, it visually like shows you like what our website does ... like the price rows and everything in a very, very like very cool
dynamic visual way", and "some suggestions in the search bar for people to click on ... it kind of auto fills it".

- `components/home/PriceStory.tsx`, right after the ads under the hero: one still stage, four steps set by the scroll (`use-moving-stage.ts`). A
  search is typed, the shops' prices arrive, they fall into order with the cheapest on top, then the price line draws. It answers "is this a shop?"
  by showing: you buy from the store, never from us.
- Every figure is real and in the shop's own currency: a product four or more independent shops have in stock today, five of them spread from the
  cheapest up (none over 1.6 times it, so the gap is not flattering), and its recorded daily prices. No eBay, TCGplayer or Amazon price is in it. No
  such product in a market: no section.
- Only opacity and transform move (the line is revealed by a clip). Nothing is pinned under reduced motion or in a window it does not fit: the steps
  are buttons then. The scene is hidden from screen readers; the four steps and the link to all the prices are words in the HTML.
- `components/home/SearchTries.tsx`: up to four searches under the hero's box. A tap types one letter by letter, as keys would, so the box's own list
  opens. It never sends the search. On a phone the box is not focused, because the keyboard would cover the list.
- Counted as `home_moving` `story:step:N`, `story:open` and `story:try:N`. The shared files are the same on every site; `story-site.tsx` and
  `HomeStory.tsx` are each site's own. `tests/price-story.test.ts`.
- "How OP Compare works" on the home pages is replaced by it; its links stay in one line (`SiteLine.tsx`).

## 2026-12-29 · The scroll story sits after the ads and the products (owner)

"the scroll through demo should come after and all the ads and everything should still be the main focus on the homepage"

- `HomeStory` moves from right under the hero to below the ads, the moving prices, the product rows and the guides, just above the page's closing
  text and questions. This replaces the place given in the entry above. The story itself and the searches under the search box are unchanged.
- Never put it above an ad, a price row or a product row again. `tests/home-story-place.test.ts`.

## 2026-12-30 · Price charts: 1 and 7 days free, the full history is Premium (owner)

Bill: "for non-premium accounts, they can only see like a 1-day change and a 7-day change. Whereas for premium users, they get the full
price history data. So the site should default to a 7-day change", and a press on 30 days, 3 months or All should "show like, get premium now".

- Every chart opens on 7 days, for members too. 30D, 3M and All are shown with a small padlock; a press opens one quiet line in place with a
  link to `/premium?from=price_history`. It never opens by itself. A range the record cannot fill yet is not offered (3M needs more than 91
  recorded days), and a product with a week or less has nothing locked. Rules: `src/lib/history-access.ts`, `components/HistoryGate.tsx`.
- Pages and the quick view's data are one CDN copy for everyone, so they carry only the last week and the number of recorded days. A member's
  browser asks for the rest from its own CDN-cached route. The lock is on the page, like the Gold tools: the record itself is no secret.
- **The paid ranges draw the shops' own prices only.** TCGplayer's line stays in the free 1 and 7 days: its terms do not let us sell its data.
  A product with no shop price recorded therefore has no locked range.
- Market index charts, a member's own collection chart and guide texts are not changed.
- **Where OP Compare's paid series comes from.** `lib/history.ts` keeps the lowest price of every source, eBay and TCGplayer included, so it draws
  only the free week. The members' series is the Gold tools' store-only history, cut by `scripts/gold.ts` into `h/<range>.json.gz` on the
  snapshot branch (`lib/store-series.ts`) and read through `/api/price-history/<id>`. Until the first price run after this merge those files do
  not exist, and every chart simply shows 1D and 7D with no padlock.
- **That record now starts on 8 October, not 16 November (sealed) and 25 December (cards).** `data/gold/backfill.json.gz` holds the store prices
  read from 84 of this repository's own old snapshots with the same rule (`storePrices`): 55,509 sampled points were the same as the published
  history, none different. `withEarlier` joins it in front once and never changes a recorded day. The Gold tools read the longer record too.

## 2026-12-30 · The item page follows the quick view (owner)

"I want that structure for our item pages as well. Right now we have the best price on the item page. I don't like that ... We don't need to
have that there. Yeah, have the same format, please."

- Left: the photo and the name, TCGplayer's listings, the price alert. Right: eBay's live listings, the price history, then the price rows. A
  block with nothing in it is not drawn. A phone reads one column: product, eBay, TCGplayer, history, alert, rows.
- The best-price box and the jump links are gone. The one-line answer under the name stays (search and AI assistants quote it), with one link
  down to the price rows.
- The listings are the quick view's own blocks and data: no new call to eBay or TCGplayer, never a price row, a rank or "the cheapest".
- Unchanged: addresses, titles, the h1, JSON-LD, the order of the price rows.
- The sealed page's big buy button (the winner of its test, read 28 Dec) went with the box: the listings at the top now do that job. Watch paid
  clicks per sealed visit against its 12.2%.
- `components/ItemLayout.tsx`. TCGplayer clicks from here carry the sub id `tcgplayer_item`.
- `tests/item-page-order.test.ts`.

## 2026-12-30 · Premium opens at once, a dashboard anyone can see, and a 7-day trial (owner)

"if I hover over it, it should have the drop down, yes, but if I click on it, it should take me to the page"; "Let's give people a 7-day trial ...
we can just say like $0 today"; "a premium dashboard that even non-premium users can see ... a really cool scroll animation"; "it just says my
watches. It doesn't have any details there."

- The header's Premium is a plain link to `/premium` for everyone. A mouse over it still shows the list; a visitor's Silver lines there open that
  feature on the dashboard, which says what it does and how to get it.
- `/premium` opens with the trial button, then every feature with its icon, then the scroll show (`components/plans/PremiumShow.tsx`): one feature
  at a time on a still stage, moved by opacity and transform (soft focus on a computer only), drawn plainly under reduced motion. Its figures are the shops' own prices.
- The trial is 7 days, card required, one per person, on Silver and Gold (`trialFor`, `lib/checkout-params.ts`): an account that already has a
  Stripe customer has had it. This replaces "no trial" (3 December). The terms and `/premium/start` say it.
- The plan dialog is gone: every wall and Premium button goes to `/premium` (`PlanProvider`). Signed-out `/watching` says what alerts do, what is
  free and both ways in, instead of a bare sign-in page (its redirects in `next.config.js` and the segment layout are gone). One line about Premium sits on the movers page. No new pop-up.
- `tests/premium-open.test.ts`.

## 2026-12-30: Premium in the phone menu opens the page

The live check after the Premium release found that on sites whose phone header has no Premium link, pressing "Premium" in the phone menu
still only opened a list. The owner asked for the page ("if I click on it, it should take me to the page"), so the word is now a link to
`/premium` and only the arrow beside it opens the list (`PremiumMenuList`, `tests/premium-menu-phone.test.ts`).

## 2026-12-30 · A free day of Premium for coming back (owner)

"we need a better loyalty system [...] there should be like a progress bar towards like 1 day of premium, and they can claim it".

- One slim row (`components/plans/DayBar.tsx`) shows the points toward a day of Premium, today's check-in and the claim: on the home pages under
  the ads, on `/profile` and on `/premium`. 28 points is a day (seven check-ins in a row: 1, 2, 3 ... up to 10 a day), one a Sydney week at most.
- `DayBar.tsx` and `day-bar.css` are the same file on every site with accounts; `day-bar-adapter.ts` is ours. The rules are RiftCompare's
  (`lib/loyalty.ts`, `lib/streak.ts`), but OP Compare has its own accounts, so its points are its own and don't add up with the other sites'.
- Two small private tables, `LoyaltyDay` and `LoyaltyRedemption`; the price import's schema push creates them. Until then `/api/loyalty` answers
  503 and the row is not drawn for a signed-in member. The unique (userId, slot) makes two presses at once take one day.
- The day is kept as a pass: it ends, nothing renews, and the member can still buy a pass or a plan. A member on a plan sees their streak
  instead. Claiming asks Stripe first and grants nothing when it can't be read. This is the one exception to "Premium is bought" (6 December).
- Nothing opens by itself and nothing is checked in without a press. The page is served with the signed-out row; every state is as tall. The
  answer is kept in the browser for an hour. A dot on the account picture says today's check-in is waiting.
- Points are never given for pressing an eBay, Amazon or TCGplayer link: Amazon's programme bans it and eBay has not approved it.
- Watchdog check `loyalty-checkins`. `tests/loyalty.test.ts`, `tests/day-bar.test.ts`.

## 2026-12-30: A card gallery on the card-list posts of sets in reveal season

The owner asked for galleries of every card shown before the 29 January launches, in Google, for each game. OP Compare is the One Piece
site Google shows, and `/blog/eb06-card-list` already had the searches, so it was upgraded rather than given a second page.

- A post with `gallery: "<code>"` opens with the launch gallery (`components/launch-gallery/`, the same files as the sister sites), full width.
  Its cards are the catalogue's, so a card or a picture appears without a release. Under six cards there is no gallery.
- TCGplayer has no EB06 picture yet and Bandai's own card pages answer 404, so a card with no picture is drawn from its own words and says
  "Picture to come". Never someone else's scan or a cropped stream frame, and never made-up art.
- `lib/reveals.ts` holds who showed each card (Bandai's posts on X) and the cards shown but not listed. Public reveals only.
- `tests/reveal-gallery.test.ts`.

## 2026-12-30 · No page spotlights the best price or the store that has it (owner)

"we should not have like an area saying like just specifically spotlighting the best price, like buy from, like cheapest at this site [...] It should be like
a non-biased price row where you have all the price rows, and we still just have eBay and TCG Play at the very top [...] I think it should be like global
standard."

- Gone everywhere: a box, sticky bar, button, tile line, answer sentence, FAQ answer, share text or link picture that names one store as the cheapest.
- In their place: "From $X · N stores" and a link to the price rows. On a phone the bar at the bottom says "See all prices" and goes to the rows.
- Kept: the rows themselves with the small Best price tag, paid rows on top, lists of deals on several products, carts and basket plans, price alerts.
- The big buy button to the cheapest store is gone from the phone bar too.
- Expect fewer one-tap clicks to stores from the release date: the short cuts to one store are gone. It is not a fault.
- `tests/no-price-spotlight.test.ts`.

## 2026-12-30 · The Premium page has one order (owner: "the scroll organisation is messy")

Every feature was told twice before the plans, and the plans started more than six screens down on a computer. The page is now, on every site:

- The offer with the price note; "What Premium does"; the four plans; "Not ready for a plan?" (the ways in without one); "Every feature, by plan" with the
  folded comparison under it; the questions. One heading each, one gap between them.
- The scroll show keeps the list of its features in view and changes only what is inside one still card. One feature leaves before the next arrives, and each
  takes about half a screen of scroll. A screen under 620px high, no scripts or reduced motion: plain cards one under the other.
- `PremiumShow.tsx` and `show.css` are the same files on every site (OP Compare's import differs). `tests/premium-open.test.ts` pins the order.

## 2026-12-30 · TCGplayer's listings lead every page: down the sides on computers, under the title elsewhere (owner)

"Why are the TCGPlayer ads listings at the bottom of every page. They should be higher up or on the sides." And: "for pages like the homepage where we
already have the ads we should probably put it on the sides."

- **Why they were at the bottom:** on 21 December the side rails and the top banner went off ("too much of us, repels people"), which left only the block
  under each page's content. This entry reverses the rails half of that day; the banner above the title stays gone, and its code with it.
- **Computers with room beside the page: both side rails** are on again, on every page. They stand still (never follow the scroll). On a home page
  they start under the hero and its two shop ads, which already carry the listings there (`lib/use-rail-top.ts`).
- **Narrower (phones, tablets, small laptops): one compact strip right under the page's title** (`TitleAds.tsx`), and no second block below that page's
  content. A set page's strip leads with the set's own products.
- **Item pages on computers:** a smaller photo, so TCGplayer's own listings under it are in the first screen.
- Watch: people leaving after one page, and TCGplayer clicks per 100 visits, against 21-30 December. Undo: `GUTTER_ADS_ON` and `TITLE_ADS_ON`.
- `tests/phone-tcg-ads.test.ts`.

## 2026-12-30 · eBay's ads get the attention TCGplayer's had (owner)

"Why are we sending triple the buy clicks to TCGPlayer than eBay can we fix that pls - get more eBay ads more attention"

- eBay's row was already first in every price list, and most boxes have an eBay listing, so neither was the cause. What was: TCGplayer's listings came first
  in the home page's ads and the "Suggested for you" panel, and eBay's tiles in the quick view and on product pages had no button.
- Each eBay tile there now shows its name, price and a solid "View on eBay" button (`QuickAds.tsx`).
- eBay comes first in the home page's ads and in "Suggested for you" (`mixStores`, the same file on every card site); the two still take turns.
- No row moved, no price changed, no eBay call was added, and nothing names a cheapest shop. TCGplayer keeps every spot it has: the aim is more eBay
  clicks, not fewer TCGplayer ones. Read both together two weeks after release.
- **The new side rails and the strip under the title carry both shops:** eBay on the left with a solid button, TCGplayer on the right; in the strip they take
  turns, eBay first, and each tile names its shop. Each product shows once, at one shop. eBay's price shows only from a listing the daily pass stored and still
  fresh (`/api/home-picks`), else the tile is an eBay search with no price (`components/ebay-turn.ts`). No eBay call added, and the strip keeps its height.
- `tests/ebay-attention.test.ts`.

## 2026-12-30 · Our widgets' credit line is our name, nofollow

Google counts a keyword-rich, followed link handed out inside a widget as link spam, and every snippet we gave away had one ("X price on
OP Compare"). The line under each widget now names only OP Compare, with `rel="nofollow"`, and so does the store badge. It still brings readers; it no
longer asks search engines for anything. Links worth having come from pages people quote, not from widgets.

## 2026-12-31 · A fast scroll speeds the home page's scroll animations up and skips none (owner)

"if I scroll relatively or moderately fast then it skips a lot of the animations which sucks - it should just speed it up but not skip them".
Measured: even a steady 500 pixels a second showed step 1 and then nothing until the scroll rested, because a passing scroll was kept from
changing anything (2026-12-29) and then went straight to the last. That rule is gone.

- `components/home/use-moving-stage.ts` (the same file on every site): the steps follow the scroll one after another, up or down, none left out.
  When the scroll is quicker than they are, every animation on the stage runs quicker (its playback rate, at most 6 times, no step under 240 ms)
  and is back at its calm pace once it has caught up. A tap still goes straight there; reduced motion is unchanged.
- The stage stands still a little longer (56% of a screen for a step of the story, was 42; 44% for a board of moving prices where there is one,
  was 38), so that a quick scroll has room for all of them.
- The story's search results had been there before the search was typed (the CSS variable they wait for was out of their reach). They now arrive as
  it is typed, and the typing is a fifth quicker.
- Checked at 500 to 5,000 pixels a second, with thumb flicks on a slowed phone and with a wheel: every step shows up to about 1,500 a second and
  on repeated flicks. A single sweep of three or more screens a second can carry the stage off the screen before its last step.
  `tests/price-story.test.ts`.

## 2026-12-31 · Cases first, and a push for items at US$600 and up (owner)

"More booster boxes and cases need buy click links pls. We need to advertise those. Cases first as well. Big ticket items. One case purchase can reach
out entire day target." Then: "we need a big push for big ticket items worth $600+ like cases and try to get the buy_clicks there and users to purchase
those items."

- **One rule for every shop ad** (`lib/case-first.ts`, the same file on every card site): sealed items at US$600 and up lead, then cheaper cases, a box or
  another product between each; anything past US$4,000 waits at the end. The home page's ads show a case in one shop and a box in the other. "Suggested for
  you" and the browse row follow the same order. It replaces "nobody is met by a US$1,000 case first".
- **"Get the sealed case"** (`components/CaseBuy.tsx`): on a box's page and in its quick view, one slim band between the price history and the price rows, with
  a buy button at eBay and one at TCGplayer. Everyone sees it. The same set's case only; each price is that shop's own, in its own currency, or "See price".
  A price per box appears only when the case's own title says how many boxes it holds. Tagged Ad; never a store row, "the cheapest", an alert or the feed.
- Every case's ad tile says "Case" on the photo, because the name under it is cut off and a US$700 case read as a dear box.
- "Booster Display Case" was read as a storage case, so those cases ranked as boxes (`lib/sealed-rank.ts`). Fixed. So is
  the count: "Vol.2 - Booster Box Case" read as two boxes, and the box price came out wrong.
- Cases of a set printed twice (Romance Dawn) are offered only beside the box of the same printing.
- No eBay call was added and no price changed. Read it by `buy_click` / placement `case-buy` and tier `case`, mid-January.
- `tests/case-first.test.ts`, `tests/case-buy.test.ts`.
- **Round two, the same day (owner: "the big push for this shouldn't just be for TCG prices, but for all of our TCG websites"):** "Cases" is a way in under
  the home search and, where three real cases can be bought, the first board of "See what's moving"; the cases list and a set's page open with sealed cases, each
  with its own eBay and TCGplayer button and tag. US$600 and up first, then what most stores have; none past US$4,000; with none to buy, nothing is drawn.

## 2026-12-31 · Less is more: Google is asked to read a short list (owner)

"lets cut down on stuff to make our SEO better - less is more."

- Search Console, 90 days to 31 December: we listed 1,241 addresses; 138 had ten showings or more and 40 a click. Since 20 November Google shows
  little but the home page. Shop pages (397 listed), cards (309), Leaders without a guide and decks took most of the list and earned almost nothing.
- **`lib/google-core.ts` is the one rule** for the page's robots tag and `/sitemap.xml`: home (and Canada's, the UK's, Australia's), guides, main
  sets and the last year's starter decks, boxes, cases, packs and starter decks of the last two years, Leaders with a guide, tools, hubs, a coming
  main set's card reveals until six months after release, and the few pages with a click (`EARNED`, frozen).
- Everything else stays live and linked and says noindex to **Google by name only**. Bing, ChatGPT and the rest keep every page, and IndexNow sends
  them `/all-pages.xml`. Nothing redirects and nothing is deleted.
- A page is in by what it is and its release date, never by today's stock or price: a page that flips in and out loses what it earned.
- Undo: `GOOGLE_CORE_ONLY = false`. Read 24 January and mid-February 2027. `tests/google-core.test.ts`.

## 2026-12-31: Edit values, and a pack that opens like a pack (owner: "a little button where it says like edit values ... adjust the calculators based on people's own odds"; "make it feel like a real pack opening experience")

- `components/rip/` is ONE kit, the same files on every site with a simulator (first copy: `compare-empire/ripthebox`; change it there first). The site's own part is
  `lib/rip-source.ts` (cards, slots, price) and the colours on `.rip` in `globals.css`.
- `/tools/pack-sim`: a box of packs, a foil pack you tear by swiping, cards turned one by one, chase cards kept face down until pressed. Sound, Fast and Motion are
  switches; reduced motion turns the 3D off. The pack is our own drawing: never Bandai's art or logo.
- **Edit values** (simulator and `/tools/box-ev`): odds of each rarity, packs, price paid, smallest card worth counting, what cards sell for. Our estimates stay the
  defaults, sit beside every changed value, and come back with one press. Kept in the visitor's browser per set and shared by both pages. The commonest rarity
  fills what is left, so a slot always sums to 1. Defaults did not change: the calculator and the simulator now read the same slots.
- The calculator opens on the newest set whose cards are mostly priced (it opened on an unreleased one at US$0.00).
- Events: `pack_sim_*` as before. `tests/rip-kit.test.ts`, `tests/pack-sim.test.ts`, `tests/box-ev.test.ts`.

## 2026-12-31 · The collection opens as a binder (owner)

Bill: "for the collection as well, I kind of want it to like, feel like a binder ... You can kind of like click on a button and it opens it as a
binder and like makes it look nice." `/portfolio` has an "Open my binder" button: a cover that opens, pages that turn by drag, arrow or key, nine card
pockets or four box pockets a page, set tabs, and a card that comes out of its pocket with its links. The list below is unchanged.

- `components/binder/Binder.tsx`, `binder.css` and `lib/binder.ts` are the same files on all 11 card sites with a collection: change every copy. `components/binder/PortfolioBinder.tsx` hands it the holdings the page already drew;
  the binder fetches and prices nothing of its own.
- It never opens by itself. Motion is transforms only, no blur or mask (they lag phones), and off for reduced motion. The phone's Back button closes it.
- A sheet's `z-index` is React's: a drag must put its own value back, never "", or a sheet let go half way drops under the pile.
- Event `binder_open` (items). `tests/binder.test.ts`.

## 2027-01-01 · A guide for EB06's Leader, before the set (owner)

Owner: "every time a new set comes out, we can create guides and blog posts that can give us a lot more like traffic ... can we fix the other ones".
What won OP18's searches was one page: the Green Luffy Leader deck guide (31 of its 60 Google clicks), up weeks before the set. EB06 had a card list
and no Leader guide. `/guides/east-blue-luffy-leader-guide-eb06` is that page, from the same generator, its pool live from the catalogue; linked from
the Leader's page, the set page, the pre-order board and the card list. For OP19 (5 March): one guide per Leader that gets real interest, as soon as
its text is in our catalogue, never a guessed decklist.

## 2027-01-01: the side ads are off; the listings lead from under the title (owner)

Owner: "are the ads on the sides doing anything? if not we can get rid of them".
- They were not. From their return on 30 December to 1 January (under two days, over New Year) the side rails took 4 of about 720 computer buy
  clicks on DexCompare, MTG Compare, RiftCompare, OP Compare and TCG Prices together. In two weeks of December they made A$128 on five orders, A$117
  of it one order.
- `GUTTER_ADS_ON` is false on every card site (`components/GutterAds.tsx`). The strip under a page's title (`TitleAds`), eBay and TCGplayer taking
  turns, now shows at every width, where wide windows used to hide it. Home pages keep their hero and browse ads.
- The rail's code stays, unused, so the switch can go back. `tests/phone-tcg-ads.test.ts` pins it off.

## 2027-01-01: The region row is on the phone home page (owner)

Owner: "On mobile phone we should include the region switcher on the home page to pick a region".

- The hero's row of six flags was hidden below 640px on 26 November to cut clutter. It is back: one line under the search, all six regions
  in view. The header keeps its own region menu. Nothing changes at 640px and up. `tests/phone-region-row.test.ts`.

## 2027-01-01: 20% off the first year of Premium until 10 January (owner)

Owner: "lets give a new year discount for premium".

- 20% off the first 12 months of a new Silver or Gold plan, monthly or yearly, after the free trial. Silver US$4.79 a month or US$39.99 a
  year, Gold US$7.99 or US$63.99, then the normal price. Not Diamond, not passes, not a member's change of plan.
- It ends at midnight US Pacific after 10 January 2027 and switches itself off (`lib/premium-sale.ts`, the same file on every site). Pages
  are stored for hours, so the browser reads the clock (`components/plans/sale.tsx`).
- Why 20%: it brings back last year's yearly price without going under what members who joined before 1 January pay.
- Stripe takes it off through one coupon, `newyear-2027-20off-12mo` (`lib/sale-coupon.ts`), made on first use. If Stripe cannot give it, the
  checkout fails with a message: it never opens at full price for someone who was shown the offer. `tests/checkout-params.test.ts`.

## 2027-01-01: Shops and TCGplayer are read four times a day, not two

Owner: "can we update our price that are not ebay prices twice as frequently as currently pls? expecially tcgplayer".

- `import-prices.yml` gains runs at 01:07 and 14:37 UTC. They publish the snapshot like the others, with no build and no eBay call (that
  job's budget and its 12:37 run are untouched).
- No alert email follows them: watches stay on 07:07 and 19:07, which is what the alert copy says.
- TCGplayer's prices here come from TCGCSV, which changes once a day, so two of the four runs freshen shops only.
- The pages' own words about how often prices are read stay as they are (they promise less than this) until a week of runs shows what GitHub's
  late scheduler really delivers.
- Undo: delete the two cron lines.

## 2027-01-01: Silver's next price rise is 1 March 2027, and product pages say what Premium does (owner)

Owner: "lets get more people to pay for premium. Also the prices should have increased by now. Can we schedule the next price increase for
March 2027 please?" He set the month; the figures and the day are ours, and the 1 January rise (to US$5.99 / 49.99) did happen on time.

- From 1 March 2027, 00:00 Sydney, a NEW Silver member pays US$6.99 a month or US$59.99 a year, and a Month Pass is US$7.99 (it must cost more
  than a month of the plan). Gold, Diamond and the other passes stay. Nobody already paying is re-priced.
- It happens by the clock, with no release that day: `lib/plan-tiers.ts`, `lib/plans.ts` (the Stripe Prices by lookup key `opcompare_premium_*_2027_03`).
- The note about it shows from 1 to 28 February only. Two months of "going up soon" is noise, and January already has the New Year offer.
- Why so few paid: the plan page sells, but hardly anyone saw it (RiftCompare 42, MTG Compare 33, DexCompare 28 visitors in two weeks). Most
  visitors only see a product page, so one quiet line sits under its price rows (`PremiumLine at="item"`). Never above a price, no pop-up, gone
  for a member.
- Read two weeks after it goes live: presses, visits to /premium, checkouts. No presses on the line, and it goes. `tests/premium-item-line.test.ts`.

## 2027-01-01: Hidden from Google no longer means hidden from Brave and Claude

Owner, 1 Jan: "we need to capture all of these AEO opportunities". A page held back from Google alone carried
`<meta name="googlebot" content="noindex, follow">`. Brave, one of the indexes Claude answers from, has no sitemap or IndexNow: it meets
pages through its own browser, and that code (`brave/web-discovery-project`) throws away a page when the letters "noindex" stand anywhere
in its `<head>`, without asking which engine they name. Read live the same day: sealed pages outside the short list carried it, and cards join them with the next release.
The tag now says `none`, Google's documented short form of `noindex, nofollow`. Google's answer is the same, the page stays out; the only
difference is that it no longer follows that page's links, and the pages we want in Google are linked from the home page and the
sitemap. Not a header (`X-Robots-Tag: googlebot: noindex`): we could not confirm that Bing reads the name in it. Brave still has to meet
each page, so this opens the door and promises nothing. Undo: write `{ index: false, follow: true }` back.

## 2027-01-01: The March rise is 30%, and it is said now with what waiting costs (owner)

Owner: "we should make this price rise quite significant as well. We should make it like a 30% price rise. ... it's called cost of delay. So people are
more incentivized to pay for something now if there is a cost for the delay", and "maybe we should say like, we'll be increasing the price every 3 months,
every quarter". This replaces the figures and the February start in the entry above.

- From 1 March 2027, 00:00 Sydney, a NEW Silver member pays US$7.79 a month or US$64.99 a year (30% more on both), and a Month Pass is US$8.99 (it must
  cost more than a month of the plan). Gold, Diamond and the other passes stay. Nobody already paying is re-priced.
- The note on the plan page shows from now until that day: today's price, the March price and day, and what waiting costs over a year (US$21.60 on the
  monthly plan). One quiet line, no countdown, no pop-up. Its figures are worked out from the prices (`RISE_HEADLINE`, `RISE_LINE`).
- It says the price for new members goes up every three months. That must stay true: the next rises are due 1 June, 1 September and 1 December 2027, and each
  is set before the one ahead of it happens. If a rise is ever skipped, take the sentence out the same day.
- Stripe: the lookup keys now hold the amount (`opcompare_premium_month_779_2027_03`), so the unused US$6.99 / 59.99 Prices can never be picked.

## 2027-01-02: The free day leads to a plan, and a padlock is one press from the free trial

Bill, 2 Jan 2027: "I like the retention idea ... check in to get like a day of premium. But we also want to try to get more people to pay for
premium because that's our stable source of income ... do everything in our power to, you know, get people to pay for premium."

- **A free day that ends somewhere.** While an earned day or a pass is on, the check-in row names its end and, once today's check-in is done,
  offers "Keep it" with the price after the free days, straight to checkout. When it is over one quiet link stays until the next one opens. The
  member's own Premium page has the same button at its top. Checkout already took these members, with the trial; no page had told them.
- **One press from a padlock.** The offer under a locked chart range starts the free trial itself (`plans/trial-start.tsx`), with "See plans"
  beside it. It used to open /premium, where the same button waited. An account that has had its free days is no longer told "7 days free" there.
- **Nothing more is given away.** The day still takes 28 points, one a week, never for a member on a plan. No pop-up, no email. Presses are
  counted as `nudge:free-day` and `gate:price-history`. `tests/keep-the-day.test.ts`.

## 2027-01-02: TCGplayer first, eBay second, Amazon third (owner)

Owner: "If there was a priority, it would be number 1 TCG Player, number 2 would be eBay, and then number 3 would be Amazon ... make all the
changes you need." This replaces every older "eBay first" and "cheaper of the two on top" rule (27 October, 6 and 17 November, 30 December).

- One order wherever the three sit together: the pinned rows above the shops, the strip under a page's title, the home page's ads, the sealed
  case offer, the "last viewed" bar, the quick view and the item page. The strip and the home ads still take turns; TCGplayer has the first.
- On a phone TCGplayer's listings now come before eBay's in the quick view and on item pages. A computer keeps the two columns (TCGplayer
  left, eBay right).
- Unchanged: shop rows stay sorted by price, the Best price tag stays on the real cheapest, paid rows keep their small Ad tag, and no Amazon
  in strips or pop-ups.

## 2027-01-02: Local events near you (/events)

Owner: "we should probably have events on our individual compare websites ... happening like locally within the region".

- One page, `/events`: what local shops run, by region, state and day, with the price, the ticket link and a calendar file, then the big events where the
  organiser has published dates. No page per city or event: those would be thin.
- The list is the shops' own tickets, read once a day for every site by `Specifxx/tcgcompare` (`events.yml`, its `events` branch); this site reads its game's
  file from there (`getLocalEvents`, six hours), because it is released once a week, and visits no shop. The publisher's event finder is linked, never copied.
- Big events are typed by hand in `src/content/major-events.ts` with the page that says each date. A list over seven days old is hidden.
- `lib/events/kit.ts` and `components/events/` are RiftCompare's, the same on every site but `adapter.tsx` and `look.ts`. The ops checks are on tcgcompare and TCGEmpire.

## 2027-01-02: Fetch TCG is no priority row

Owner: "don't make fetch TCG like a priority price row. It shouldn't be at the very top if it's not cheap."

- `FETCH_PINNED` is false again (`lib/affiliate.ts`), reversing 2026-12-17: in Australia the Fetch TCG row sorts by price among the shops, in the price table
  and the quick view. It reaches the top of the shop rows only when it is the cheapest. TCGplayer, eBay and Amazon stay first.
- It keeps its small Ad tag, its referral link and its click count. The methodology page says it sits in price order.
- Turn the pin back on only when the owner asks.

## 2027-01-02: The search box finds sets and card numbers

Owner, on mydextcg.com's search bar: "if you like search a set or a card number, like the search bar should also still work as well."

- A set named without a card number ("OP13", "romance dawn") is a link to its page above the list; never while a visitor is choosing a card. Card numbers were already found.
  `tests/search-set-link.test.ts`.

## 2027-01-02: List prices (MSRP) in the pack and starter deck guides

From the study of tcgcompare.com (owner: "copy like how the SEO is doing and the strategy around that"): people ask for a product's MSRP by name.

- The booster box guide already answers it for boxes, so there is no new page here: the pack guide and the starter deck guide got an MSRP column, an answer and a source.
- `src/lib/blog/list-prices.ts` holds only prices Bandai prints on its own product pages, by TCGplayer product id. No printed price (ST-37): a dash. Never a guess or a conversion.
- `tests/list-prices.test.ts`.

## 2027-01-02: Chain shop guides, a release timeline and set checklists

Owner, on cardwatch.net, mydextcg.com, tcgcompare.com and pokeprice.gg: "I want you to implement all of these features in one pass and deploy it in one go."

- **Two guides, one per country:** `one-piece-cards-at-target-walmart-gamestop` and `one-piece-cards-at-hmv-smyths-uk` (`lib/blog/posts/chain-stores.tsx`). Rules come from the
  shops' own pages; a chain whose page could not be read says so or is left out.
- `/release-dates` shows what is coming as one timeline by month, the catalogue's sets and Bandai's announced ones together.
- `/sets/<set>/checklist.csv`: the set to tick off in a spreadsheet, from the cached catalogue, kept a day by the CDN. It holds no prices.
- The market page, movers and set value these sites are known for were already here.

## 2027-01-02: TCGplayer, eBay and Amazon always lead, one "View deal" button

Owner: "where did all our ebay prices go ... even if there isnt any ebay price there should be a link - check on ebay"; "ALL OTHER VIEW DEALS SHOULD BE GREY - BUT THE
EBAY AND TCG PLAYER AND AMAZON ONES ARE GREEN"; "even if the price is under the ebay barrier, we should still have some ebay ads and the ebay price row - just not using the API".

- Cause: cards under the eBay search floor are never looked up, and an empty eBay block was not drawn since 30 December. Nothing was deleted.
- Every price table and quick view opens with TCGplayer, eBay, Amazon (`components/MarketCheckRow.tsx` where there is no price: a tagged search, "Check on eBay", no number).
  The quick view's eBay block shows tagged searches when no listing is stored (`ebaySearchTiles`, `components/QuickAds.tsx`). No API call was added.
- One wording and two colours (`lib/buy-button.ts`): "View deal", green (`.btn-buy`) for the three, grey (`.btn-store`) for every other store, Fetch TCG included.
- Amazon's row shows a number only when Amazon's API gives one. Singapore has no Amazon programme, so no row there.

## 2027-01-02: My binder is in the header (owner)

"WE NEED TO BE ABLE TO QUICKLY NAVIGATE TO IT AS WELL LIKE IN RIFTCOMPARE". `/portfolio` already has RiftCompare's board; it lacked a way in on a
computer. The header links "Binder" from 768px (phones have its tab in the bottom bar). Measured to fit from 768 to 1536px.

## 2027-01-02: No page draws its TCGplayer and eBay strip at the bottom any more

Owner: "why is the tcgplayer ad still at the bottom for some pages".

Cause: on 30 December the strip went under the title page by page. A page not given it still fell back to the footer's block (`FooterMiniChase`): the binder, set checklists,
watchlist, shortlist, giveaway, trade, alerts, creators and the forum.

- Each has `TitleAds` under its title, and the footer's ad zone is deleted with the feedback button's watch on it.
- Pages with no strip (articles, legal, sign-in, forms, the plans) are listed in `tests/phone-tcg-ads.test.ts`, which fails on any new page that is on neither side.

## 2027-01-02: A guide to what a complete set costs

Rival sites answer "how much is a complete set" and we only had the master set's value (`one-piece-set-value-concentration`). New guide
`/guides/what-a-complete-one-piece-set-costs`, worked out at each render by `lib/set-cost.ts` from TCGplayer's market prices.

- One of each card NUMBER at its cheapest printing; a playset is four of each and one of each Leader; every printing is its own column.
- A number counts only for its own set, by the whole code: a promo number (P-107) inside OP17's packs had made OP17 look seven times dearer than it is
  (`tests/set-cost.test.ts`). Premium Boosters are left out, being nearly all reprints.

## 2027-01-02: 60 more UK and EU shops

Owner: "can we get some more eu and UK stores on our websitre please?"

OP Compare gains 24 UK and 36 EU shops (`src/lib/stores.ts`), from one sweep of about 1,500 shops for all the card sites. Each was asked through this site's own
reader and had at least three products of ours in stock, in pounds or euros.

- Left out: shops under three months old, under a year old with no second sign of life, with no contact details, that take crypto only, that only hand
  over at a counter, or that are a second address of a shop we list. A shop that refused us was not asked again.
- English product only, as before. A euro-priced shop whose unmarked titles mostly mean German, French, Spanish or Italian boxes was left out of this
  site: our readers can't tell those from English ones. No matching rule was changed.
- Their postage is "unmeasured" in `shipping-rates.json` until the probe reads it.

## 2027-01-02: The home page shows the rest of the site in moving tiles

Owner: "can we also copy some of the homepage animations that https://dextcg.com/#features and put it on our card engine for all our tcg websites?"
Only the idea is taken (feature tiles whose pictures move as you scroll): no code, picture or wording of theirs.

- `components/home/MovingTiles.tsx` (the same file on the eleven card sites) sits under the price story, low on the page: two drifting rows of real products, an
  alert on a real box, a collection filling up, the same box in each country at its own price. Every picture and price is today's data.
- The pictures follow the scroll (CSS view timelines, transform and opacity only), so a fast scroll plays them faster and skips none. Without support for that, or
  under reduced motion, every tile simply stands finished. No words are ever hidden. `tests/moving-tiles.test.ts`.

## 2027-01-02: small region switches where prices are read

Bill: "there should be some more small areas that helps the users switch regions in our websites". The header and the home page had the switch; someone who
landed on a list, an item or a quick view had to scroll back up for it. `src/components/RegionLine.tsx` is one line, a flag and the region's name with the browser's own
menu behind it, and it now stands on lists, by the price rows, in the quick view and in the footer wherever one was missing. It is 36 files here.

- The choices are the site's own `COUNTRY_LIST`: a region added or closed changes every switch with no edit.
- It uses the header's own way of switching, so the pick is remembered and the page reprices or moves to the same page in that region.
- Never a pop-up, a banner or a heading, and no price is converted. 32px to the eye, 44px to a finger.

## 2027-01-02: Visitor counting starts when a person does something

Bill: "whats going on today? This is a huge issue can we fix please? I cant sustain this amount of cost"; "make sure you fix the other sites too". On 1 January a fleet of
robots running real Chrome opened some 200,000 TCG Prices card pages; each fired paid Vercel Web Analytics events, US$25 in a day. Of its sampled visits 73,000
loaded a page and 177 ever moved a mouse, scrolled, tapped or typed.

- `components/HumanAnalytics.tsx` and `lib/human-visit.ts` (the same files on every site) load Vercel's script only at the first real tap, key, scroll or mouse
  move. What came before (the page view, its source, test exposures) is held and sent then. A tab sends at most 300 events.
- Nobody is blocked and no link, tag, price or page waits for it. A person who leaves without touching anything is no longer counted, so visitor numbers step down
  on the day this goes live; buy clicks do not. Compare rates across that day with care.
- `tests/human-analytics.test.ts` fails a bare `<Analytics>`.

## 2027-01-02: the visitor counting fix went out at once

Owner, 2027-01-02: "make urgent releases just in case our other sites get flooded tomorrow". So the change that makes visitor counting
wait for a real person was released out of turn, with `[owner-now] [urgent] [deploy]`, instead of riding the next price release. That yes
covered this one release only.

## 2027-01-02: Vercel counts buy clicks only

Owner: "I only care about the buy-click events really. So can we remove all of the useless analytics across all of our websites so that it's only the
buy-click events that are showing through Versal analytics?" Vercel bills every page view and event, and buy clicks were under 2% of them.

- `lib/human-visit.ts` `KEEP_EVENTS` (`buy_click`, and `buy_product`, the same click with its product named) is the whole list. `guardCalls` stands in front
  of Vercel's `window.va`, so every other `track()` call is dropped in the browser and costs nothing; the calls themselves were left in the code.
  `COUNT_PAGE_VIEWS` is false: page views and visitors are no longer counted. Turning it on counts people who did something again.
- A server-side `track()` would skip that gate, so there is none (`tests/human-analytics.test.ts`).
- What stops: visitor and page view numbers, A/B test results (they need the "seen" event), visit steps, page speed, AI referrals, search words, ad views.

## 2027-01-02: The footer sits inside CountryProvider

The release of 2 Jan (13:54 UTC) failed on every page: "useCountry outside CountryProvider". The region switch added to the footer that day (#585) reads the
visitor's region, and the footer was drawn just after the provider closed. Typecheck, lint and the tests all passed, because only a build draws the pages.
The provider now closes after the footer (`tests/region-line.test.ts`). The owner's urgent release of the visitor counting fix ("make urgent releases just in
case our other sites get flooded tomorrow") goes out with this fix.

## 2027-01-02: Premium leads with the price lock

Owner: "Please make it clear that the prices are locked in for premium and it wont go up if you pay today when the prices go up"; "this is a big
selling point". The promise was the last clause of a small grey note.

- Under the plan page's main button there is now one plain box (`components/plans/PriceLock.tsx`): the lock first, then the March rise and what
  waiting costs. Each paid plan says its own price is locked in, and so do the padlock offers.
- It always names the normal price, never the New Year one: that 20% lasts a year, then the joined-at price applies.
- What is true in the billing: a running plan stays on the price it was bought at, monthly or yearly. Changing plan or billing, or cancelling and
  joining again, takes that day's price, and a pass is paid once and locks nothing. The page says so under "Will my price go up?".
- So never move a member's running plan to a dearer price: the page promises it. The dated box goes by the clock on 1 March 2027; the lock stays.
- OP Compare's terms said a price change could reach a member at their next renewal. They now promise what RiftCompare's do: the price a member
  joined at does not rise while the plan stays active.
- `tests/price-lock.test.ts`.
