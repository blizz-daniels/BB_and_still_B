import { starterAssets } from "../asset-library/starter-assets";
import { assetKey } from "../../world/world-blueprint";
import type { WorldAsset, WorldBlueprint } from "../../world/world-blueprint";

const snapshots: WorldAsset[] = starterAssets.flatMap((entry) => {
  const data = entry.revisions[0]?.data;
  return data?.content.kind === "procedural" ? [{ id: entry.id, revision: 1, data: { ...data, content: data.content } }] : [];
});

const stall = assetKey({ id: "BLD-KALAGOS-STALL-001", revision: 1 });
const shop = assetKey({ id: "BLD-KALAGOS-SHOPHOUSE-001", revision: 1 });
const tree = assetKey({ id: "VEG-KALAGOS-SHADE-001", revision: 1 });
const crate = assetKey({ id: "PROP-KALA-CRATE-001", revision: 1 });
const barrier = assetKey({ id: "PROP-KALA-BARRIER-001", revision: 1 });

export const marketQuarter: WorldBlueprint = {
  format: "bb-world", version: 1, id: "world.kalagos.market-quarter", name: "Market Quarter", seed: 27491,
  terrain: { width: 120, depth: 96, relief: 0.45, surface: "Laterite", edits: [] },
  lighting: "Daylight",
  assets: snapshots,
  roads: [
    { id: "road-market-avenue", name: "Market Avenue", start: [-57, 9], end: [57, 9], width: 8 },
    { id: "road-coast", name: "Coast Road", start: [4, -43], end: [4, 43], width: 7 },
    { id: "road-traders", name: "Traders Lane", start: [-57, -15], end: [4, -15], width: 5 },
    { id: "road-courtyard", name: "Courtyard Lane", start: [4, -20], end: [57, -20], width: 5 },
  ],
  districts: [
    { id: "district-market", name: "Market Row", start: [-52, -39], end: [-2, -19], use: "Market" },
    { id: "district-frontage", name: "Avenue Frontage", start: [-51, -10], end: [-2, 3], use: "Mixed use" },
    { id: "district-garden", name: "Coast Garden", start: [11, -14], end: [51, 1], use: "Green space" },
    { id: "district-court", name: "Clockmaker Court", start: [13, 16], end: [51, 35], use: "Residential" },
  ],
  placements: [
    { id: "place-gate", name: "Market service barrier", asset: barrier, at: [-4.8, -20], yaw: 86, scale: 1.1 },
    { id: "place-crate-a", name: "Produce delivery crate", asset: crate, at: [-46, -21.6], yaw: 18, scale: 1 },
    { id: "place-crate-b", name: "Return crate", asset: crate, at: [-44.5, -21.2], yaw: -6, scale: 0.85 },
    { id: "place-corner-shop", name: "Coast Road corner shop", asset: shop, at: [13, -28], yaw: 0, scale: 1.12 },
    { id: "place-garden-stall", name: "Garden fruit stall", asset: stall, at: [37, 0], yaw: 0, scale: 1.05 },
    { id: "place-tree-west", name: "Market end shade tree", asset: tree, at: [-52.5, -22.5], yaw: 40, scale: 1.25 },
    { id: "place-tree-east", name: "Crossing shade tree", asset: tree, at: [11, 15.6], yaw: 130, scale: 1.05 },
  ],
  layouts: [
    { id: "layout-market", name: "Market stall", asset: stall, origin: [-46, -34], spacing: [7, 8],
      rows: 2, columns: 6, yaw: 0, scale: 1.15, jitter: 0.45 },
    { id: "layout-avenue", name: "Avenue shophouse", asset: shop, origin: [-44, -0.6], spacing: [10.3, 7],
      rows: 1, columns: 4, yaw: 0, scale: 1, jitter: 0.1 },
    { id: "layout-court", name: "Court frontage", asset: shop, origin: [20, 22], spacing: [10.2, 7],
      rows: 1, columns: 3, yaw: 180, scale: 0.92, jitter: 0.3 },
    { id: "layout-garden", name: "Garden shade tree", asset: tree, origin: [14, -11], spacing: [8.3, 9.5],
      rows: 2, columns: 5, yaw: 18, scale: 1, jitter: 0.65 },
    { id: "layout-market-trees", name: "Market boundary tree", asset: tree, origin: [-50, -40.7], spacing: [9, 5],
      rows: 1, columns: 6, yaw: 21, scale: 1.05, jitter: 0.5 },
  ],
  overrides: [],
  markers: [
    { id: "marker-market-workers", name: "Market arrival", at: [-29, -20], kind: "NPC spawn" },
    { id: "marker-garden-walkway", name: "Garden entrance", at: [13, 2.5], kind: "Navigation point" },
    { id: "marker-transformer", name: "Avenue utility junction", at: [-4, 2.7], kind: "Utility node" },
    { id: "marker-shop-interior", name: "Corner shop entrance", at: [13, -25], kind: "Interior anchor" },
  ],
  routes: [
    { id: "route-avenue-traffic", name: "Avenue traffic", start: [-52, 7.7], end: [52, 7.7], kind: "Traffic" },
    { id: "route-market-walk", name: "Market pedestrian corridor", start: [-51, -19], end: [-2, -19], kind: "Pedestrian" },
    { id: "route-utility", name: "Avenue utility corridor", start: [-46, 2.7], end: [-4, 2.7], kind: "Utility" },
  ],
};
