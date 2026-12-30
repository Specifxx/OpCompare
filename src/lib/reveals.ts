// Where each card of a set in reveal season was shown (2026-12-30). A card's facts come from the catalogue the moment TCGplayer lists it;
// this file only says who showed it, and names the few cards shown in public that TCGplayer has not listed yet. Public reveals only: never a
// private group, a stolen file or a datamined asset. When TCGplayer lists an `extra`, the catalogue's own row takes its place.
export interface ExtraReveal {
  number: string;
  name: string;
  rarity: string;
  colors: string[];
  shownBy: string;
  url: string;
}

export interface SetReveals {
  /** Bandai's own post for a card, by the number after the dash. */
  posts: Record<string, string>;
  shownBy: string;
  extra: ExtraReveal[];
}

const EN = (id: string) => `https://x.com/ONEPIECE_tcg_EN/status/${id}`;
const VIDEO = { shownBy: "Shown in a preview video, 17 December", url: "https://www.youtube.com/watch?v=TsW38MGGdsI" };

export const REVEALS: Record<string, SetReveals> = {
  EB06: {
    shownBy: "Shown by Bandai on X",
    posts: {
      "043": EN("2137367970250662223"),
      "031": EN("2137005567956697543"),
      "026": EN("2136643185677877533"),
      "004": EN("2136280874249326777"),
      "015": EN("2135918448110641231"),
      "046": EN("2135556017408643192"),
      "035": EN("2135193652796239992"),
      "028": EN("2134831337886355752"),
      "018": EN("2134468926612336731"),
      "056": EN("2134106618828652724"),
      "044": EN("2133744078286155999"),
      "034": EN("2133381688226967913"),
      "025": EN("2133019299941859779"),
      "013": EN("2132656915427524980"),
      "008": EN("2132294604254822882"),
      "055": EN("2131932140824596588"),
      "009": EN("2131569747787383168"),
      "058": EN("2131207382029992270"),
      "045": EN("2130844994227319178"),
      "037": EN("2130482592969351327"),
      "022": EN("2130120286515208618"),
      "016": EN("2129757927271489753"),
      "003": EN("2129395424846889322"),
      "052": EN("2129033041448247621"),
      "042": EN("2128670651221156300"),
      "033": EN("2128308260050550812"),
      "024": EN("2127945871731900890"),
      "017": EN("2127583516313395678"),
      "001": EN("2127211665292689782"),
      "007": EN("2127221107937701970"),
    },
    extra: [
      { number: "EB06-002", name: "Sanji", rarity: "R", colors: ["Red"], ...VIDEO },
      { number: "EB06-012", name: "Adio & Divine Breath", rarity: "", colors: [], ...VIDEO },
      { number: "EB06-027", name: "Lucy", rarity: "", colors: [], ...VIDEO },
      { number: "EB06-036", name: "Scopper Gaban", rarity: "R", colors: ["Purple"], ...VIDEO },
      { number: "EB06-047", name: "Monkey.D.Luffy", rarity: "R", colors: ["Black"], ...VIDEO },
      { number: "EB06-053", name: "Gan.Fall & Pierre", rarity: "R", colors: ["Yellow"], ...VIDEO },
    ],
  },
};
