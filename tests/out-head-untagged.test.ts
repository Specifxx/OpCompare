import { test } from "node:test";
import assert from "node:assert/strict";
import { GET, HEAD } from "../src/app/out/tcgplayer/route";
import { looksLikeBot } from "../src/lib/bot-click";

const DEST = "https://www.tcgplayer.com/product/1?x=1";
const url = `https://example.test/out/tcgplayer?u=${encodeURIComponent(DEST)}&sharedid=abc`;
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0 Safari/537.36";

test("a HEAD request is always sent to TCGplayer untagged, even with a browser UA", () => {
  const res = HEAD(new Request(url, { method: "HEAD", headers: { "user-agent": CHROME, "accept-language": "en-US" } }));
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("location"), DEST);
});

test("a person's GET with a browser UA keeps the affiliate tag", () => {
  const res = GET(new Request(url, { headers: { "user-agent": CHROME, "accept-language": "en-US" } }));
  assert.notEqual(res.headers.get("location"), DEST);
});

test("a WhatsApp link preview counts as a bot, Cubot phones do not", () => {
  assert.equal(looksLikeBot(new Headers({ "user-agent": "WhatsApp/2.23.20.0" })), true);
  assert.equal(looksLikeBot(new Headers({ "user-agent": "Mozilla/5.0 (Linux; Android 10; Cubot X30) Chrome/120" })), false);
});
