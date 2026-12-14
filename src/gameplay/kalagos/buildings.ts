import type { CompiledWorld } from "../../world/compile-world";
import type { Point } from "../../world/world-blueprint";

export type LocalPosition = readonly [x: number, y: number, z: number];
export type PropertyId = "clockmaker-flat" | "ade-provisions";

export interface BuildingPlan {
  id: PropertyId;
  placement: string;
  name: string;
  use: "Residence" | "Shop";
  width: number;
  depth: number;
  height: number;
  doorX: number;
  wallColor: number;
  doorColor: number;
  replacedParts: readonly string[];
  utilities: { electricity: "market-feeder"; water: "market-main" };
}

const utilityConnections = { electricity: "market-feeder", water: "market-main" } as const;

export const buildingPlans: readonly BuildingPlan[] = [
  { id: "clockmaker-flat", placement: "court-central", name: "Clockmaker Flat", use: "Residence",
    width: 8, depth: 5.65, height: 4.09, doorX: -0.44, wallColor: 0xcf9257, doorColor: 0x34594b,
    replacedParts: ["footing", "masonry", "entrance", "step"], utilities: utilityConnections },
  { id: "ade-provisions", placement: "ade-provisions", name: "Ade Provisions", use: "Shop",
    width: 7, depth: 5, height: 4.08, doorX: 0, wallColor: 0xcc8059, doorColor: 0x416858,
    replacedParts: ["shop-plinth", "shop-walls", "shop-entry"], utilities: utilityConnections },
];

export const wallThickness = 0.18;
export const floorTop = 0.15;
export const roomCeiling = 2.70;
export const doorWidth = 1.35;
export const doorHeight = 2.15;

export interface BuildingSite {
  plan: BuildingPlan;
  at: Point;
  elevation: number;
  yaw: number;
  scale: number;
}

export function buildingSites(world: CompiledWorld): BuildingSite[] {
  return buildingPlans.flatMap((plan) => {
    const placement = world.placements.find(({ id, hidden }) => id === plan.placement && !hidden);
    return placement ? [{
      plan, at: placement.at, elevation: placement.elevation, yaw: placement.yaw * Math.PI / 180, scale: placement.scale,
    }] : [];
  });
}

export function fromBuilding(site: BuildingSite, [x, y, z]: LocalPosition): LocalPosition {
  const cos = Math.cos(site.yaw);
  const sin = Math.sin(site.yaw);
  return [
    site.at[0] + (cos * x + sin * z) * site.scale,
    site.elevation + y * site.scale,
    site.at[1] + (-sin * x + cos * z) * site.scale,
  ];
}

export function inBuildingSpace(site: BuildingSite, { x, y, z }: { x: number; y: number; z: number }): LocalPosition {
  const cos = Math.cos(site.yaw);
  const sin = Math.sin(site.yaw);
  const dx = (x - site.at[0]) / site.scale;
  const dz = (z - site.at[1]) / site.scale;
  return [cos * dx - sin * dz, (y - site.elevation) / site.scale, sin * dx + cos * dz];
}

export function isInside(plan: BuildingPlan, [x, y, z]: LocalPosition) {
  return Math.abs(x) < plan.width / 2 && Math.abs(z) < plan.depth / 2 - 0.04 && y > 0 && y < roomCeiling;
}

export function interiorCameraLimit(site: BuildingSite, origin: { x: number; y: number; z: number },
  direction: { x: number; y: number; z: number }, distance: number): number | undefined {
  const [x, y, z] = inBuildingSpace(site, origin);
  const [endX, endY, endZ] = inBuildingSpace(site, {
    x: origin.x + direction.x, y: origin.y + direction.y, z: origin.z + direction.z,
  });
  const exitAt = (position: number, velocity: number, min: number, max: number) => {
    if (Math.abs(velocity) < 0.0001) return Infinity;
    return Math.max(0, ((velocity > 0 ? max : min) - position) / velocity);
  };
  const halfWidth = site.plan.width / 2 - wallThickness;
  const halfDepth = site.plan.depth / 2 - 0.085;
  const exit = Math.min(
    exitAt(x, endX - x, -halfWidth, halfWidth),
    exitAt(z, endZ - z, -halfDepth, halfDepth),
    exitAt(y, endY - y, floorTop, roomCeiling),
  );
  return exit < distance ? exit : undefined;
}

export interface BuildingBox {
  position: LocalPosition;
  size: LocalPosition;
  color: number;
}

/** The same structural modules cut the façade opening and define its physics. */
export function buildingShell({ width, depth, height, doorX, wallColor }: BuildingPlan): BuildingBox[] {
  const half = width / 2;
  const front = depth / 2;
  const left = doorX - doorWidth / 2;
  const right = doorX + doorWidth / 2;
  const above = height - doorHeight - floorTop;
  return [
    { position: [0, floorTop - 0.2, 0], size: [width + 0.18, 0.4, depth + 0.20], color: 0xc7ae8f },
    { position: [-half + wallThickness / 2, height / 2, 0], size: [wallThickness, height, depth], color: wallColor },
    { position: [half - wallThickness / 2, height / 2, 0], size: [wallThickness, height, depth], color: wallColor },
    { position: [0, height / 2, -front + wallThickness / 2], size: [width, height, wallThickness], color: wallColor },
    { position: [(left - half) / 2, height / 2, front - wallThickness / 2],
      size: [left + half, height, wallThickness], color: wallColor },
    { position: [(right + half) / 2, height / 2, front - wallThickness / 2],
      size: [half - right, height, wallThickness], color: wallColor },
    { position: [doorX, height - above / 2, front - wallThickness / 2],
      size: [doorWidth, above, wallThickness], color: wallColor },
    { position: [0, roomCeiling + 0.055, 0], size: [width - wallThickness, 0.11, depth - wallThickness], color: 0xe4cfad },
  ];
}
