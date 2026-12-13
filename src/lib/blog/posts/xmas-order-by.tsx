import type { Country } from "../../country";
import { COUNTRIES } from "../../country";
import { impactUrl } from "../../affiliate";
import { TCGPLAYER_GIFT_CARD_URL, XMAS_ORDER_ADVICE, XMAS_OTHER_MARKETS, XMAS_SEND_DATES, shortDay, xmasDeliveryLive } from "../../xmas-delivery";

// Christmas send-by dates for the gift guide (owner, 2026-12-14: last-minute gift draw; lib/xmas-delivery.ts, the same data
// file on every card site): the market's national carrier's last recommended send dates, order two working days earlier,
// and what to do once they have passed. 1 to 24 December only; never a promise that a store delivers in time.
export function xmasOrderBySection(country: Country, now: number = Date.now()) {
  if (!xmasDeliveryLive(now)) return null;
  const m = COUNTRIES[country];
  const c = XMAS_SEND_DATES.find((x) => x.market === country);
  const giftCard = country === "US" || country === "CA";
  return {
    id: "order-by",
    title: "Will it arrive by Christmas?",
    body: (
      <>
        {c ? (
          <>
            <p>
              <strong>
                {c.carrier}&apos;s last recommended days to post in {m.place}:
              </strong>
            </p>
            <ul>
              {c.dates.map((d) => (
                <li key={d.service}>
                  {d.service}: <strong>{shortDay(d.date)}</strong>
                  {d.note ? ` (${d.note})` : ""}
                </li>
              ))}
            </ul>
            {c.footnote && <p>{c.footnote}</p>}
            <p>
              {XMAS_ORDER_ADVICE}{" "}
              <a href={c.source} rel="nofollow noopener" target="_blank">
                {c.carrier}&apos;s dates
              </a>
              .
            </p>
          </>
        ) : (
          <p>{XMAS_OTHER_MARKETS} A store needs a day or two to pack, so order early.</p>
        )}
        <p>
          <strong>Too late to post?</strong> Every price here is a {m.adjective} store&apos;s, so it posts fastest, and a store near you may let you collect in person:
          ask the store before you pay.
          {giftCard && (
            <>
              {" "}
              Or give a digital gift card, emailed and schedulable for Christmas morning:{" "}
              <a href={impactUrl(TCGPLAYER_GIFT_CARD_URL, `oc-${country.toLowerCase()}-xmas-giftcard`)} rel="sponsored noopener" target="_blank">
                TCGplayer gift card
              </a>{" "}
              (Ad).
            </>
          )}
        </p>
      </>
    ),
  };
}
