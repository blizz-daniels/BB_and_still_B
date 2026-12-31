import type { Point } from "./places";

export const offences = {
  assault: ["Assault", 2],
  pulse: ["Public disturbance", 1],
  theft: ["Vehicle theft", 1],
  service: ["Emergency vehicle theft", 2],
  hijack: ["Carjacking", 3],
  damage: ["Property damage", 1],
  collision: ["Pedestrian struck", 2],
  serious: ["Serious pedestrian injury", 3],
  speeding: ["Dangerous speeding", 1],
  flee: ["Failure to stop", 1],
} as const;
export type Offence = keyof typeof offences;
export type Witness = Point & {
  id?: number;
  enabled: boolean;
  aboard: number;
  name: string;
  visits: number;
  yaw: number;
};
type Account = { residentId?: number; name: string; quality: number };
export function accounts(
  crowd: Witness[],
  at: Point,
  dark: boolean,
  wet: boolean,
  clear: (a: Point, b: Point) => boolean,
) {
  const seen: Account[] = [];
  for (const p of crowd) {
    if (!p.enabled || p.aboard >= 0) continue;
    const x = at.x - p.x,
      z = at.z - p.z,
      d = Math.hypot(x, z);
    const visibility = (dark ? 0.66 : 1) * (wet ? 0.8 : 1);
    if (d > 25 * visibility) continue;
    const facing =
      -(x * Math.sin(p.yaw) + z * Math.cos(p.yaw)) / Math.max(0.1, d);
    if ((d > 5 && facing < 0.12) || !clear(p, at)) continue;
    const quality = Math.min(
      0.97,
      Math.max(
        0.13,
        0.47 +
          0.36 * visibility -
          d * 0.023 +
          0.13 * facing +
          (p.visits ? 0.13 : 0),
      ),
    );
    seen.push({ residentId: p.id, name: p.name, quality });
  }
  return seen.sort((a, b) => b.quality - a.quality).slice(0, 4);
}
type Status =
  | "Open"
  | "Under review"
  | "Unresolved"
  | "Questioned"
  | "Booked"
  | "Bail posted";
export type Incident = Point & {
  id: number;
  actor: "charles";
  offence: Offence;
  severity: number;
  vehicle: string;
  minute: number;
  evidence: Account[];
  confidence: number;
  status: Status;
  logged: number;
};
export type Response =
  | "Clear"
  | "Reported"
  | "Responding"
  | "Pursuit"
  | "Searching"
  | "Stopping"
  | "Questioning";
