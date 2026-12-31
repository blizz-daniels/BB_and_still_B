import type { Venue } from "./places";
import type { construction } from "./storeys";
import { batch, disc } from "../street";

import { inset, coreZ, seatX } from "./floorPlan";
type Build = ReturnType<typeof construction>;
type Batch = ReturnType<typeof batch>;
const teal = "#155653",
  cream = "#f8e6c8",
  brass = "#dba34b",
  oak = "#884632",
  steel = "#9eb4b6";

export function slab(
  p: Venue,
  y: number,
  put: (...args: [number, number, number, number, number, number]) => void,
) {
  const back = coreZ(p),
    side = p.w / 2;
  // The stair mesh supplies its own landing and the car supplies its floor.
  put(0, y, inset(p) / 2, p.w, 0.24, p.l - inset(p));
  for (const [a, b] of [
    [-side, p.h > 6.61 ? -5.4 : -1.3],
    [6.62, side],
  ] as const)
    put((a + b) / 2, y, back - inset(p) / 2, b - a, 0.24, inset(p));
  put(
    p.h > 6.61 ? 0.61 : 2.66,
    y,
    -p.l / 2 + 0.14,
    p.h > 6.61 ? 12.02 : 7.92,
    0.24,
    0.28,
  );
}

export function landing(p: Venue, b: Batch, build: Build, y: number) {
  const z = coreZ(p),
    { wall } = build;
  for (const [a, c] of [
    [p.h > 6.61 ? -5.4 : -1.32, -1.25],
    [1.25, 6.72],
  ] as const) {
    wall((a + c) / 2, y + 1.54, z, c - a, 3.08, 0.14, teal);
    for (let x = a + 0.1; x < c; x += 0.24)
      b.add(x, y + 1.49, z + 0.09, 0.046, 2.94, 0.05, oak);
  }
  wall(0, y + 2.78, z, 2.5, 0.62, 0.14, teal);
  b.sign(
    p.h > 6.61 ? "LIFT   /   STAIRS" : "STAIRS",
    0,
    y + 2.77,
    z + 0.09,
    2.38,
    0.42,
    teal,
  );
  wall(6.7, y + 1.54, z - 1.87, 0.16, 3.08, 3.74, cream);
  b.add(0, y + 3.01, z - 1.8, 1.6, 0.07, 0.46, "#ffedbb");
  if (p.h < 6.61) wall(-1.31, y + 1.535, z - 1.85, 0.12, 3.07, 3.7, p.paint);
  if (y)
    b.sign(
      "LEVEL   0" + Math.round(y / 3.3),
      0,
      y + 1.7,
      -p.l / 2 + 0.18,
      1.94,
      0.5,
      teal,
    );
}

