import type { OpenSearchSite } from "@/lib/opensearch";
import { SITE_URL } from "@/lib/site";

// This site's address-bar search engine (lib/opensearch.ts): the results page its own search box opens.
export const OPENSEARCH: OpenSearchSite = {
  name: "OP Compare",
  description: "One Piece Card Game prices compared across stores.",
  origin: SITE_URL.replace(/\/+$/, ""),
  path: "/browse?q={searchTerms}",
  form: "/browse",
};