const key = "kala.west.cases.v1";
type Store = Pick<Storage, "getItem" | "setItem">;
export function caseStorage() {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
function valid(row: Incident) {
  return (
    row &&
    row.actor === "charles" &&
    Object.hasOwn(offences, row.offence) &&
    typeof row.vehicle === "string" &&
    [
      "Open",
      "Under review",
      "Unresolved",
      "Questioned",
      "Booked",
      "Bail posted",
    ].includes(row.status) &&
    [
      row.id,
      row.minute,
      row.x,
      row.z,
      row.logged,
      row.confidence,
      row.severity,
    ].every(Number.isFinite) &&
    Array.isArray(row.evidence) &&
    row.evidence.every(
      (a) => a && typeof a.name === "string" && Number.isFinite(a.quality),
    )
  );
}
const locate = (p: Point) => ({ x: p.x, z: p.z });
export const maxResponse = 6;
export const teamSize = (level: number) =>
  Math.min(maxResponse, Math.max(0, level));
export type Bulletin = ReturnType<Wanted["bulletin"]>;
export class Wanted {
  bulletin(
    units: Point[],
    posts: Point[] = [],
    medical?: Point,
    onScene = false,
    tactic = "",
    roadblock?: Point,
    emp = "",
  ) {
    return {
      level: this.level,
      progress: this.progress,
      emp,
      phase: this.phase,
      seconds: this.seconds,
      hold: this.hold,
      custody: this.custody,
      last: this.last,
      files: this.cases,
      stored: this.stored,
      units: units.map(locate),
      posts: posts.map(locate),
      medical: medical && locate(medical),
      onScene,
      tactic,
      roadblock: roadblock && locate(roadblock),
    };
  }
  level = 0;
  phase: Response = "Clear";
  last?: Point;
  cases: Incident[] = [];
  confidence = 0;
  plate = "";
  reports = 0;
  hold = 0;
  unseen = 0;
  delay = 0;
  custody = 0;
  // Severity contributes to the next timed step. Reports never bypass it.
  private pressure = 0;
  private priority = 0;
  get progress() {
    return this.level && this.level < maxResponse && !this.custody
      ? this.pressure
      : 0;
  }
  get interval() {
    const base = [0, 12, 15, 18, 21, 30][this.level] ?? Infinity;
    return this.priority > this.level ? base * 0.75 : base;
  }
  private prior = 0;
  private now = 0;
  private review = 0;
  private active = new Set<number>();
  private recent = new Map<string, number>();
  stored = false;
  constructor(private storage?: Store) {
    try {
      const data = storage?.getItem(key);
      if (data) {
        const rows = JSON.parse(data);
        if (!Array.isArray(rows) || !rows.every(valid))
          throw Error("Invalid case file");
        this.cases = rows.slice(0, 24);
        for (const row of this.cases)
          if (row.status === "Open") row.status = "Under review";
      }
      this.stored = !!storage;
    } catch {
      this.storage = undefined;
    }
  }
  private save() {
    try {
      this.storage?.setItem(key, JSON.stringify(this.cases));
    } catch {
      this.stored = false;
      this.storage = undefined;
    }
  }
  report(
    offence: Offence,
    vehicle: string,
    at: Point,
    minute: number,
    evidence: Account[],
    subject = "",
  ) {
    if (!evidence.length || this.custody > 0) return false;
    const token = offence + ":" + vehicle + ":" + subject;
    if ((this.recent.get(token) ?? -1) > this.now) return false;
    this.recent.set(token, this.now + (offence === "damage" ? 3 : 8));
    const severity = offences[offence][1],
      id = (this.cases[0]?.id ?? 0) + 1;
    const confidence = Math.min(
      0.99,
      Math.max(...evidence.map((a) => a.quality)) +
        0.05 * (evidence.length - 1),
    );
    this.cases.unshift({
      id,
      ...locate(at),
      offence,
      actor: "charles",
      severity,
      vehicle,
      minute,
      confidence,
      evidence,
      status: "Open",
      logged: Date.now(),
    });
    this.cases.length = Math.min(24, this.cases.length);
    this.active.add(id);
    this.active.delete(id - 24);
    this.save();
    if (!this.level) {
      this.delay = severity === 1 ? 3.5 : 2;
      this.phase = "Reported";
    } else if (this.delay > 0)
      this.delay = Math.min(this.delay, severity === 1 ? 3.5 : 2);
    else if (this.phase === "Searching" || this.phase === "Stopping")
      this.phase = "Responding";
    if (offence !== "flee")
      this.priority = Math.min(
        maxResponse,
        Math.max(this.priority, this.level) + severity,
      );
    if (!this.level) this.level = 1;
    this.reports++;
    this.last = locate(at);
    this.plate = vehicle;
    this.confidence = Math.max(confidence, this.confidence);
    this.unseen = this.hold = 0;
    this.prior = this.limit;
    return true;
  }
  get limit() {
    return 14 + this.level * 5;
  }
  get seconds() {
    return Math.max(0, Math.ceil(this.prior - this.unseen));
  }
  get ready() {
    return this.level > 0 && this.delay <= 0;
  }
  volunteer() {
    if (!this.level || this.custody) return false;
    this.delay = 0;
    this.phase = "Questioning";
    this.custody = 5;
    this.hold = 0;
    return true;
  }
  get canYield() {
    return this.phase === "Stopping";
  }
  // Sightings of the recorded vehicle are distinct from face recognition.
  matches(plate: string, range: number) {
    return (
      (!!plate && plate === this.plate) ||
      range < 5 ||
      this.confidence >= 0.66 ||
      (this.unseen < 1.25 &&
        this.phase !== "Searching" &&
        this.phase !== "Responding" &&
        this.phase !== "Reported")
    );
  }
  reset(outcome: Status = "Under review") {
    for (const row of this.cases)
      if (this.active.has(row.id)) row.status = outcome;
    if (this.active.size) this.save();
    this.active.clear();
    this.recent.clear();
    this.phase = "Clear";
    this.last = undefined;
    this.plate = "";
    this.level =
      this.unseen =
      this.pressure =
      this.priority =
      this.delay =
      this.custody =
      this.hold =
      this.confidence =
        0;
  }
  tick(
    dt: number,
    at: Point,
    plate: string,
    speed: number,
    minute: number,
    nearestSeen: number,
    busy: boolean,
    yieldNow: boolean,
  ) {
    this.now += dt;
    this.review += dt;
    if (this.review >= 10) {
      this.review = 0;
      for (const [token, expires] of this.recent)
        if (expires <= this.now) this.recent.delete(token);
      let changed = false;
      for (const r of this.cases)
        if (
          r.status === "Under review" &&
          r.confidence < 0.5 &&
          Date.now() - r.logged >= 120000
        ) {
          r.status = "Unresolved";
          changed = true;
        }
      if (changed) this.save();
    }
    if (!this.level) return;
    if (this.custody > 0) {
      this.custody = Math.max(0, this.custody - dt);
      if (!this.custody) {
        this.reset("Questioned");
        return "Released after questioning";
      }
      return;
    }
    if (this.delay > 0) {
      this.delay = Math.max(0, this.delay - dt);
      if (!this.delay) this.phase = "Responding";
      return;
    }
    if (!Number.isFinite(nearestSeen)) {
      this.hold = 0;
      this.unseen += dt;
      if (this.phase === "Stopping") this.phase = "Pursuit";
      if (this.unseen > 1.8) {
        this.pressure = 0;
        this.phase = "Searching";
      }
      if (this.unseen >= this.prior) {
        if (--this.level === 0) {
          this.reset();
          return "Search ended · Case under review";
        }
        this.priority = this.level;
        this.unseen = 0;
        this.prior = 8 + this.level * 2;
      }
      return;
    }
    this.last = locate(at);
    this.plate = plate;
    this.unseen = 0;
    this.prior = this.limit;
    if (nearestSeen < 16 && speed < 0.72 && !busy) {
      this.phase = "Stopping";
      this.pressure = 0;
      this.hold += dt;
      if (this.hold >= 4 || yieldNow) {
        this.volunteer();
        return "Stopped for questioning";
      }
    } else {
      this.phase = "Pursuit";
      this.hold = 0;
      const fleeing = speed > 5 && !busy;
      const movingSuspect =
        this.priority > this.level && speed > 0.85 && (!busy || !plate);
      if (
        this.level < maxResponse &&
        nearestSeen < 80 &&
        (fleeing || movingSuspect)
      ) {
        this.pressure += dt / this.interval;
        if (this.pressure >= 1 - 1e-9) {
          if (fleeing && this.priority <= this.level) {
            this.report("flee", plate, at, minute, [
              { name: "Patrol sighting", quality: 0.72 },
            ]);
          }
          this.level++;
          this.pressure = 0;
          this.prior = this.limit;
          return (
            "Police response increased · " + this.level + "/" + maxResponse
          );
        }
      } else this.pressure = Math.max(0, this.pressure - dt * 0.18);
    }
  }
}
