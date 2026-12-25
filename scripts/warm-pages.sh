#!/usr/bin/env bash
# The pages to open after a release or an import (scripts/warm-pages.mjs adds every link on the home page). Never fatal.
SITE_URL="${SITE_URL:-https://opcompare.app}" node "$(dirname "$0")/warm-pages.mjs" \
  /au /uk /ca /sg /eu /browse /cards /cards/all /price-guide /singles /sealed /sets /leaders /graded /movers /market /stores \
  /decks /decks/meta /guides /blog /keywords /colors /gallery /tools /tools/deal-finder /tools/should-i-grade \
  /op18-preorders /eb05-preorders /boxing-day /january-sales || true
