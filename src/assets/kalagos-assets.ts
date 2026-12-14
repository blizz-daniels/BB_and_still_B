import { original, piece } from "./starter-assets";
import type { AssetEntry } from "../engine/assets/asset-definition";

const plaster = "#e7d7ab";
const iron = "#334a43";
const glass = "#527978";
const lumber = "#ae754b";
const cement = "#c8b999";

function house(id: string, name: string, walls: string, roof: string): AssetEntry {
  return original(id, name, "Building", [
    piece("footing", "Raised foundation", [8.35, 0.32, 6.0], [0, 0.16, 0], cement, { collider: true }),
    piece("masonry", "Painted block walls", [8, 3.82, 5.65], [0, 2.18, 0], walls, { collider: true }),
    ...[-1, 1].map((side, index) => ({
      ...piece(`roof-${index}`, "Pitched zinc roof", [8.8, 0.16, 3.57], [0, 4.62, side * 1.65], roof,
        { pattern: "Corrugated metal" }),
      rotation: [side * 22, 0, 0] as const,
    })),
    piece("ridge", "Ridge cap", [8.9, 0.15, 0.18], [0, 5.27, 0], roof),
    piece("roof-fill", "Gable infill", [7.9, 0.92, 2.35], [0, 4.51, 0], walls),
    piece("entrance", "Painted front door", [1.13, 1.85, 0.08], [-0.44, 1.22, 2.85], iron),
    piece("step", "Front step", [2.22, 0.18, 0.65], [-0.44, 0.10, 3.13], cement),
    piece("balcony", "Balcony slab", [5.05, 0.18, 1.04], [0.78, 2.25, 3.08], plaster, { collider: true }),
    piece("rail", "Balcony rail", [5.05, 0.095, 0.085], [0.78, 3.00, 3.55], iron),
    ...[-1.61, -0.81, -0.01, 0.79, 1.59, 2.39, 3.19].map((x, index) =>
      piece(`baluster-${index}`, "Rail upright", [0.047, 0.72, 0.055], [x, 2.61, 3.55], iron)),
    ...[[-2.73, 1.36], [2.23, 1.36], [-2.74, 3.20], [0.42, 3.20], [2.47, 3.20]].flatMap(([x, y], index) => [
      piece(`lintel-${index}`, "Plaster window surround", [1.18, 0.96, 0.09], [x!, y!, 2.85], plaster),
      piece(`window-${index}`, "Window glazing", [0.97, 0.76, 0.06], [x!, y!, 2.91], glass),
      piece(`bar-${index}`, "Window mullion", [0.055, 0.78, 0.03], [x!, y!, 2.95], iron),
    ]),
    piece("tank", "Rainwater tank", [1.0, 1.06, 1.0], [-3.2, 0.58, -3.0], iron, { shape: "Cylinder" }),
    piece("downpipe", "Rainwater pipe", [0.085, 3.75, 0.085], [-3.75, 1.96, 2.91], plaster, { shape: "Cylinder" }),
  ]);
}

const terrace = house("BLD-KALAGOS-TERRACE-001", "Clockmaker Court Ochre Terrace", "#cf9257", "#764f3e");
const mintHouse = house("BLD-KALAGOS-TERRACE-002", "Clockmaker Court Mint Terrace", "#86a28a", "#48635e");
const roseHouse = house("BLD-KALAGOS-TERRACE-003", "Clockmaker Court Rose Terrace", "#be7564", "#695159");

const lamp = original("PROP-KALAGOS-LAMP-001", "Market Avenue Streetlight", "Prop", [
  piece("base", "Streetlight footing", [0.32, 0.12, 0.32], [0, 0.06, 0], cement, { shape: "Cylinder" }),
  piece("post", "Steel post", [0.12, 4.05, 0.12], [0, 2.03, 0], iron, { shape: "Cylinder", collider: true }),
  piece("arm", "Lamp arm", [0.11, 0.12, 0.88], [0, 4.00, 0.42], iron),
  piece("shade", "Lamp housing", [0.36, 0.12, 0.52], [0, 3.96, 0.90], iron),
  piece("light", "Frosted lens", [0.26, 0.055, 0.36], [0, 3.87, 0.90], plaster),
]);

const bench = original("PROP-KALAGOS-BENCH-001", "Coast Garden Bench", "Prop", [
  piece("seat", "Timber seat", [1.85, 0.12, 0.55], [0, 0.46, 0], lumber, { collider: true, pattern: "Wood" }),
  piece("back-a", "Upper timber rail", [1.85, 0.19, 0.08], [0, 0.92, -0.24], lumber, { pattern: "Wood" }),
  piece("back-b", "Lower timber rail", [1.85, 0.13, 0.08], [0, 0.70, -0.24], lumber),
  ...[-0.73, 0.73].flatMap((x, index) => [
    piece(`leg-${index}`, "Steel bench leg", [0.09, 0.45, 0.47], [x, 0.22, 0], iron),
    piece(`support-${index}`, "Backrest support", [0.07, 0.56, 0.07], [x, 0.69, -0.26], iron),
  ]),
]);

const planter = original("PROP-KALAGOS-PLANTER-001", "Coast Garden Planter", "Prop", [
  piece("coping", "Painted concrete planter", [2.0, 0.38, 1.1], [0, 0.19, 0], plaster, { collider: true }),
  piece("soil", "Laterite soil", [1.82, 0.06, 0.95], [0, 0.39, 0], "#866144"),
  ...[-0.58, 0, 0.58].map((x, index) => piece(`shrub-${index}`, "Flowering hedge", [0.7, 0.57, 0.76],
    [x, 0.59, 0], index === 1 ? "#708e40" : "#456b47", { shape: "Sphere" })),
]);

export const kalagosAssets = [terrace, mintHouse, roseHouse, lamp, bench, planter];
