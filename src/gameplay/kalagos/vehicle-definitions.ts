import type { Point } from "../../world/world-blueprint";
import type { ProtagonistId } from "../characters/protagonist-definitions";
import type { DriveProfile } from "../vehicles/vehicle-physics";

export const vehicleModels = {
  compact: {
    assetId: "VEH-KALAGOS-COMPACT-001", kind: "Car", name: "Market Compact", color: 0x628d9e,
    width: 1.68, platform:"hatchback", length: 3.76, mass: 1010, acceleration: 5.9, speed: 15, steering: 1.62, grip: 10,
  },
  van: {
    assetId: "VEH-KALAGOS-VAN-001", kind: "Van", name: "Delivery Van", color: 0xa27d4f,
    width: 1.86, platform:"van", length: 4.33, mass: 1620, acceleration: 3.9, speed: 11.7, steering: 1.25, grip: 7,
  },
  danfo: {
    assetId: "VEH-KALAGOS-DANFO-001", kind: "Bus", name: "Market Avenue Danfo", color: 0xe2ac38,
    width: 1.90, platform:"minibus", length: 4.30, mass: 1780, acceleration: 3.6, speed: 10, steering: 1.20, grip: 7,
  },
} as const satisfies Record<string, DriveProfile & { assetId: string; kind: "Car" | "Van" | "Bus"; name: string; color: number }>;

export const ownedVehicleIds = ["market-compact", "delivery-van"] as const;
export type OwnedVehicleId = typeof ownedVehicleIds[number];
export const parkedVehicles = {
  "market-compact": { model: "compact", at: [-27.5, 4.10], yaw: -Math.PI / 2, owner: "charles" },
  "delivery-van": { model: "van", at: [22, 4.02], yaw: -Math.PI / 2, owner: null },
} as const satisfies Record<OwnedVehicleId, { model: keyof typeof vehicleModels; at: Point; yaw: number; owner: ProtagonistId | null }>;

export const serviceBay = { at: [-35.7, 3.9] as Point, name: "Kala Works service bay", radius: 3.6 };
export const danfoStops = [
  { name: "Clockmaker Court", roadX: -32.1, curb: [-31, 5.45] as Point },
  { name: "Mama Bisi’s Buka", roadX: 26.5, curb: [27.6, 5.45] as Point },
] as const;
