import { kalagosAssets } from "../../assets/kalagos-assets";
import { starterAssets } from "../../assets/starter-assets";
import { assetKey } from "../../world/world-blueprint";
import type { Placement, Point, WorldAsset, WorldBlueprint } from "../../world/world-blueprint";

const stall = "BLD-KALAGOS-STALL-001";
const shop = "BLD-KALAGOS-SHOPHOUSE-001";
const tree = "VEG-KALAGOS-SHADE-001";
const crate = "PROP-KALA-CRATE-001";
const terrace = "BLD-KALAGOS-TERRACE-001";
const mint = "BLD-KALAGOS-TERRACE-002";
const rose = "BLD-KALAGOS-TERRACE-003";
const lamp = "PROP-KALAGOS-LAMP-001";
const bench = "PROP-KALAGOS-BENCH-001";
const planter = "PROP-KALAGOS-PLANTER-001";

const reference = (id: string) => assetKey({ id, revision: 1 });
function place(id: string, name: string, type: string, x: number, z: number, yaw = 0, scale = 1): Placement {
  return { id, name, asset: reference(type), at: [x, z], yaw, scale };
}

function path(id: string, name: string, points: Point[]): WorldBlueprint["routes"] {
  return points.slice(1).map((end, index) => ({
    id: `${id}-${index + 1}`, name, start: points[index]!, end, kind: "Pedestrian",
  }));
}

export const spawn = {
  charles: [-25, 5.55] as Point,
  reggie: [-25.2, 8.15] as Point,
  yaw: -1.12,
};

export const destinations = [
  { id: "market", name: "Traders’ Market", at: [-22, -28.6] },
  { id: "provisions", name: "Ade Provisions", at: [-20, -5.55] },
  { id: "court", name: "Clockmaker Court", at: [-20, 10] },
  { id: "garden", name: "Coast Garden", at: [26, -12] },
  { id: "buka", name: "Mama Bisi’s Buka", at: [26, 5.55] },
] as const satisfies ReadonlyArray<{ id: string; name: string; at: Point }>;

export type DestinationId = typeof destinations[number]["id"];

export const shopSigns = [
  { at: [-31, -10], name: "COAST PRINT", sub: "COPIES  /  DATA", color: "#2d625e", yaw: 0 },
  { at: [-20, -10], name: "ADE PROVISIONS", sub: "FOOD  /  HOUSEHOLD", color: "#315b43", yaw: 0 },
  { at: [-8, -10], name: "KALA TAILORS", sub: "ALTERATIONS  /  READY TO WEAR", color: "#82462e", yaw: 0 },
  { at: [26, 11.55], name: "MAMA BISI'S BUKA", sub: "RICE  /  STEW  /  COLD DRINKS", color: "#804232", yaw: Math.PI },
] as const;

export const crossings = [
  { across: "z", at: [5.25, 0], width: 8.4 },
  { across: "x", at: [10, 5.55], width: 7.2 },
  { across: "x", at: [10, -5.55], width: 7.2 },
  { across: "z", at: [-38, -20], width: 5 },
] as const;

const plots = [
  place("coast-print", "Coast Print", shop, -31, -10),
  place("ade-provisions", "Ade Provisions", shop, -20, -10),
  place("kala-tailors", "Kala Tailors", shop, -8, -10),
  place("mama-bisi", "Mama Bisi’s Buka", shop, 26, 11.55, 180),
  place("court-west", "Clockmaker Court 1", mint, -33, 15, 180),
  place("court-central", "Clockmaker Court 2", terrace, -20, 15, 180),
  place("court-east", "Clockmaker Court 3", rose, -7.5, 15, 180),
  place("court-inner-west", "Clockmaker Court 4", rose, -30, 27, 180),
  place("court-inner-east", "Clockmaker Court 5", mint, -15, 27, 180),
  place("coast-flats", "Coast Road flats", terrace, 23, 24, -90),
  place("coast-house", "Avenue residence", mint, 37.5, 16, 160, 0.88),
];

const garden = [
  place("garden-entry", "Coast Garden planter", planter, 22.5, -8.2, 90),
  place("garden-east-planter", "East planter", planter, 32, -13.9),
  place("garden-north-planter", "North planter", planter, 28.5, -22, 90),
  place("garden-bench-west", "West bench", bench, 22, -13.5),
  place("garden-bench-east", "East bench", bench, 30, -10.5, 180),
  place("garden-bench-north", "North bench", bench, 24.2, -21.3, 90),
];

const streetTrees: readonly Point[] = [
  [-35.6, 8.5], [-11, 7.75], [1, 8.8], [-15, -7.5], [-3, -8.5], [20, 8.6], [33, 8.7],
  [21, -9.4], [33, -9.8], [18, -19], [31.2, -19.8], [36.5, -14], [36.5, -22],
  [-38, -33], [-4, -33.5], [3, -29], [-35.5, 22], [-2, 27.5], [35, 25.5], [34, -29],
];

