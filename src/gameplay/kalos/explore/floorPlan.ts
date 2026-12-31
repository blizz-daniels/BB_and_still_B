import type { Venue } from "./places";
// The registry contains only West Island parcels. Keep all vertical circulation
// behind the exterior wall, including the narrow 14 x 11 infill blocks.
export const foodHall = (p: Venue) => p.category === "Food" && !inset(p);
export const inset = (p: Venue) => (p.h > 3.31 ? 3.85 : 0);
export const coreZ = (p: Venue) => inset(p) - p.l / 2;
export const hallDepth = (p: Venue) => (p.l < 14 ? 1.85 : 3);
export const hallZ = (p: Venue) => coreZ(p) + hallDepth(p) / 2;
export const unitDepth = (p: Venue) => p.l - inset(p) - hallDepth(p) - 0.3;
export const unitCentre = (p: Venue) => (inset(p) + hallDepth(p)) / 2;
export const deskZ = (p: Venue) =>
  inset(p)
    ? Math.max(-0.22 * p.l, coreZ(p) + 2.15)
    : foodHall(p)
      ? -0.22 * p.l
      : Math.max(-0.22 * p.l, coreZ(p) + 5.45);
export const wideLobby = (p: Venue) =>
  p.category === "Housing" && p.w >= 22 && p.l >= 19;
export const seatX = (p: Venue) =>
  p.category !== "Food" ? Math.max(4.7, p.w * 0.28) : p.w * 0.28;
export function lobbyPath<T>(p: Venue, at: (x: number, z: number) => T) {
  const hall = coreZ(p) + 0.81,
    lane = wideLobby(p) ? 4.95 : 2.02;
  return [
    at(0, hall),
    at(lane, hall),
    at(lane, deskZ(p) + 1.17),
    at(0, deskZ(p) + 1.17),
  ];
}

export function glazing(p: Venue) {
  switch (p.category) {
    case "Retail":
      return { color: "#b2d9dc", opacity: 0.1 };
    case "Food":
      return p.kind === "Cafe"
        ? { color: "#afe1d7", opacity: 0.13 }
        : { color: "#9e603b", opacity: 0.23 };
    case "Care":
    case "Emergency":
      return { color: "#5e8991", opacity: 0.34 };
    case "Housing":
      return { color: "#30606b", opacity: 0.32 };
    case "Hospitality":
      return { color: "#80604c", opacity: 0.26 };
    case "Workplaces":
      return { color: "#285477", opacity: 0.33 };
    case "Leisure":
      return { color: "#39435d", opacity: p.kind === "Cinema" ? 0.43 : 0.22 };
    default:
      return { color: "#6a968c", opacity: 0.17 };
  }
}
