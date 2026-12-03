// EMAIL PREFERENCES AND "UNSUBSCRIBE FROM EVERYTHING" (owner, 2026-11-30: a reader asked to be taken off every list, and every site
// needs unsubscribe options; Australian Spam Act and CAN-SPAM). One address, two switches a member sees on /profile:
//   • alerts — price-drop and watch emails (AlertMute, the same row the one-click link writes; the watchlist is untouched)
//   • news   — news, offers and the 3-day pass (the gp3 opt-out Counter row, read by premium-gift-pass-server.ts); turning it
//              off also removes the address from the newsletter and release-alert lists.
// "Everything" is both switches off. Per request, uncached, select-limited, called only from /api routes (the member route
// and the admin route); it never sends mail. No address leaves the database.
import { prisma } from "./db";
import { giftOptOutKey } from "./premium-gift-pass";

export type EmailPrefs = { alerts: boolean; news: boolean };

export function normalizeEmail(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const e = v.trim().toLowerCase();
  return e.length > 0 && e.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}

export async function getEmailPrefs(email: string): Promise<EmailPrefs> {
  const [mute, newsOptOut] = await Promise.all([
    prisma.alertMute.findUnique({ where: { email }, select: { email: true } }),
    prisma.counter.findUnique({ where: { key: giftOptOutKey(email) }, select: { key: true } }),
  ]);
  return { alerts: mute === null, news: newsOptOut === null };
}

export async function setAlertsPref(email: string, on: boolean, source = "profile"): Promise<void> {
  if (on) await prisma.alertMute.deleteMany({ where: { email } });
  else await prisma.alertMute.upsert({ where: { email }, create: { email, source }, update: {} });
}

/** Off: record the opt-out and drop the address from the newsletter and release-alert lists. On: lift the opt-out only (never re-subscribes). */
export async function setNewsPref(email: string, on: boolean): Promise<{ newsletterRemoved: number; releaseAlertsRemoved: number }> {
  const key = giftOptOutKey(email);
  if (on) {
    await prisma.counter.deleteMany({ where: { key } });
    return { newsletterRemoved: 0, releaseAlertsRemoved: 0 };
  }
  await prisma.counter.upsert({ where: { key }, create: { key, value: Math.floor(Date.now() / 1000) }, update: {} });
  const [n, r] = await Promise.all([prisma.newsletterSubscriber.deleteMany({ where: { email } }), prisma.setReleaseAlert.deleteMany({ where: { email } })]);
  return { newsletterRemoved: n.count, releaseAlertsRemoved: r.count };
}

/** Both switches off, for an address that asked by email. Idempotent. */
export async function unsubscribeEverywhere(email: string, source = "admin"): Promise<{ email: string; newsletterRemoved: number; releaseAlertsRemoved: number }> {
  await setAlertsPref(email, false, source);
  const r = await setNewsPref(email, false);
  return { email, ...r };
}
