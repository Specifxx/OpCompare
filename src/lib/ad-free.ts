// Ad-free first paint for members (RiftCompare's lib/ad-free-boot.ts): the
// oc_adfree hint cookie, written by useMe() for Plus and Premium accounts, marks
// <html data-adfree> before the page paints, and CSS hides every
// [data-ad-placement]. A hint only: it unlocks nothing, and useMe() clears it
// the moment the account says otherwise.
export const AD_FREE_BOOT_SCRIPT = ``; // no-op since 2026-12-01: Plus and Premium keep the ads (owner)
