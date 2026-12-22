// 2026-12-22: five shops here say on their own pages that they take no online orders or post nothing (Columbus Card Shop: "Our online store
// is not currently accepting orders"), and named one as the cheapest on 74 products. DexCompare and MTG Compare publish the list.
import test from "node:test";
import assert from "node:assert/strict";
import { closedKeys, loadClosedShops } from "../src/lib/closed-shops";

const now = new Date("2026-12-22T19:30:00Z");
const files = (dex: unknown, mtg: unknown, every: unknown = null) => async (url: string) => {
  if (url.includes("/TCGEmpire/closed-shops/")) return every;
  const site = url.includes("/CompareEmpire/") ? "dex" : "mtg";
  if (url.endsWith("/src/data/stores.json")) return [{ key: "cgg", base: "https://www.boardgamesdallas.com/" }, { key: "larrys", base: "https://larrysgamestore.com" }];
  return site === "dex" ? dex : mtg;
};

test("both sisters' closed shops are read by host, for three days", async () => {
  const hosts = await loadClosedShops(now, files({ cgg: "2026-12-22T14:50:00Z", gone: "2026-12-22T14:50:00Z" }, { larrys: "2026-12-22T14:10:00Z" }));
  assert.deepEqual([...hosts.keys()].sort(), ["boardgamesdallas.com", "larrysgamestore.com"]);
  assert.deepEqual([...(await loadClosedShops(now, files({ cgg: "2026-12-19T14:50:00Z" }, {})))], [], "last said so over 72 hours ago");
});

test("RiftCompare's daily list covers the shops neither sister reads", async () => {
  // Atomili sells One Piece singles only: no page of theirs is on DexCompare or MTG Compare.
  const every = { at: "2026-12-22T13:00:00Z", read: 1600, shops: { "atomilicollectables.com": { at: "2026-12-22T13:00:00Z", says: "Order online and pick up at the counter" }, "old.example": { at: "2026-12-18T13:00:00Z", says: "We do not ship" } } };
  assert.deepEqual([...(await loadClosedShops(now, files({}, {}, every))).keys()], ["atomilicollectables.com"], "an entry over 72 hours old is forgotten");
  const both = await loadClosedShops(now, files({ cgg: "2026-12-22T14:50:00Z" }, {}, every));
  assert.deepEqual([...both.keys()].sort(), ["atomilicollectables.com", "boardgamesdallas.com"]);
});

test("a list that is missing or unreadable closes nobody, and the other one still counts", async () => {
  assert.deepEqual([...(await loadClosedShops(now, async () => null))], []);
  const broken = files({}, { larrys: "2026-12-22T14:10:00Z" });
  const hosts = await loadClosedShops(now, async (url) => {
    if (url.includes("/CompareEmpire/")) throw new Error("timeout");
    return broken(url);
  });
  assert.deepEqual([...hosts.keys()], ["larrysgamestore.com"]);
});

test("our own store is found by its address, whatever its key", () => {
  const stores = [{ key: "boardgamesdallas", base: "https://boardgamesdallas.com" }, { key: "open", base: "https://open.example" }];
  assert.deepEqual(closedKeys(stores, new Map([["boardgamesdallas.com", []]]), "sealed"), ["boardgamesdallas"]);
  assert.deepEqual(closedKeys(stores, new Map(), "sealed"), []);
});

test("a shop that posts single cards only keeps its cards and loses its boxes", async () => {
  // Game Grid Lehi, 22 December 2026: "We are only able to ship TCG singles at this time. All other items we are unable to ship".
  const every = { shops: { "store.gglehi.com": { at: "2026-12-22T13:00:00Z", says: "We are only able to ship TCG singles at this time.", posts: ["singles"] } } };
  const closed = await loadClosedShops(now, files({}, {}, every));
  const stores = [{ key: "gglehi", base: "https://store.gglehi.com" }];
  assert.deepEqual(closedKeys(stores, closed, "singles"), []);
  assert.deepEqual(closedKeys(stores, closed, "sealed"), ["gglehi"]);
});
