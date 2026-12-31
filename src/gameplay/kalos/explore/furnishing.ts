import { foodHall, inset, wideLobby, seatX } from "./floorPlan";

import * as T from "three";
import { batch, cube, disc, stone } from "../street";
import { counterZ, type Venue } from "./places";

type Solid = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
) => void;
const ebony = "#213341",
  walnut = "#683e2c",
  wood = "#bf7c49",
  chalk = "#fff5dd",
  brass = "#e8ad4d",
  leaf = "#296b55",
  linen = "#e6d6ba",
  steel = "#87999f";
const swatches = [
  "#147979",
  "#ba5638",
  "#dfa33d",
  "#325876",
  "#82394c",
  "#578a69",
];
export function furnish(room: T.Group, p: Venue, solid: Solid) {
  const b = batch(room),
    { add, sign } = b;
  b.set(0, 0, 0, false, 0);
  const { kind: k, category: g, accent, seed } = p,
    side = p.w / 2,
    f = p.l / 2,
    z0 = counterZ(p);
  const compact = !foodHall(p) && !wideLobby(p);
  const cool = g === "Care" || g === "Emergency",
    dine = g === "Food",
    gallery = k === "Gallery";
  const colour = (i: number) => swatches[(i + seed) % swatches.length]!;
  const tile = cool
    ? "#baccce"
    : gallery
      ? "#ddbfa5"
      : seed % 2
        ? "#dbc6ad"
        : "#d6b89b";
  const bar = cool ? accent : walnut;
  const block = (
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
  ) => {
    add(x, h / 2, z, w, h, d, c);
    solid(x, h / 2, z, w, h, d);
  };
  // Inlaid terrazzo, a brass border and a continuous clear path from door to desk.
  add(0, 0.008, 0, p.w - 0.28, 0.014, p.l - 0.24, tile);
  for (let i = -Math.floor(side); i <= side; i++)
    add(i, 0.017, 0, 0.016, 0.003, p.l - 0.28, "#a7907e");
  for (let i = -Math.floor(f); i <= f; i++)
    add(0, 0.017, i, p.w - 0.28, 0.003, 0.016, "#a7907e");
  for (const s of [-1, 1]) {
    add(s * 1.48, 0.021, (f + z0) / 2, 0.092, 0.005, f - z0, bar);
    add(s * 1.6, 0.021, (f + z0) / 2, 0.036, 0.005, f - z0, brass);
    add(s * (side - 0.17), 0.14, 0, 0.078, 0.28, p.l, bar);
    add(s * (side - 0.19), 2.96, 0, 0.14, 0.13, p.l, bar);
    for (let j = -1; j <= 1; j++) {
      const x = s * side * 0.56,
        z = f * j * 0.55;
      add(x, 3.01, z, 2.2, 0.075, 1.15, wood);
      add(x, 2.965, z, 2.09, 0.04, 1.05, chalk);
    }
  }
  // Service island, grooved apron, POS, receipt roll and a framed rear wall.
  block(0, z0, compact?2.85:5.7, 1.02, 1, bar);
  for (let n = -17; n <= 17; n++)
    add(
      (compact?.077:.155) * n,
      0.51,
      z0 + 0.51,
      0.055,
      0.89,
      0.035,
      cool ? "#499597" : wood,
    );
  add(0, 1.055, z0, compact?3:5.95, 0.09, 1.16, chalk);
  add(0, 0.135, z0 + 0.55, compact?2.88:5.74, 0.05, 0.06, brass);
  const screen = (x: number, y: number, z: number) => {
    add(x, y + 0.13, z, 0.07, 0.26, 0.08, steel);
    add(x, y + 0.34, z, 0.62, 0.38, 0.08, ebony);
    add(x, y + 0.34, z + 0.043, 0.56, 0.32, 0.015, "#49848c");
    for (let i = 0; i < 3; i++)
      add(
        x - 0.07,
        y + 0.42 - 0.065 * i,
        z + 0.055,
        0.35 - 0.04 * i,
        0.02,
        0.01,
        chalk,
      );
  };
  screen(compact?.9:1.82, 1.1, z0);
  add(1.35, 1.17, z0 + 0.2, 0.22, 0.15, 0.26, ebony);
  add(1.35, 1.26, z0 + 0.2, 0.12, 0.04, 0.06, chalk);
  const title =
    k === "hospital"
      ? "TRIAGE   /   01"
      : k === "police"
        ? "BOOKING   /   PUBLIC DESK"
        : k === "fire"
          ? "WATCH ROOM"
          : p.sale
            ? p.sale[0] + "   /   ₦" + p.sale[1]
            : k === "Pharmacy"
              ? "DISPENSARY"
              : g === "Housing"
                ? "CONCIERGE"
                : g === "Hospitality"
                  ? "CHECK IN"
                  : k === "Cinema"
                    ? "BOX OFFICE"
                    : g === "Food" ? "ORDER HERE"
                    : g === "Care" ? "RECEPTION"
                    : g === "Retail" ? "CHECKOUT"
                    : g === "Workplaces" ? "VISITORS"
                    : g === "Services" ? "SERVICE DESK"
                    : k === "Gym" ? "MEMBERS"
                    : k === "Gallery" ? "EXHIBITIONS"
                    : "INFORMATION";
  sign(title, 0, 0.64, z0 + 0.56, compact?2.7:3.49, 0.51, accent);
  function plant(x: number, z: number) {
    add(x, 0.32, z, 0.63, 0.64, 0.63, bar, disc);
    add(x, 0.59, z, 0.65, 0.075, 0.65, brass, disc);
    for (let i = -2; i <= 2; i++)
      add(
        x + i * 0.12,
        1.05 - 0.05 * Math.abs(i),
        z + (i % 2) * 0.16,
        0.26,
        1.04,
        0.26,
        i % 2 ? leaf : "#6e9445",
        stone,
        0,
        -i * 0.26,
      );
    solid(x, 0.48, z, 0.62, 0.96, 0.62);
  }
  function chair(x: number, z: number, s: number, c: string, put=add) {
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        put(x + i * 0.225, 0.21, z + j * 0.21, 0.054, 0.43, 0.054, bar);
    put(x, 0.46, z, 0.58, 0.12, 0.57, c);
    put(x, 0.7, z + s * 0.26, 0.57, 0.5, 0.08, c);
    solid(x, 0.43, z, 0.54, 0.86, 0.56);
  }
  function lounge(x: number, z: number) {
    block(x, z, 3, 0.4, 0.94, bar);
    add(x, 0.73, z - 0.41, 3, 0.74, 0.17, accent);
    for (const s of [-1, 1])
      add(x + s * 1.44, 0.59, z, 0.16, 0.37, 0.94, accent);
    for (let j = -1; j <= 1; j++) {
      add(x + j * 0.88, 0.49, z, 0.84, 0.19, 0.74, linen);
      add(x + j * 0.88, 0.82, z - 0.25, 0.82, 0.5, 0.2, colour(j + 2));
    }
    block(x, z + 1.34, 1.72, 0.42, 0.64, wood);
    add(x, 0.45, z + 1.34, 0.59, 0.05, 0.41, accent);
    add(x, 0.026, z + 0.75, 3.8, 0.01, 2.67, colour(3));
  }
  function rack(x: number, z: number, goods: string) {
    block(x, z, 3.16, 2.13, 0.41, bar);
    for (let row = 0; row < 4; row++) {
      const y = 0.23 + 0.49 * row;
      add(x, y, z + 0.31, 3.25, 0.06, 0.45, wood);
      for (let j = 0; j < 12; j++) {
        const h = 0.23 + 0.05 * ((row * 7 + j * 5 + seed) % 4),
          u = x - 1.38 + j * 0.25,
          c = colour(j + row * 5);
        add(
          u,
          y + h * 0.5 + 0.03,
          z + 0.32,
          0.21,
          h,
          0.24,
          goods === "medical" ? chalk : c,
          goods === "bottle" ? disc : cube,
        );
        add(
          u,
          y + 0.14,
          z + 0.45,
          0.19,
          0.052,
          0.015,
          goods === "medical" ? c : linen,
        );
      }
    }
  }
  function art(x: number, z: number, i: number) {
    add(x, 1.72, z, 2.93, 1.95, 0.085, bar);
    add(x, 1.72, z + 0.05, 2.77, 1.79, 0.045, colour(i));
    add(x + 0.52, 2.02, z + 0.09, 0.86, 0.86, 0.053, brass, stone);
    for (let j = 0; j < 12; j++) {
      const h = 0.35 + 0.51 * (1 + Math.sin(j * 0.72 + i));
      add(
        x - 1.23 + j * 0.224,
        0.84 + h / 2,
        z + 0.122,
        0.223,
        h,
        0.045,
        j % 2 ? ebony : leaf,
      );
    }
  }
  function pendant(x: number, z: number) {
    add(x, 2.81, z, 0.025, 0.61, 0.025, ebony);
    for (let i = 0; i < 4; i++)
      add(
        x,
        2.58 - i * 0.074,
        z,
        0.32 + i * 0.14,
        0.082,
        0.32 + i * 0.14,
        i % 2 ? brass : wood,
        disc,
      );
    add(x, 2.28, z, 0.64, 0.05, 0.64, chalk, disc);
  }
  for (const s of [-1, 1]) {
    const x = s * seatX(p);
    plant(s * (side - 1.06), f - 1.12);
    if(wideLobby(p)) plant(s * 3.6, z0);
    if (dine || g === "Hospitality" || g === "Housing" || gallery) {
      // Framed, repeating woven wall panels in the proprietor's colours.
      for (let panel = 0; panel <= 1; panel++) {
        const u = s * (side - 0.21),
          v = panel * f * 0.56;
        add(u, 1.74, v, 0.085, 1.94, 2.94, walnut);
        add(u - s * 0.051, 1.74, v, 0.045, 1.81, 2.8, colour(panel + 2));
        for (let i = -2; i <= 2; i++)
          for (const sign of [-1, 1]) {
            add(
              u - s * 0.093,
              1.74,
              v + i * 0.49 + sign * 0.104,
              0.084,
              1.43,
              0.066,
              sign > 0 ? brass : linen,
              cube,
              Math.PI / 2,
              sign * 0.39,
            );
          }
      }
    }
    if (dine) {
      const cols = side >= 10 ? 2 : 1;
      for (let col = 0; col < cols; col++)
        for (let row = 0; row < 2; row++) {
          const a = cols === 1 ? x : s * (3.53 + col * (side - 5.6)),
            z = -0.43 + row * f * 0.53;
          add(a, 0.38, z, 0.16, 0.76, 0.16, bar, disc);
          add(a, 0.05, z, 0.74, 0.07, 0.74, bar, disc);
          add(a, 0.78, z, 1.63, 0.12, 1.11, wood, k === "Cafe" ? disc : cube);
          solid(a, 0.42, z, 1.55, 0.84, 1.07);
          for (const j of [-1, 1]) {
            // Reserve the open aisle chair at Table 1 for the player's order.
            if(s<0 && col===0 && row===1 && j===1){
              const sliding=new T.Group();
              sliding.name="Dining chair";
              room.add(sliding);
              const batchSeat=batch(sliding);
              batchSeat.set(0,0,0,false,0);
              chair(a,z+j*.92,j,colour(row),batchSeat.add);
              batchSeat.finish();
              add(a-.52,.942,z+.31,.436,.20,.046,ebony);
              sign("TABLE 1",a-.52,.945,z+.337,.416,.113,ebony);
              continue;
            }
            chair(a,z+j*.92,j,colour(row));
            add(a, 0.86, z + j * 0.31, 0.38, 0.038, 0.38, chalk, disc);
            add(
              a,
              0.91,
              z + j * 0.31,
              0.235,
              0.075,
              0.225,
              k === "Bakery" ? "#cd9146" : "#cc6330",
              stone,
            );
            add(
              a + 0.1,
              0.905,
              z + j * 0.36,
              0.081,
              0.055,
              0.085,
              "#658237",
              stone,
            );
            add(
              a + 0.38,
              0.94,
              z + j * 0.22,
              0.12,
              0.21,
              0.12,
              "#9dc1bd",
              disc,
            );
          }
          add(a - 0.45, 0.98, z, 0.16, 0.32, 0.16, accent, disc);
          pendant(a, z);
        }
      if(inset(p)) continue;
      if (s < 0 && k !== "Cafe") {
        block(x, -f + 1.01, 3.7, 0.91, 1.12, steel);
        add(x, 2.39, -f + 0.93, 3.87, 0.45, 1.35, ebony);
        add(x, 2.14, -f + 1.06, 3.41, 0.05, 1.08, brass);
        if (k === "Bakery") {
          for (const i of [-1, 0, 1]) {
            add(x + i, 1.46, -f + 1.13, 0.92, 1.16, 0.74, steel);
            add(x + i, 1.46, -f + 1.52, 0.79, 0.84, 0.05, ebony);
            for (let j = 0; j < 3; j++)
              add(
                x + i,
                1.16 + j * 0.27,
                -f + 1.57,
                0.69,
                0.19,
                0.1,
                wood,
                stone,
              );
          }
        } else if (k === "Grill house") {
          for (let i = -7; i <= 7; i++) {
            add(x + i * 0.212, 0.952, -f + 1.06, 0.045, 0.056, 0.98, ebony);
            add(x + i * 0.212, 1.05, -f + 1.1, 0.036, 0.044, 1.35, wood);
            for (let j = 0; j < 3; j++)
              add(
                x + i * 0.212,
                1.08,
                -f + 0.84 + j * 0.22,
                0.208,
                0.18,
                0.2,
                (i + j) % 2 ? "#9b4026" : brass,
                stone,
              );
          }
        } else
          for (const i of [-1, 0, 1]) {
            add(x + i, 1.15, -f + 1.08, 0.68, 0.44, 0.68, ebony, disc);
            add(x + i, 1.39, -f + 1.08, 0.76, 0.06, 0.76, steel, disc);
            add(x + i, 1.47, -f + 1.08, 0.16, 0.1, 0.16, bar, disc);
          }
      } else rack(x, -f + 0.6, "bottle");
    } else if (k === "fire") {
      // Turnout lockers with helmets, reflective bands, boots and hose reels.
      for (let j = 0; j < 4; j++) {
        const a = x + (j - 1.5) * 1.07;
        block(a, z0, 0.99, 2.34, 0.68, ebony);
        add(a, 1.95, z0 + 0.35, 0.57, 0.41, 0.56, brass, stone);
        add(a, 1.8, z0 + 0.44, 0.64, 0.055, 0.53, brass);
        add(a, 1.16, z0 + 0.41, 0.65, 0.96, 0.19, "#b43e22");
        for (const y of [0.8, 1.35])
          add(a, y, z0 + 0.52, 0.65, 0.083, 0.037, "#f7ce53");
        for (const d of [-1, 1])
          add(a + d * 0.16, 0.24, z0 + 0.41, 0.21, 0.46, 0.43, "#222939");
      }
      block(x, 2.1, 2.8, 0.7, 1.3, "#a23429");
      for (const d of [-1, 1])
        for (let i = 0; i < 6; i++)
          add(
            x + d * 0.66,
            0.76 + i * 0.081,
            2.1,
            1.09,
            0.079,
            1.09,
            i % 2 ? linen : wood,
            disc,
          );
      sign(
        s === 1 ? "BAY 02  /  RESCUE" : "BAY 01  /  FIRE",
        x,
        2.69,
        z0 + 0.44,
        3.74,
        0.5,
        accent,
      );
    } else if ((k === "hospital" || g === "Care") && s === 1) {
      if (k === "Pharmacy" || k === "Laboratory") {
        rack(x, z0, "medical");
        rack(x, 1, "medical");
      } else {
        for (const z of [-1, 2.6]) {
          block(x, z, 2.29, 0.61, 1.03, steel);
          add(x, 0.72, z, 2.29, 0.23, 1.03, chalk);
          add(x + 0.72, 0.91, z, 0.65, 0.18, 0.93, linen);
          add(x - 0.45, 0.87, z, 1.31, 0.09, 1.06, "#4a9692");
          add(x + 1.36, 1.14, z, 0.055, 2.28, 0.055, steel, disc);
          add(x + 1.21, 1.98, z, 0.21, 0.39, 0.12, "#c0e6eb");
          screen(x + 1.42, 1.04, z);
          block(x, z - 1.12, 3.49, 2.4, 0.09, "#9cc9c9");
          for (let j = -8; j <= 8; j++)
            add(x + j * 0.2, 1.24, z - 1.06, 0.055, 2.31, 0.054, "#75afae");
        }
      }
      sign("CARE  /  02", x, 2.73, -f + 0.23, 3.3, 0.51, accent);
    } else if (cool) {
      for (let j = -1; j <= 1; j++)
        for (let r = 0; r < 2; r++)
          chair(x + j * 0.82, r * 1.78 + 0.2, 1, accent);
      if (k === "police") {
        block(x, z0, 3.64, 0.85, 0.91, walnut);
        screen(x, 0.87, z0);
        chair(x + 1, z0 + 1.14, 1, steel);
        sign(
          s === 1 ? "INTERVIEWS" : "PATROL  /  24H",
          x,
          2.49,
          -f + 0.21,
          4,
          0.64,
          accent,
        );
        if (s === 1) block(x - 2, -1, 0.1, 2.45, 4, accent);
      } else {
        rack(x, z0, "medical");
        add(x, 2.39, z0 + 0.46, 1.1, 0.24, 0.07, accent);
        add(x, 2.39, z0 + 0.46, 0.24, 1.1, 0.07, accent);
      }
    } else if (g === "Retail" || k === "Tailor" || k === "Repair shop") {
      const clothes = ["Tailor", "Cloth shop", "Boutique"].includes(k);
      for (const z of [z0, 1.6]) {
        if (clothes) {
          block(x, z, 3.37, 0.18, 0.65, bar);
          for (const j of [-1, 1])
            add(x + j * 1.57, 0.98, z, 0.07, 1.91, 0.07, brass);
          add(x, 1.87, z, 3.24, 0.05, 0.05, brass);
          for (let i = -4; i <= 4; i++) {
            add(x + i * 0.32, 1.12, z, 0.27, 1.31, 0.61, colour(i + 5));
            add(x + i * 0.32, 1.78, z, 0.047, 0.18, 0.043, brass);
          }
          solid(x, 0.85, z, 3.26, 1.7, 0.57);
        } else if (k === "Electronics shop" || k === "Repair shop") {
          block(x, z, 3.76, 0.87, 0.95, walnut);
          for (const j of [-1, 0, 1]) screen(x + j, 0.88, z);
        } else rack(x, z, k === "Provisions" ? "bottle" : "books");
      }
    } else if (k === "Cinema" || k === "Event centre") {
      for (let j = -1; j <= 1; j++)
        for (let r = 0; r < 3; r++)
          chair(x + j * 0.84, r * 1.54 - 0.65, 1, "#923746");
      block(x, z0, 4.32, 2.73, 0.13, ebony);
      art(x, z0 + 0.13, 2);
      sign(k==="Cinema"?"THE LAST FERRY":"EVENTS", x, 1.22, z0 + 0.31, 2.88, 0.45, ebony);
    } else if (k === "Gym") {
      for (let j = 0; j < 3; j++) {
        const a = x + (j - 1) * 1.47;
        block(a, 1, 1.09, 0.25, 2.2, ebony);
        add(a, 0.92, 0.02, 0.1, 1.6, 0.11, steel);
        screen(a, 1.15, 0.02);
      }
      rack(x, z0, "bottle");
    } else if (gallery) {
      for (const z of [z0, 1.5]) {
        block(x, z, 3.65, 2.79, 0.18, chalk);
        art(x, z + 0.16, s > 0 ? 2 : 4);
        add(x, 0.49, z + 0.97, 0.65, 0.97, 0.65, ebony);
        add(x, 1.44, z + 0.97, 0.82, 1.12, 0.77, wood, stone, 0.47, 0.3);
      }
    } else if (k === "Laundry") {
      for (let i = -1; i <= 1; i++) {
        block(x + i * 1.21, z0, 1.19, 1.23, 1.11, chalk);
        add(x + i * 1.21, 0.61, z0 + 0.54, 0.89, 0.89, 0.27, ebony, stone);
      }
      block(x, 1.67, 3.41, 0.92, 1, wood);
    } else if (k === "Salon") {
      for (const j of [-1, 1]) {
        block(x + j, z0, 1.77, 0.86, 0.66, wood);
        add(x + j, 1.76, z0, 1.52, 1.74, 0.08, "#9ab9b8");
        chair(x + j, z0 + 1.22, 1, ebony);
      }
      lounge(x, 2);
    } else if (g === "Housing" || p.code.startsWith("WI-H-")) {
      // Leave the path behind the concierge open to the shared stair.
      lounge(x, .35);
      pendant(x, 1.38);
      const u = s * (side - .43);
      block(u, z0, .48, 2.15, 2.32, walnut);
      for (let j = 0; j < 4; j++) {
        for (let col = -1; col <= 1; col++) {
          const v = z0 + col * .73;
          add(u - s * .26, .56 + j * .43, v, .06, .39, .69, j % 2 ? accent : wood);
          add(u - s * .3, .59 + j * .43, v, .04, .07, .47, ebony);
          add(u - s * .32, .48 + j * .43, v + .15, .04, .05, .09, brass);
        }
      }
      const px = s * Math.max(4.85, side * .67);
      art(px, -f + .21, s < 0 ? 2 : 4);
      sign(s < 0 ? "RESIDENTS" : "MAIL", px, 2.66, -f + .31, 2.27, .42, accent);
    } else if (g === "Workplaces" || k === "Travel agency") {
      for (const z of [z0, 1.1]) {
        block(x, z, 3.03, 0.81, 0.89, wood);
        for (const s of [-1, 1]) {
          chair(x + s * 0.83, z + 0.93, 1, ebony);
          screen(x + s * 0.83, 0.81, z);
        }
      }
      art(x, -f + 0.22, 1);
    } else {
      lounge(x, -0.5);
      pendant(x, 0.81);
      art(x, -f + 0.22, 1);
      if (k === "Clubhouse" && z0 < -2) rack(x, z0, "bottle");
    }
  }
  if (k === "police") {
    // Custody wing behind the waiting chairs. Keep the accessible central aisle clear.
    const x = side - 2.2;
    sign("HOLDING  /  STAFF", x, 2.54, -f + 0.22, 3.49, 0.56, accent);
    block(x, -f + 1.06, 2.68, 0.42, 0.71, steel);
    add(x, 0.49, -f + 1.06, 2.61, 0.09, 0.65, linen);
    block(x - 1.82, -f + 2.05, 0.14, 3, 3.94, steel);
    for (let j = -8; j <= 8; j++)
      add(x + j * 0.216, 1.43, -f + 4, 0.045, 2.84, 0.048, ebony);
    for (const y of [0.12, 1.08, 2.76])
      add(x, y, -f + 4, 3.64, 0.089, 0.088, steel);
    solid(x, 1.42, -f + 4, 3.64, 2.84, 0.09);
    add(x - 0.42, 1.12, -f + 4.07, 0.18, 0.24, 0.06, brass);
    sign(
      "RELEASE  /  BONDS",
      -side + 2.18,
      2.22,
      -f + 0.26,
      3.62,
      0.61,
      accent,
    );
    block(-side + 2.18, -f + 1.2, 3.23, 1.14, 0.87, accent);
    screen(-side + 2, 1.15, -f + 1.2);
  }
  for (const x of (compact?[-.97,.97]:[-1.7, 0, 1.7])) pendant(x, z0);
  b.finish();
}