export function kitchen(p: Venue, b: Batch, build: Build) {
  const { wall, door } = build,
    { add, sign } = b,
    z = -p.l / 2 + Math.max(3.35, p.l * 0.28 - 1.13),
    xDoor = Math.min(5.3, p.w / 2 - 1.45),
    edge = p.w / 2,
    rear = -p.l / 2;
  // Openings run from left to right: kitchen, service pass, dish return.
  for (const [a, c] of [
    [-p.w / 2, -xDoor - 0.96],
    [-xDoor + 0.96, -1.85],
    [1.85, xDoor - 0.96],
    [xDoor + 0.96, p.w / 2],
  ] as const) {
    wall((a + c) / 2, 1.535, z, c - a, 3.07, 0.16, cream);
    add((a + c) / 2, 0.48, z + 0.09, c - a, 0.96, 0.04, teal);
    add((a + c) / 2, 1, z + 0.11, c - a, 0.05, 0.07, brass);
    for (let x = a + 0.1; x < c; x += 0.18)
      add(x, 0.48, z + 0.12, 0.038, 0.91, 0.04, oak);
  }
  for (const side of [-1, 1]) {
    const x = side * xDoor;
    wall(x, 2.73, z, 1.92, 0.68, 0.16, teal);
    door(
      x,
      0,
      z,
      side < 0 ? "KITCHEN" : "WASH",
      edge - xDoor < 3 ? -side : side,
    );
    sign(side < 0 ? "STAFF" : "DISH RETURN", x, 2.72, z + 0.1, 1.8, 0.36, teal);
    for (const t of [-1, 1])
      add(x + t * 0.99, 1.2, z + 0.1, 0.08, 2.4, 0.06, oak);
    // Screen sightlines from the front while keeping the receiving door clear.
    wall(side * 2.34, 1.53, z - 0.64, 0.14, 3.06, 1.22, cream);
    for (let i = 0; i < 8; i++)
      add(
        side * 3.1,
        1.26 + i * 0.155,
        z + 0.09,
        1.46,
        0.1,
        0.03,
        i % 2 ? teal : brass,
      );
  }
  wall(0, 0.54, z, 3.7, 1.08, 0.16, teal);
  wall(0, 2.64, z, 3.7, 0.86, 0.16, teal);
  sign(
    p.kind === "Cafe"
      ? "DRINKS   /   COLLECTION"
      : p.name.split(" ")[0] + "   /   COLLECTION",
    0,
    2.64,
    z + 0.1,
    3.41,
    0.47,
    teal,
  );
  wall(0, 1.1, z, 3.84, 0.09, 0.75, oak);
  for (const x of [-1.2, -0.4, 0.4, 1.2]) {
    add(x, 1.18, z, 0.5, 0.06, 0.5, cream, disc);
    add(x, 1.26, z, 0.36, 0.11, 0.36, "#df712b", disc);
  }
  // Stainless wash station and drying rack on the right.
  wall(edge - 0.78, 0.46, rear + 1.65, 0.95, 0.92, 2.65, steel);
  for (const v of [rear + 2.19, rear + 1.1]) {
    add(edge - 0.84, 0.93, v, 0.68, 0.04, 0.78, "#354d56");
    add(edge - 0.53, 1.13, v, 0.06, 0.46, 0.06, cream);
    add(edge - 0.68, 1.35, v, 0.36, 0.055, 0.06, cream);
  }
  wall(-edge + 0.88, 1.16, rear + 1.3, 1.18, 2.32, 1.62, steel);
  add(-edge + 1.5, 1.2, rear + 1.7, 0.06, 0.88, 0.05, teal);
  for (const x of [-5.3, 0, 5.3])
    add(x, 3, rear + 1.72, 2.14, 0.08, 0.53, "#fff6d9");
}

// Auxiliary spaces use the free strip next to the flights. A two-floor building
// has no shaft, so the extra width can hold a production room.
export function support(p: Venue) {
  const byKind: Record<string, string> = {
    Bakery: "Bake room",
    Cafe: "Drinks prep",
    Buka: "Cookhouse",
    Restaurant: "Kitchen",
    "Grill house": "Grill prep",
    Pharmacy: "Dispensary",
    Laboratory: "Specimens",
    "Dental practice": "Sterilisation",
    Cinema: "Projection",
    Gym: "Changing",
    Gallery: "Art store",
    "Event centre": "Backstage",
    Salon: "Wash room",
    Laundry: "Sorting",
    Tailor: "Cutting room",
    "Repair shop": "Workshop",
    "Travel agency": "Records",
    "Law office": "Archives",
    Studio: "Equipment",
    "Design office": "Materials",
    "Co-working hub": "Print room",
    Bookshop: "Book store",
    Boutique: "Fitting room",
    "Cloth shop": "Fitting room",
    fire: "Response gear",
    hospital: "Treatment",
    police: "Holding",
    Clubhouse: "Pantry",
  };
  return (
    byKind[p.kind] ??
    (
      {
        Housing: "Mail room",
        Hospitality: "Linen",
        Retail: "Stockroom",
        Care: "Treatment",
        Workplaces: "Records",
      } as Record<string, string>
    )[p.category] ??
    "Supplies"
  );
}