const used = new Set([stall, shop, tree, crate, terrace, mint, rose, lamp, bench, planter]);
const assets: WorldAsset[] = [...starterAssets, ...kalagosAssets].flatMap(({ id, revisions }) => {
  const data = revisions[0]?.data;
  return used.has(id) && data?.content.kind === "procedural"
    ? [{ id, revision: 1, data: { ...data, content: data.content } }] : [];
});

export const marketQuarter: WorldBlueprint = {
  format: "bb-world", version: 1, id: "world.kalagos.market-quarter.playable", name: "Market Quarter", seed: 27491,
  terrain: { width: 88, depth: 72, relief: 0.12, surface: "Laterite", edits: [] }, lighting: "Daylight", assets,
  roads: [
    { id: "market-avenue", name: "Market Avenue", start: [-44, 0], end: [44, 0], width: 8.4 },
    { id: "coast-road", name: "Coast Road", start: [10, -36], end: [10, 36], width: 7.2 },
    { id: "traders-lane", name: "Traders Lane", start: [-44, -20], end: [10, -20], width: 5 },
  ],
  districts: [
    { id: "trade-block", name: "Traders’ Market", start: [-42, -35], end: [4, -22.5], use: "Market" },
    { id: "avenue-frontage", name: "Avenue Frontage", start: [-40, -18], end: [5, -4.2], use: "Mixed use" },
    { id: "clockmaker-court", name: "Clockmaker Court", start: [-40, 7], end: [4, 33], use: "Residential" },
    { id: "coast-garden", name: "Coast Garden", start: [17, -27], end: [40, -7], use: "Green space" },
    { id: "coast-frontage", name: "Coast Frontage", start: [16, 7], end: [41, 33], use: "Mixed use" },
  ],
  placements: [
    ...plots, ...garden,
    ...streetTrees.map(([x, z], index) => place(`shade-${index + 1}`, "Shade tree", tree, x, z, index * 17,
      0.92 + 0.12 * (index % 4))),
    ...[-34, -22, -11, 1, 19, 34].flatMap((x, index) => [
      place(`lamp-north-${index + 1}`, "North pavement streetlight", lamp, x, -4.72),
      place(`lamp-south-${index + 1}`, "South pavement streetlight", lamp, x + 3, 4.72, 180),
    ]),
    place("market-delivery-a", "Produce crate", crate, -33, -24.0),
    place("market-delivery-b", "Delivery crate", crate, -31.9, -24.1, 20, 0.76),
    place("market-delivery-c", "Produce crate", crate, -8.8, -31.7, 18, 0.88),
    place("buka-bench", "Buka waiting bench", bench, 29.3, 7.85, 180),
  ],
  layouts: [
    { id: "stalls-north", name: "North market stall", asset: reference(stall), origin: [-33.5, -31.2],
      spacing: [6.1, 3], rows: 1, columns: 6, yaw: 0, scale: 1.15, jitter: 0.15 },
    { id: "stalls-south", name: "South market stall", asset: reference(stall), origin: [-32, -25.65],
      spacing: [6.1, 3], rows: 1, columns: 6, yaw: 180, scale: 1.12, jitter: 0.15 },
  ],
  overrides: [],
  markers: destinations.map(({ id, name, at }) => ({ id, name, at, kind: "Navigation point" })),
  routes: [
    ...path("south-walk", "South avenue pavement", [[-40, 5.55], [-20, 5.55], [5.25, 5.55], [14.75, 5.55], [26, 5.55], [40, 5.55]]),
    ...path("north-walk", "North avenue pavement", [[-40, -5.55], [-38, -5.55], [-20, -5.55], [5.25, -5.55],
      [14.75, -5.55], [26, -5.55], [40, -5.55]]),
    ...path("crossing-avenue", "Market Avenue crossing", [[5.25, 5.55], [5.25, -5.55]]),
    ...path("market-link", "Walk to Traders’ Market", [[-38, -5.55], [-38, -16.4], [-38, -23.6], [-38, -28.6],
      [-22, -28.6], [0, -28.6]]),
    ...path("traders-sidewalk", "Traders Lane pavement", [[-38, -16.4], [-3.5, -16.4], [5.25, -16.4], [5.25, -5.55]]),
    ...path("garden-link", "Garden promenade", [[26, -5.55], [26, -12], [26, -23]]),
    ...path("garden-transverse", "Garden path", [[19, -12], [26, -12], [37, -12]]),
    ...path("court-link", "Clockmaker Court entrance", [[-20, 5.55], [-20, 10], [-12.7, 10], [-12.7, 23], [-20, 23]]),
  ],
};
