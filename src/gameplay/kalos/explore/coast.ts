import { elevation, westShore } from "../roads";
import { places } from "./places";
import { grandX, grandZ, grandY } from "./grand";
import { fixture } from "./weekPlan";
import cast from "./west.json";
import type { Footprint } from "./bodySpace";

export const roster = cast.map(([id, name, role, look], i) => ({
  id: String(id),
  name: String(name),
  role: String(role),
  look: Number(look),
  seed: 701 + i,
}));
export const byId = new Map(roster.map((p) => [p.id, p]));
export const shores = [24, 64, 112, 160].map((i, j) => {
  const [x, z] = westShore[i]!,
    [u, v] = westShore[i + 1]!,
    r = Math.atan2(z - v, u - x);
  return {
    x: x + 12 * Math.sin(r),
    z: z + 12 * Math.cos(r),
    r,
    name: ["North", "East", "South", "West"][j]!,
  };
});
const office = places.find((p) => p.code === fixture.office)!,
  food = places.find((p) => p.code === "WI-854-4227")!;
type Action = "Formal" | "Talk" | "Sit" | "Stroll" | "Reach";
export type Spot = Footprint & {
  action: Action;
  task: string;
  speed: number;
  friday: boolean;
};
export function clusters(
  time: number,
  rain = false,
  call = false,
  pending = false,
) {
  const m = time % 1440,
    day = Math.floor(time / 1440),
    weekday = day % 7,
    weekend = weekday > 4;
  const people: Spot[] = [];
  function place(
    i: number,
    site: { x: number; z: number; r: number; floor?: number },
    x: number,
    z: number,
    turn: number,
    action: Action,
    task: string,
    speed = 0,
  ) {
    const a = Math.cos(site.r),
      b = Math.sin(site.r),
      px = site.x + a * x + b * z,
      pz = site.z - b * x + a * z;
    people.push({
      id: roster[23 + i]!.id,
      x: px,
      z: pz,
      y: site.floor ?? elevation(px, pz) + 0.045,
      yaw: site.r + turn,
      action,
      task,
      speed,
      friday: weekday === 4,
    });
  }
  shores.forEach((site, j) => {
    const at = place;
    const base = j * 8,
      phase = m + 13 * j + day * 7;
    if (m < 390 || m >= 1130) return;
    // Overlap the two watches. One guard always faces the water during handover.
    for (let k = 0; k < 2; k++) {
      if (k === 0 ? m >= 845 : m < 785) continue;
      const watch = (m < 815 ? 0 : 1) === k;
      const sweep = phase * 0.24;
      // Guards meet at opposite sides of the post instead of exchanging positions.
      const x = (k ? 1 : -1) * (2.7 + 2 * Math.sin(sweep));
      const velocity = (k ? 1 : -1) * 0.648 * Math.cos(sweep);
      at(
        base + k,
        site,
        x,
        -4.2,
        Math.abs(velocity) < 0.18 ? 0 : (-Math.sign(velocity) * Math.PI) / 2,
        "Stroll",
        watch ? "Patrolling the seawall" : "Shift handover",
        Math.abs(velocity),
      );
    }
    if (rain) return;
    const peak = weekend ? 60 : 0;
    if (m >= 560 + 17 * j - peak && m < 1065 - j * 11 + peak) {
      const talking = phase % 91 < 21;
      for (let k = 0; k < 2; k++)
        at(
          base + 2 + k,
          site,
          -4.5 + k * 1.6,
          0,
          k ? 0.22 : -0.22,
          "Sit",
          talking ? "Catching up" : "Lounging",
        );
    }
    if (m >= 505 && m < 1090) {
      const sale = phase % 74 < (weekend ? 46 : 27);
      at(
        base + 4,
        site,
        4,
        1,
        Math.PI,
        sale ? "Talk" : "Reach",
        sale ? "Serving a customer" : "Preparing the stall",
      );
      if (sale) at(base + 5, site, 4, 2.9, 0, "Talk", "Ordering refreshments");
    }
    if (m < 600 || m > 935 || weekend) {
      const pause = phase % 65 < 10;
      for (let k = 0; k < 2; k++) {
        const t = (((phase % 65) - 10) * Math.PI * 2) / 55;
        at(
          base + 6 + k,
          site,
          5.9 * Math.sin(Math.max(t, 0)),
          4.7 + 1.45 * k,
          pause ? (k ? 0 : Math.PI) : (Math.sign(Math.cos(t)) * -Math.PI) / 2,
          pause ? "Talk" : "Stroll",
          pause ? "Water break" : "Shore walk",
          pause ? 0 : Math.abs(0.91 * Math.cos(t)),
        );
      }
    }
  });
  if (!weekend) {
    const away = weekday === 2 && m >= 720 && m < 915,
      client = m >= 600 + (day % 3) * 15 && m < 685,
      review = pending && m >= 805 && m < 835;
    const chat = (m >= 705 && m < 721) || (m >= 938 && m < 952);
    const work = m >= 515 && m < 1030;
    if (m >= 565 && m < 1040 && !away)
      place(
        32,
        office,
        6,
        -1,
        Math.PI,
        review ? "Reach" : call || (m >= 843 && m < 880) ? "Talk" : "Formal",
        review
          ? "Reviewing applications"
          : call
            ? "Interview call"
            : m >= 843 && m < 880
              ? "Handing over an order"
              : "Managing orders",
      );
    if (work) {
      place(
        33,
        office,
        -6,
        0,
        chat ? -Math.PI / 2 : Math.PI,
        client || chat ? "Talk" : "Reach",
        client
          ? "Client briefing"
          : chat
            ? "Talking with a colleague"
            : "Preparing quotes",
      );
      place(
        35,
        office,
        -4.5,
        1,
        chat ? Math.PI / 2 : Math.PI,
        chat ? "Talk" : "Reach",
        chat ? "Talking with a colleague" : "Updating drawings",
      );
      place(37, office, 4, 1, Math.PI, "Reach", "Checking invoices");
    }
    const arrival = 600 + (day % 3) * 15;
    if (client) place(34, office, -6, 1.65, 0, "Talk", "Discussing a quote");
    else if ((m >= arrival - 6 && m < arrival) || (m >= 685 && m < 691)) {
      const leaving = m >= 685;
      const f = leaving ? (m - 685) / 6 : (arrival - m) / 6;
      place(
        34,
        office,
        -6 + f * 5.5,
        1.65 + f * 4.8,
        Math.atan2(-5.5, -4.8) + (leaving ? 0 : Math.PI),
        "Stroll",
        leaving ? "Leaving the appointment" : "Arriving for a quote",
        1.62,
      );
    }
    if (!away && m >= 843 && m < 880)
      place(36, office, 6, 0.8, 0, "Talk", "Collecting an order");
  }
  // The employer has an independent lunch trip and a family visit on Sunday.
  if (
    (weekday === 2 && m >= 760 && m < 863) ||
    (weekday === 6 && m >= 715 && m < 855)
  )
    place(
      32,
      food,
      5.5,
      4,
      0,
      "Talk",
      weekday === 2 ? "Lunch away from work" : "Family visit",
    );
  if (m >= 635 && m < 955) {
    place(38, food, -5.5, 2, Math.PI, "Reach", "Packing lunch");
    if (m >= 710 && m < 825)
      place(39, food, -5.5, 3.6, 0, "Talk", "Collecting lunch");
    if (m >= 700 && m < 887)
      for (let k = 0; k < 2; k++)
        place(
          40 + k,
          food,
          4 + k * 1.5,
          2,
          k ? Math.PI / 2 : -Math.PI / 2,
          "Talk",
          "Study break",
        );
  }
  const lobby = { x: grandX, z: grandZ, r: 0, floor: grandY };
  if (m >= 420 && m < 1180)
    place(
      44,
      lobby,
      -6,
      5,
      Math.PI,
      m >= 540 && m < 1130 && m % 120 < 46 ? "Talk" : "Formal",
      "Concierge desk",
    );
  // Give the hotel pair an outing. Travel time is outside the visible scenes.
  if (!rain && m >= 795 && m < 955) {
    for (let k = 0; k < 2; k++)
      place(
        42 + k,
        shores[day % 4]!,
        6.2 + k * 1.55,
        -1.2,
        k ? Math.PI / 2 : -Math.PI / 2,
        "Talk",
        "Afternoon by the water",
      );
  }
  if (m >= 540 && m < 1130) {
    if (rain || m < 730 || m >= 1025)
      for (let k = 0; k < 2; k++)
        place(
          42 + k,
          lobby,
          5 + k * 1.6,
          7,
          k ? Math.PI / 2 : -Math.PI / 2,
          "Talk",
          "Planning a beach trip",
        );
    if (m % 120 < 46)
      place(45, lobby, -6, 6.6, 0, "Talk", "Asking for directions");
  }
  return people;
}
