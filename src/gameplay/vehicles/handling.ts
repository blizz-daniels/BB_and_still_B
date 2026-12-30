export type Drive = "FWD" | "RWD" | "AWD" | "4WD";
export interface WheelSpec {
  x: number;
  z: number;
  radius: number;
  width: number;
  steerable: boolean;
}
export interface DriveProfile {
  width: number;
  length: number;
  mass: number;
  acceleration: number;
  speed: number;
  steering: number;
  grip: number;
  platform?: string;
  drivetrain?: Drive;
  torque?: number;
  wheels?: WheelSpec[];
  ratios?: number[];
  clearance?: number;
}
export type Tune = {
  spring: number;
  compression: number;
  rebound: number;
  antiRoll: number;
  travel: number;
  rest: number;
  wheelMass: number;
  lock: number;
  response: number;
  returnRate: number;
  counterRate: number;
  sensitivity: number;
  highSpeed: number;
  tyre: number;
  longitudinal: number;
  frontGrip: number;
  rearGrip: number;
  rearStiffness: number;
  peakSlip: number;
  height: number;
  front: number;
  brake: number;
  brakeBias: number;
  trail: number;
  stability: number;
  handStrength: number;
  recoveryRate: number;
  drift: number;
  pressureRate: number;
  torqueScale: number;
  finalDrive: number;
  tc: boolean;
  abs: boolean;
};
export interface VehicleSpec {
  vehicleId: string;
  name: string;
  platform: string;
  dimensions: { width: number; length: number; height: number; groundClearance: number };
  mechanical: {
    massKg: number;
    maxTorqueNm: number;
    maxSpeedKmh: number;
    drivetrain: Drive;
    gearCount: number;
    steeringLimit: number;
    tyreGrip: number;
  };
  wheels: { position: number[]; steerable: boolean; radius: number; width: number; nodeName: string }[];
}
// The first seeded cars share placeholder engine data. The calibration is per
// platform. Explicit performance variants keep their exported mechanical data.
const setups: Record<string, [number, number, Drive, number, number, number, number]> = {
  hatchback: [1060, 173, "FWD", 0.51, 1.65, 0.58, 42],
  sedan: [1430, 223, "FWD", 0.53, 1.54, 0.56, 47],
  "luxury-sedan": [1870, 327, "RWD", 0.55, 1.36, 0.51, 54],
  coupe: [1390, 382, "RWD", 0.45, 1.99, 0.51, 61],
  suv: [2070, 366, "AWD", 0.74, 1.45, 0.54, 46],
  pickup: [1930, 358, "4WD", 0.71, 1.58, 0.58, 44],
  wagon: [1580, 265, "AWD", 0.55, 1.55, 0.54, 48],
  minibus: [1920, 244, "RWD", 0.79, 1.37, 0.5, 35],
  tricycle: [344, 25, "RWD", 0.56, 1.68, 0.35, 25],
  motorcycle: [247, 48, "RWD", 0.57, 1.95, 0.48, 43],
  van: [2060, 278, "FWD", 0.7, 1.45, 0.56, 37],
  truck: [3670, 485, "RWD", 0.88, 1.48, 0.51, 32],
};
// The second set of starter trims uses the same shells with different equipment.
const packages: Record<string, [number, number, Drive, number]> = {
  "fleet-13-hatchback": [1035, 201, "FWD", 47],
  "fleet-14-sedan": [1520, 239, "FWD", 44],
  "fleet-15-suv": [2240, 394, "4WD", 42],
  "fleet-16-pickup": [1840, 327, "RWD", 39],
  "fleet-17-coupe": [1460, 425, "AWD", 65],
  "fleet-18-minibus": [2060, 258, "RWD", 33],
  "fleet-19-motorcycle": [209, 35, "RWD", 36],
  "fleet-20-wagon": [1620, 294, "AWD", 49],
};
export function fromExport(data: VehicleSpec): DriveProfile {
  const { dimensions: d, mechanical: m, platform } = data;
  const calibration = /^fleet-(0[1-9]|1[0-9]|20)-/.test(data.vehicleId) ? setups[platform] : undefined;
  const trim = packages[data.vehicleId];
  const drivetrain = trim?.[2] ?? calibration?.[2] ?? m.drivetrain;
  return {
    width: d.width,
    length: d.length,
    mass: trim?.[0] ?? calibration?.[0] ?? m.massKg,
    speed: trim?.[3] ?? calibration?.[6] ?? m.maxSpeedKmh / 3.6,
    acceleration: 5.4,
    steering: Math.min(1.85, m.steeringLimit * 0.046),
    grip:
      (platform === "coupe" ? 11.5 : platform === "truck" || platform === "minibus" ? 8.6 : 10) * m.tyreGrip,
    platform,
    drivetrain,
    torque: trim?.[1] ?? calibration?.[1] ?? m.maxTorqueNm,
    clearance: d.groundClearance,
    ratios: [3.53, 2.16, 1.47, 1.09, 0.86, 0.68].slice(0, m.gearCount),
    wheels: data.wheels.map((w) => ({
      x: -w.position[0]!,
      z: -w.position[2]!,
      radius: w.radius,
      width: w.width,
      steerable: w.steerable,
    })),
  };
}
// Steering rate, fast lock (rad), cornering stiffness, rear stiffness
// ratio, yaw feedback, handbrake sensitivity, front and rear compound factors.
const responseMap: Record<string, [number, number, number, number, number, number, number, number]> = {
  hatchback: [15, 0.065, 14.9, 1.16, 1, 1, 1.05, 1.085],
  sedan: [13, 0.062, 14.6, 1.18, 1, 1, 1.045, 1.09],
  "luxury-sedan": [11.5, 0.057, 14.9, 1.21, 1.1, 0.92, 1.06, 1.1],
  coupe: [16, 0.072, 16.5, 1.14, 0.91, 1.09, 1.075, 1.095],
  suv: [11.9, 0.055, 14.1, 1.19, 1.13, 0.93, 1.05, 1.1],
  pickup: [11, 0.054, 13.6, 1.15, 1.06, 1.01, 1.02, 1.06],
  wagon: [12.6, 0.061, 14.3, 1.19, 1.05, 0.95, 1.05, 1.09],
  minibus: [10, 0.05, 13.2, 1.18, 1.13, 0.9, 1.02, 1.08],
  van: [11, 0.052, 13.6, 1.18, 1.1, 0.92, 1.025, 1.08],
  truck: [8, 0.044, 12.5, 1.2, 1.15, 0.8, 1, 1.045],
  tricycle: [15, 0.045, 12, 1.27, 1.18, 0.8, 1, 1.08],
  motorcycle: [15.5, 0.051, 14.8, 1.14, 0.9, 0.85, 1.04, 1.08],
};
export function calibration(p: DriveProfile): Tune {
  const platform = p.platform ?? (p.mass > 1500 ? "van" : "hatchback"),
    [, , , height, hz, front] = setups[platform] ?? setups.sedan!;
  const [response, highSpeed, tyre, rearStiffness, stability, drift, frontGrip, rearGrip] =
    responseMap[platform] ?? responseMap.sedan!;
  const two = p.wheels?.length === 2,
    n = p.wheels?.length ?? 4,
    m = p.mass / n;
  const spring = m * (hz * 2 * Math.PI) ** 2,
    critical = 2 * Math.sqrt(spring * m);
  return {
    height: height + (p.mass > 5500 ? 0.24 : 0),
    front,
    spring,
    compression: critical * 0.37,
    rebound: critical * 0.54,
    antiRoll: two ? 0 : spring * 0.31,
    travel: height > 0.65 ? 0.21 : 0.152,
    rest: height > 0.65 ? 0.37 : 0.295,
    wheelMass: Math.max(7, Math.min(78, p.mass * 0.014)),
    lock: Math.min(0.64, p.steering * 0.38),
    response,
    returnRate: response + 4,
    counterRate: response + 12,
    sensitivity: 0.8,
    highSpeed,
    tyre,
    longitudinal: 17,
    frontGrip,
    rearGrip,
    rearStiffness,
    peakSlip: 0.125,
    brakeBias: front + 0.12,
    pressureRate: 23,
    trail: 1,
    stability,
    handStrength: 1,
    recoveryRate: 6.8,
    drift,
    brake: platform === "truck" ? 7.45 : platform === "minibus" ? 8.6 : 10.9,
    torqueScale: 1,
    finalDrive: two
      ? 6.7
      : platform === "tricycle"
        ? 5.8
        : platform === "truck"
          ? 5.25
          : height > 0.65
            ? 4.31
            : 3.81,
    tc: !["coupe", "pickup", "minibus", "motorcycle", "tricycle"].includes(platform),
    abs: !["tricycle", "minibus"].includes(platform),
  };
}
export const surfaces = {
  asphalt: [1.10, 0.014],
  wet: [0.62, 0.023],
  sand: [0.54, 0.097],
  gravel: [0.68, 0.055],
  mud: [0.37, 0.136],
  grass: [1.21, 0.042],
  broken: [0.78, 0.049],
  pavement: [0.9, 0.02],
  bump: [0.92, 0.027],
  pothole: [0.71, 0.053],
} as const;
export type Surface = keyof typeof surfaces;
export type RoadSample = { surface: Surface; lift?: number; wetness?: number };
export type Road = (x: number, z: number, collider?: number) => RoadSample;

// Mechanical lock fades into a finite tyre slip allowance. Speed is in m/s.
export function steeringLock(t: Tune, speed: number) {
  const blend = 1 / (1 + (speed / 7.6) ** 2 * Math.min(1, speed / 9) ** 2.5);
  return t.highSpeed + (t.lock - t.highSpeed) * blend;
}