export function serviceRooms(p: Venue, b: Batch, build: Build) {
  const edge = p.w / 2,
    z = coreZ(p),
    rear = -p.l / 2,
    { wall, door } = build,
    { add, sign } = b;
  const lift = p.h > 6.61,
    multi = !!inset(p);
  const food = p.category === "Food";
  if (p.kind === "police") return; // The custody wing has its own doors and holding fixtures.
  if (!multi) {
    // Keep a central receiving passage from the rear entrance.
    for (const s of [-1, 1])
      wall(1.35 * s, 1.53, rear + 1.65, 0.14, 3.06, 3.3, p.paint);
  }
  const front = multi ? z : rear + 3.3;
  for (const side of [-1, 1]) {
    const inner = multi ? (side < 0 ? (lift ? 5.4 : 1.32) : 6.78) : 1.35;
    const span = edge - inner;
    if (span < 3.2) continue;
    const label =
      side < 0
        ? support(p)
        : ((
            {
              Housing: "Caretaker",
              Hospitality: "Luggage",
              Care: "Supplies",
              Workplaces: "Files",
              Retail: "Receiving",
              Food: "Wash-up",
              Services: "Supplies",
              Leisure: "Equipment",
              Emergency: "Stores",
            } as Record<string, string>
          )[p.category] ?? "Store");
    const x =
      side * (inner + Math.min(span / 2, food && side < 0 ? 2.92 : 2.05));
    const width = span / 2,
      mid = side * (inner + width);
    const pass = side < 0 && food && span >= 5.6;
    const a = side < 0 ? -edge : inner,
      c = side < 0 ? -inner : edge;
    if (pass) {
      const gap = x - 0.96 - a;
      wall(a + gap / 2, 0.53, front, gap, 1.06, 0.16, teal);
      wall(a + gap / 2, 2.65, front, gap, 0.84, 0.16, teal);
      wall(a + gap / 2, 1.08, front, gap, 0.08, 0.43, oak);
      for (const t of [-0.24, 0.24])
        add(a + gap * (0.5 + t), 1.16, front, 0.38, 0.06, 0.38, cream, disc);
    } else
      wall((a + x - 0.96) / 2, 1.53, front, x - 0.96 - a, 3.06, 0.16, p.paint);
    wall((c + x + 0.96) / 2, 1.53, front, c - x - 0.96, 3.06, 0.16, p.paint);
    wall(x, 2.73, front, 1.92, 0.68, 0.16, teal);
    door(x, 0, front, label, pass || edge - Math.abs(x) < 3 ? -side : side);
    sign(label, x, 2.72, front + 0.1, 1.84, 0.37, teal);
    add(mid, 3.01, rear + 1.82, 1.6, 0.065, 0.46, cream);
    const run = Math.min(span - 0.64, 4.6),
      v = rear + 0.68;
    if (food || label === "Wash room" || label === "Pantry") {
      wall(mid, 0.45, v, run, 0.9, 0.85, steel);
      add(mid, 0.94, v, run, 0.07, 0.88, cream);
      if (side < 0 && food) {
        if (p.kind === "Bakery") {
          for (const h of [1.26, 1.96]) {
            wall(mid, h, v, 1.86, 0.64, 0.81, steel);
            add(mid, h, v + 0.42, 1.56, 0.41, 0.04, teal);
          }
        } else if (p.kind === "Cafe") {
          add(mid, 1.33, v, 1.41, 0.69, 0.56, teal);
          for (const k of [-1, 1])
            add(mid + k * 0.35, 1.1, v + 0.34, 0.22, 0.2, 0.22, cream, disc);
        } else {
          for (const j of [-1, 0, 1]) {
            add(mid + j * 0.81, 1.15, v, 0.61, 0.37, 0.61, teal, disc);
            add(mid + j * 0.81, 1.36, v, 0.68, 0.05, 0.68, steel, disc);
          }
          wall(mid, 2.48, v, run, 0.43, 0.95, steel);
          if (p.kind === "Grill house")
            for (let j = -7; j <= 7; j++)
              add(mid + j * 0.14, 1.01, v, 0.05, 0.05, 0.84, oak);
        }
        // Shelves and utensils above the preparation counter.
        for (const t of [-1, 1]) {
          const shelf = mid + t * run * 0.35;
          add(shelf, 2.09, v - 0.24, 0.88, 0.075, 0.34, oak);
          for (const j of [-1, 0, 1])
            add(
              shelf + j * 0.25,
              2.26,
              v - 0.24,
              0.18,
              0.28,
              0.2,
              j ? cream : brass,
              disc,
            );
        }
        // Even narrow bakeries have a wash station rather than relying on a second room.
        add(mid + run * 0.4, 0.99, v, 0.59, 0.035, 0.58, teal);
        add(mid + run * 0.4, 1.2, v - 0.3, 0.05, 0.43, 0.05, brass);
      } else {
        add(mid, 1, v, 1.26, 0.04, 0.59, teal);
        add(mid, 1.18, v - 0.3, 0.06, 0.45, 0.06, steel);
        add(mid, 1.4, v - 0.17, 0.06, 0.06, 0.33, steel);
      }
    } else if (label === "Changing" || label === "Fitting room") {
      wall(mid, 0.24, v, run, 0.48, 0.64, oak);
      add(mid, 1.68, rear + 0.2, 1.43, 1.9, 0.05, "#a0c5cc");
      wall(x, 1.24, front - 1.36, 1.29, 2.48, 0.09, p.accent);
    } else if (label === "Treatment") {
      wall(mid, 0.37, rear + 1.05, 2.33, 0.74, 1.05, steel);
      add(mid, 0.8, rear + 1.05, 2.33, 0.14, 1.08, cream);
      add(mid + 0.72, 0.95, rear + 1.05, 0.65, 0.17, 0.93, cream);
    } else if (
      label === "Projection" ||
      label === "Workshop" ||
      label === "Cutting room" ||
      label === "Print room"
    ) {
      wall(mid, 0.47, v, run, 0.94, 0.85, oak);
      add(mid, 1.26, v, 1.33, 0.64, 0.63, steel);
      add(mid, 1.26, v + 0.33, 0.97, 0.38, 0.04, teal);
    } else if (label === "Luggage" || label === "Response gear") {
      wall(mid, 0.23, v, run, 0.46, 0.83, oak);
      for (const j of [-1, 0, 1]) {
        add(mid + j * 0.8, 0.91, v, 0.69, 0.9, 0.59, j === 0 ? teal : p.accent);
        add(mid + j * 0.8, 1.39, v, 0.29, 0.08, 0.07, brass);
        add(mid + j * 0.8, 0.94, v + 0.305, 0.66, 0.085, 0.025, cream);
      }
    } else {
      wall(mid, 1.11, v, run, 2.22, 0.53, oak);
      for (let j = 0; j < 4; j++) {
        add(mid, 0.33 + j * 0.49, v + 0.29, run, 0.05, 0.43, brass);
        for (let k = -1; k <= 1; k++)
          add(
            mid + k * run * 0.3,
            0.55 + j * 0.49,
            v + 0.32,
            run * 0.26,
            0.36,
            0.35,
            label === "Linen" ? cream : (j + k) % 2 ? p.accent : teal,
          );
      }
    }
  }
  if (
    (p.category === "Care" &&
      p.kind !== "Pharmacy" &&
      p.kind !== "Laboratory") ||
    p.kind === "hospital"
  ) {
    // Shield the treatment bays from reception and street glass.
    const u = seatX(p) - 1.92;
    wall(u, 1.38, 0.2, 0.13, 2.76, 3.35, teal);
    wall(u, 1.38, 3.39, 0.13, 2.76, 1.95, teal);
    wall((u + edge) / 2, 1.38, 4.36, edge - u, 2.76, 0.14, p.paint);
    sign("CARE", u + 0.92, 2.38, 4.45, 1.55, 0.42, teal);
  }
}
