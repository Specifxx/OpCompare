import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeEmail } from "../src/lib/email-preferences";
import { newsletterListHeaders } from "../src/lib/email";

// Unsubscribe options (owner, 2026-11-30; Spam Act 2003 and CAN-SPAM).
test("normalizeEmail lowercases and refuses junk", () => {
  assert.equal(normalizeEmail("  DL@Gmail.com "), "dl@gmail.com");
  assert.equal(normalizeEmail("nope"), null);
  assert.equal(normalizeEmail(42), null);
  assert.equal(normalizeEmail("a@b.c".padEnd(250, "x")), null);
});

test("newsletter mail carries List-Unsubscribe plus the RFC 8058 one-click post, pointing at the API route", () => {
  const h = newsletterListHeaders("https://opcompare.app/newsletter/unsubscribe?token=abc");
  assert.equal(h["List-Unsubscribe"], "<https://opcompare.app/api/newsletter/unsubscribe?token=abc>");
  assert.equal(h["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
});

test("the admin route is gated, the member route is same-origin and own-address only", () => {
  const admin = readFileSync("src/app/api/admin/unsubscribe-email/route.ts", "utf8");
  assert.match(admin, /requireAdminApi\(req, \{ mutation: true \}\)/);
  const me = readFileSync("src/app/api/account/email-prefs/route.ts", "utf8");
  assert.match(me, /sameOrigin\(req\)/);
  assert.match(me, /user\.email\.toLowerCase\(\)/);
  assert.doesNotMatch(me, /body\??\.email/);
});
