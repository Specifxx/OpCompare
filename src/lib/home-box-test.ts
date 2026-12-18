// hb1, the box-first home A/B on OP Compare (owner, 2026-12-17: "redesign the front page of Rift Compare and OP Compare ... change it
// to sealed products ... focus on booster boxes, because booster packs aren't going to make us much money"; "we need to encourage
// people to buy cases"). The read that day (30 days): ~91% of TCGplayer commission across the sites came from sealed pages, and OP's
// sealed pages drew ~0.8 buy clicks per visitor against ~0.6 on card pages; packs were 5% of buy clicks or less everywhere. OP's home
// opens with its popular CARDS and has four "Most popular sealed" tiles under them.
// Arm "box": right under the hero, eight booster boxes and cases (pre-orders first, then sets newest first: box, then case), each
// tile with its price in the visitor's market; the cards follow, and the old four-tile sealed row steps aside. Arm "off": today.
//
// One coin per browser (localStorage `hb1-arm`, 50/50), tossed by HB1_BOOT in <head> before the first paint on the home page only,
// which marks <html data-hb="<arm>">; globals.css shows the shelf only in the box arm, so the server HTML is one page for everyone and
// nothing moves. Independent of the f1 and smart-ad coins, so the tests cross evenly. Counted through ONE event, `op_hb1`
// {k: "<arm>:<stage>"}, each stage once a visit: "seen" (the home was drawn), then "buy" / "paid" (the visit's first buy / paid
// click, any page) and "nav" (the visitor went on to another page: not a bounce). RiftCompare's A/B reader line op-hb1. Read from
// 21 Dec (sequential), end 31 Dec; the winner ships as an ordinary change.
//
// NO COIN SINCE 2026-12-18 (owner: "can we not do half and half? Lets just change it to boxes for now and see how it performs in
// 7 days"; "cases are important"). The shelf is shown to everyone by globals.css (server HTML, no arm needed) and a set's case comes
// before its box. The boot script only labels the visit for counting: arm "all" (a new label, so its counts never mix with the
// 50/50 day), written over any earlier "off"/"box". Read as a before/after against the home's 10-17 Dec baseline (RiftCompare's
// reader, op-hb1, first on 25 Dec). Counting runs to HB1_END.
import { trackWhenReady } from "./track-ready";

export const HB1_KEY = "hb1-arm";
export const HB1_EVENT = "op_hb1";
export const HB1_START = Date.parse("2026-12-18T00:00:00Z");
export const HB1_END = Date.parse("2027-01-15T00:00:00Z");
export type Hb1Arm = "all";

export const HB1_BOOT = `(function(){try{var n=Date.now();if(n<${HB1_START}||n>=${HB1_END})return;var v=localStorage.getItem(${JSON.stringify(HB1_KEY)});if(!v&&!/^\\/(au|uk|ca|eu|sg)?\\/?$/.test(location.pathname))return;localStorage.setItem(${JSON.stringify(HB1_KEY)},"all");if(localStorage.getItem(${JSON.stringify(HB1_KEY)})!=="all")return;document.documentElement.setAttribute("data-hb","all");}catch(e){}})();`;

/** This visitor's arm as the boot script set it; "" outside the test or off a browser. */
export function hb1Arm(): Hb1Arm | "" {
  if (typeof document === "undefined") return "";
  const a = document.documentElement.getAttribute("data-hb");
  return a === "all" ? a : "";
}

export type Hb1Stage = "seen" | "buy" | "paid" | "nav";

export function hb1Once(stage: Hb1Stage): void {
  const arm = hb1Arm();
  if (!arm) return;
  const key = `hb1-${stage}`;
  try {
    if (sessionStorage.getItem(key)) return;
    // A goal counts only for a visit that drew the home (the exposure).
    if (stage !== "seen" && !sessionStorage.getItem("hb1-seen")) return;
    sessionStorage.setItem(key, "1");
  } catch {
    return;
  }
  trackWhenReady(HB1_EVENT, { k: `${arm}:${stage}` });
}

/** ConsentGatedAnalytics' buy-click listener. */
export function hb1Click(paid: boolean): void {
  if (!hb1Arm()) return;
  if (paid) hb1Once("paid");
  hb1Once("buy");
}
