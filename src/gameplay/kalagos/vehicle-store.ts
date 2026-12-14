import { record } from "../../engine/assets/asset-definition";
import type { IndexedDbDocumentStore } from "../../engine/persistence/indexed-db-document-store";
import type { Point } from "../../world/world-blueprint";
import type { ProtagonistId } from "../characters/protagonist-definitions";
import { applyImpact, freshCondition, impactZones, vehicleComponents } from "../vehicles/vehicle-condition";
import type { Condition, Impact } from "../vehicles/vehicle-condition";
import { ownedVehicleIds, parkedVehicles } from "./vehicle-definitions";
import type { OwnedVehicleId } from "./vehicle-definitions";

export const vehicleDocumentKey = "kalagos-market-quarter-vehicles";

export interface VehiclePose { at: Point; yaw: number }
export interface VehicleRecord {
  owner: ProtagonistId | null;
  fuel: number;
  condition: Condition;
  pose: VehiclePose;
}

export type VehicleRecords = Record<OwnedVehicleId, VehicleRecord>;
export type VehicleEdit =
  | { kind: "claim"; actor: ProtagonistId }
  | { kind: "trip"; fuelUsed: number; impacts: readonly Impact[]; pose: VehiclePose }
  | { kind: "service"; actor: ProtagonistId };

export class VehicleAccessError extends Error {}

function defaultVehicle(id: OwnedVehicleId): VehicleRecord {
  const { owner, at, yaw } = parkedVehicles[id];
  return { owner, fuel: 0.78, condition: freshCondition(), pose: { at, yaw } };
}

export function defaultVehicles(): VehicleRecords {
  return { "market-compact": defaultVehicle("market-compact"), "delivery-van": defaultVehicle("delivery-van") };
}

function between(input: unknown, min: number, max: number): input is number {
  return typeof input === "number" && Number.isFinite(input) && input >= min && input <= max;
}

function readVehicle(value: unknown): VehicleRecord {
  if (!record(value) || (value.owner !== null && value.owner !== "charles" && value.owner !== "reggie")
    || !between(value.fuel, 0, 1) || !record(value.condition) || !record(value.condition.parts)
    || !record(value.condition.panels) || !record(value.pose) || !Array.isArray(value.pose.at)
    || value.pose.at.length !== 2 || !between(value.pose.at[0], -43.9, 43.9) || !between(value.pose.at[1], -35.9, 35.9)
    || !between(value.pose.yaw, -Math.PI, Math.PI)) {
    throw new Error("The saved vehicle state is invalid.");
  }
  const condition = freshCondition();
  for (const key of vehicleComponents) {
    const damage = value.condition.parts[key];
    if (!between(damage, 0, 1)) throw new Error("The saved vehicle component state is invalid.");
    condition.parts[key] = damage;
  }
  for (const key of impactZones) {
    const damage = value.condition.panels[key];
    if (!between(damage, 0, 1)) throw new Error("The saved vehicle panel state is invalid.");
    condition.panels[key] = damage;
  }
  return { owner: value.owner, fuel: value.fuel, condition, pose: { at: [value.pose.at[0], value.pose.at[1]], yaw: value.pose.yaw } };
}

export function readVehicles(raw: unknown): VehicleRecords {
  const defaults = defaultVehicles();
  if (raw === undefined) return defaults;
  if (!record(raw) || raw.version !== 1 || !record(raw.vehicles)) throw new Error("The vehicle save format is unsupported.");
  for (const id of ownedVehicleIds) {
    const value = raw.vehicles[id];
    if (value !== undefined) defaults[id] = readVehicle(value);
  }
  return defaults;
}

export function editVehicle(previous: VehicleRecord, edit: VehicleEdit): VehicleRecord {
  if (edit.kind === "claim") {
    if (previous.owner !== null && previous.owner !== edit.actor) throw new VehicleAccessError("This vehicle already has an owner.");
    return { ...previous, owner: edit.actor };
  }
  if (edit.kind === "service") {
    if (previous.owner !== edit.actor) throw new VehicleAccessError("Only the owner can service this vehicle.");
    return { ...previous, fuel: 1, condition: freshCondition() };
  }
  return {
    ...previous, pose: edit.pose, fuel: Math.max(0, previous.fuel - edit.fuelUsed),
    condition: edit.impacts.reduce(applyImpact, previous.condition),
  };
}

export class VehicleStore {
  constructor(private readonly storage: Pick<IndexedDbDocumentStore, "read" | "update">) {}

  async load() { return readVehicles(await this.storage.read(vehicleDocumentKey)); }

  async edit(id: OwnedVehicleId, edit: VehicleEdit): Promise<VehicleRecord> {
    const result = await this.storage.update(vehicleDocumentKey, (raw) => {
      const vehicles = readVehicles(raw);
      vehicles[id] = readVehicle(editVehicle(vehicles[id], edit));
      return { version: 1, vehicles };
    });
    return result.vehicles[id];
  }
}
