// Stores we listed and then removed (not banned). Their old /stores/<key> pages 301 to /stores, so a removed store's URL
// never 404s (URL freeze, owner 2026-11-17).
//
// - ateliertcg (L'Atelier TCG, CA): removed 2026-12-14. It asked to be listed and agreed to link back; no link by the
//   14 Dec deadline and no reply to two reminders (link-or-leave rule, owner 2026-11-28).
export const RETIRED_STORES: readonly string[] = ["ateliertcg"];

export function isRetiredStore(key: string): boolean {
  return RETIRED_STORES.includes(key.toLowerCase());
}
