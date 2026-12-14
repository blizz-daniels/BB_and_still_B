import { record } from "../../engine/assets/asset-definition";
import type { IndexedDbDocumentStore } from "../../engine/persistence/indexed-db-document-store";
import { protagonistIds } from "../characters/protagonist-definitions";
import type { ProtagonistId } from "../characters/protagonist-definitions";
import { buildingPlans } from "./buildings";
import type { BuildingPlan, PropertyId } from "./buildings";

export const propertyDocumentKey = "kalagos-market-quarter-properties";

export interface PropertyState {
  resident: ProtagonistId | null;
  electricityOn: boolean;
  tapOpen: boolean;
  chairSlot: 0 | 1;
}

export type PropertyRecords = Record<PropertyId, PropertyState>;
export type PropertyEdit =
  | { kind: "register" }
  | { kind: "electricity"; on: boolean }
  | { kind: "tap"; open: boolean }
  | { kind: "chair"; slot: 0 | 1 };

const initial: PropertyState = { resident: null, electricityOn: true, tapOpen: false, chairSlot: 0 };
export const defaultProperties: PropertyRecords = {
  "clockmaker-flat": { ...initial },
  "ade-provisions": { ...initial },
};

export class PropertyAccessError extends Error {}

export function hasBuildingAccess(plan: BuildingPlan, state: PropertyState, actor: ProtagonistId) {
  return plan.use === "Shop" || state.resident === actor;
}

export function activeUtilities(plan: BuildingPlan, state: PropertyState, feeds = {
  "market-feeder": true,
  "market-main": true,
}) {
  return {
    powered: feeds[plan.utilities.electricity] && state.electricityOn,
    runningWater: feeds[plan.utilities.water] && state.tapOpen,
  };
}

export function decodeProperties(raw: unknown): PropertyRecords {
  if (raw === undefined) return structuredClone(defaultProperties);
  if (!record(raw) || raw.version !== 1 || !record(raw.properties)) {
    throw new Error("The saved property record uses an unsupported format.");
  }
  const properties = structuredClone(defaultProperties);
  for (const plan of buildingPlans) {
    const value = raw.properties[plan.id];
    if (value === undefined) continue;
    if (!record(value) || (value.resident !== null && !protagonistIds.some((actor) => actor === value.resident))
      || (plan.use === "Shop" && value.resident !== null) || typeof value.electricityOn !== "boolean"
      || typeof value.tapOpen !== "boolean" || (value.chairSlot !== 0 && value.chairSlot !== 1)) {
      throw new Error("The saved property state is invalid.");
    }
    properties[plan.id] = {
      resident: value.resident as ProtagonistId | null,
      electricityOn: value.electricityOn,
      tapOpen: value.tapOpen,
      chairSlot: value.chairSlot,
    };
  }
  return properties;
}

export function applyPropertyEdit(state: PropertyState, plan: BuildingPlan, actor: ProtagonistId, edit: PropertyEdit): PropertyState {
  if (edit.kind === "register") {
    if (plan.use !== "Residence" || (state.resident && state.resident !== actor)) {
      throw new PropertyAccessError("This flat already has a resident.");
    }
    return { ...state, resident: actor };
  }
  if (!hasBuildingAccess(plan, state, actor) || (edit.kind === "chair" && plan.use !== "Residence")) {
    throw new PropertyAccessError("This change requires resident access.");
  }
  switch (edit.kind) {
    case "electricity": return { ...state, electricityOn: edit.on };
    case "tap": return { ...state, tapOpen: edit.open };
    case "chair": return { ...state, chairSlot: edit.slot };
  }
}

export class PropertyStore {
  constructor(private readonly storage: Pick<IndexedDbDocumentStore, "read" | "update">) {}

  async load(): Promise<PropertyRecords> {
    return decodeProperties(await this.storage.read(propertyDocumentKey));
  }

  async save(plan: BuildingPlan, actor: ProtagonistId, edit: PropertyEdit): Promise<PropertyRecords> {
    const result = await this.storage.update(propertyDocumentKey, (raw) => {
      const properties = decodeProperties(raw);
      return { version: 1, properties: { ...properties, [plan.id]: applyPropertyEdit(properties[plan.id], plan, actor, edit) } };
    });
    return result.properties;
  }
}
