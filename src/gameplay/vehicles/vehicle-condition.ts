export const impactZones = ["front", "rear", "left", "right"] as const;
export type ImpactZone = typeof impactZones[number];
export const vehicleComponents = ["body", "glass", "lights", "doors", "tyres", "suspension",
  "engine", "radiator", "transmission", "fuelSystem"] as const;
export type VehicleComponent = typeof vehicleComponents[number];

export interface Impact { zone: ImpactZone; speed: number }
export interface Condition {
  panels: Record<ImpactZone, number>;
  parts: Record<VehicleComponent, number>;
}

export function freshCondition(): Condition {
  return {
    panels: { front: 0, rear: 0, left: 0, right: 0 },
    parts: { body: 0, glass: 0, lights: 0, doors: 0, tyres: 0, suspension: 0, engine: 0,
      radiator: 0, transmission: 0, fuelSystem: 0 },
  };
}

export function impactZone(x: number, z: number, yaw: number): ImpactZone {
  const side = x * Math.cos(yaw) - z * Math.sin(yaw);
  const along = x * Math.sin(yaw) + z * Math.cos(yaw);
  if (Math.abs(along) >= Math.abs(side)) return along < 0 ? "front" : "rear";
  return side < 0 ? "left" : "right";
}

const vulnerable: Record<ImpactZone, ReadonlyArray<readonly [VehicleComponent, number]>> = {
  front: [["lights", 1.15], ["engine", 0.7], ["radiator", 0.97], ["transmission", 0.38]],
  rear: [["lights", 1], ["fuelSystem", 0.8], ["transmission", 0.35]],
  left: [["doors", 1], ["tyres", 0.75], ["suspension", 0.7]],
  right: [["doors", 1], ["tyres", 0.75], ["suspension", 0.7]],
};

export function applyImpact(condition: Condition, impact: Impact): Condition {
  const severity = Math.min(0.65, Math.max(0, (impact.speed - 1.7) * 0.080));
  if (!severity) return condition;
  const parts = { ...condition.parts };
  const add = (part: VehicleComponent, amount: number) => {
    parts[part] = Math.min(1, parts[part] + severity * amount);
  };
  add("body", 0.65);
  if (severity > 0.16) add("glass", 0.54);
  for (const [part, amount] of vulnerable[impact.zone]) add(part, amount);
  return { parts, panels: { ...condition.panels, [impact.zone]: Math.min(1, condition.panels[impact.zone] + severity) } };
}

export function canDrive(condition: Condition, fuel: number): boolean {
  return fuel > 0 && condition.parts.engine < 0.88 && condition.parts.transmission < 0.96;
}

export function conditionScore(condition: Condition): number {
  return Math.round((1 - Math.max(...Object.values(condition.panels), ...Object.values(condition.parts))) * 100);
}
