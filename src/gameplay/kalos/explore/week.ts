import { driveTime, driveHeading } from "./driveway";
import {travelSeconds} from "./carTake";
import {checkedStep} from "./routeSafety";
import type { Observation, Guidance } from "./commuteMotor";
import { steer, validMotion, type Motion, type Traffic } from "./routeSafety";
import type { buildWeek, Position } from "./weekPlan";
type Layout = ReturnType<typeof buildWeek>;
import { minutesPerSecond } from "../../society/schedule";
const phases = [
  "searchHome",
  "searchOffice",
  "jogOut",
  "jogBack",
  "rest",
  "breakfast",
  "toCar",
  "out",
  "toDesk",
  "review",
  "lunch",
  "finish",
  "leave",
  "back",
  "upstairs",
  "evening",
  "toCourt",
  "practice",
  "fromCourt",
] as const;
type Phase = (typeof phases)[number];
export type CarPose = Position & { yaw: number };
export type WeekSave = {
  chassis?: Observation;
  motion?: Motion;
  displaced?: CarPose & { taken: boolean };
  discovered?: number;
  version: 1;
  time: number;
  start: number;
  end: number;
  phase: Phase;
  completed: number;
  pending: number;
  returned: number;
  practices: number;
};
export function validWeek(s: WeekSave) {
  return (
    !!s &&
    s.version === 1 &&
    phases.includes(s.phase) &&
    (s.chassis === undefined ||
      (!!s.chassis &&
        (s.phase === "out" || s.phase === "back") &&
        [
          s.chassis.x,
          s.chassis.y,
          s.chassis.z,
          s.chassis.yaw,
          s.chassis.speed,
        ].every(Number.isFinite) &&
        s.chassis.speed >= 0 &&
        Math.abs(s.chassis.x) < 10000 &&
        Math.abs(s.chassis.z) < 10000 &&
        Math.abs(s.chassis.y) < 500)) &&
    (s.motion === undefined || validMotion(s.motion, s.time)) &&
    (s.displaced === undefined ||
      (!!s.displaced &&
        typeof s.displaced.taken === "boolean" &&
        [s.displaced.x, s.displaced.y, s.displaced.z, s.displaced.yaw].every(
          Number.isFinite,
        ) &&
        Math.abs(s.displaced.x) < 10000 &&
        Math.abs(s.displaced.z) < 10000 &&
        Math.abs(s.displaced.y) < 500 &&
        s.phase !== "out" &&
        s.phase !== "back")) &&
    (s.discovered === undefined ||
      (s.displaced !== undefined &&
        Number.isFinite(s.discovered) &&
        s.discovered >= 0 &&
        s.discovered <= s.time)) &&
    (!["searchHome", "searchOffice", "jogOut", "jogBack"].includes(s.phase) ||
      s.discovered !== undefined) &&
    [
      s.time,
      s.start,
      s.end,
      s.completed,
      s.pending,
      s.returned,
      s.practices,
    ].every((v) => Number.isFinite(v) && v >= 0) &&
    s.time >= s.start &&
    s.time < s.end &&
    s.end - s.start <= 1440 &&
    s.time < 1e9 &&
    [s.completed, s.pending, s.returned, s.practices].every(
      Number.isSafeInteger,
    ) &&
    s.pending <= 1
  );
}
function path(points: Position[], speed: number) {
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      b = points[i]!;
    distances.push(
      distances[i - 1]! +
        (speed === 9
          ? driveTime(a, b, speed) * speed
          : Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)),
    );
  }
  const length = distances.at(-1)!;
  if (!(length > 0)) throw Error("Empty path");
  return {
    duration: (length / speed) * minutesPerSecond,
    ahead(u: number, metres: number) {
      // Time is weighted through bends. Follow actual metres of road, so
      // slowing for a corner never shrinks the lookahead inside the axle.
      let d = u * length;
      for (let i = 1; i < points.length && metres > 0; i++) {
        if (distances[i]! <= d) continue;
        const a = points[i - 1]!,
          b = points[i]!;
        const scale =
          (distances[i]! - distances[i - 1]!) /
          Math.max(0.0001, Math.hypot(b.x - a.x, b.z - a.z));
        const advance = Math.min(distances[i]! - d, metres * scale);
        d += advance;
        metres -= advance / Math.max(0.001, scale);
      }
      return this.at(Math.min(1, d / length));
    },
    at(t: number) {
      const d = length * t;
      let i = 1;
      while (i < points.length - 1 && distances[i]! <= d) i++;
      const a = points[i - 1]!,
        b = points[i]!,
        f = (d - distances[i - 1]!) / (distances[i]! - distances[i - 1]! || 1);
      return {
        x: a.x + (b.x - a.x) * f,
        y: a.y + (b.y - a.y) * f,
        z: a.z + (b.z - a.z) * f,
        yaw: driveHeading(a, b, f),
      };
    },
  };
}
export function week(layout: Layout, minute = 0) {
  const { home, office, a, b, out, back, leisure } = layout;
  const walk = (p: Position[]) => path(p, 1.42);
  const paths = {
    jogOut: path(layout.footCommute, 2.8),
    jogBack: path([...layout.footCommute].reverse(), 2.8),
    toCar: walk(home.points),
    out: path(out, 9),
    toDesk: walk([...office.points].reverse()),
    leave: walk(office.points),
    back: path(back, 9),
    upstairs: walk([...home.points].reverse()),
    toCourt: walk(leisure),
    fromCourt: walk([...leisure].reverse()),
  };
  const access=(p:Phase)=>!s.displaced&&["toCar","leave","toDesk","upstairs"].includes(p);
  function walkingClock(p:Phase,t:number){
    const elapsed=t-s.start;
    if(!access(p))return {u:Math.min(1,elapsed/(s.end-s.start)),transfer:undefined};
    const exit=p==="toDesk"||p==="upstairs";
    const seconds=Math.min(travelSeconds,(s.end-s.start)/minutesPerSecond*.48);
    const span=seconds*minutesPerSecond;
    const walk=s.end-s.start-span;
    const local=exit?elapsed:elapsed-walk;
    const u=Math.max(0,Math.min(1,(elapsed-(exit?span:0))/walk));
    return {u,transfer:local>=0&&local<span?{exit,time:local/seconds*travelSeconds}:undefined};
  }
  const initial = (): WeekSave => ({
    version: 1,
    time: 0,
    start: 0,
    end: 360,
    phase: "rest",
    completed: 0,
    pending: 0,
    returned: 0,
    practices: 0,
  });
  let s = initial();
  function step() {
    const now = s.end,
      day = Math.floor(now / 1440),
      base = day * 1440,
      off = day % 7 >= 5;
    const until = (phase: Phase, end: number) => {
      delete s.motion;
      delete s.chassis;
      s.phase = phase;
      s.start = now;
      s.end = Math.max(now + 1, end);
    };
    const move = (phase: keyof typeof paths) =>
      until(phase, now + paths[phase].duration+(access(phase)?travelSeconds*minutesPerSecond:0));
    function depart(home: boolean) {
      if (!s.displaced) return move(home ? "out" : "back");
      if (s.discovered === undefined) {
        s.discovered = now;
        return until(home ? "searchHome" : "searchOffice", now + 12);
      }
      return move(home ? "jogOut" : "jogBack");
    }
    switch (s.phase) {
      case "searchHome":
        return move("jogOut");
      case "searchOffice":
        return move("jogBack");
      case "jogOut":
        return move("toDesk");
      case "jogBack":
        return move("upstairs");
      case "rest":
        return until("breakfast", base + (off ? 555 : 430));
      case "breakfast":
        return move(off ? "toCourt" : "toCar");
      case "toCar":
        return depart(true);
      case "out":
        return move("toDesk");
      case "toDesk":
        return until("review", Math.max(base + 765, now + 45));
      case "review":
        // A file missing evidence remains open until the next working day.
        s.completed += s.pending;
        s.pending = 1;
        return until("lunch", now + 45);
      case "lunch":
        return until("finish", Math.max(base + 1030, now + 60));
      case "finish":
        s.completed++;
        return move("leave");
      case "leave":
        return depart(false);
      case "back":
        return move("upstairs");
      case "upstairs":
        s.returned++;
        if (now >= base + 1320 || now < base + 300) {
          const wake = day + (now >= base + 1320 ? 1 : 0);
          return until("rest", wake * 1440 + (wake % 7 >= 5 ? 480 : 360));
        }
        return until("evening", base + 1350);
      case "toCourt":
        return until("practice", now + 65);
      case "practice":
        s.practices++;
        return move("fromCourt");
      case "fromCourt":
        return until("evening", base + 1350);
      case "evening":
        return until("rest", base + 1440 + ((day + 1) % 7 >= 5 ? 480 : 360));
    }
  }
  function guidance(): Guidance | undefined {
    if (s.phase !== "out" && s.phase !== "back") return;
    const path = paths[s.phase],
      u = (s.time - s.start) / (s.end - s.start);
    const length = (path.duration * 9) / minutesPerSecond;
    return {
      target: path.ahead(u, 4),
      parking: u < 0.18 || u > 0.75,
      end: path.at(1),
      remaining: (1 - u) * length,
      rate: s.motion?.rate ?? 1,
    };
  }
  function advance(delta: number, traffic?: Traffic, observed?: Observation) {
    if (!Number.isFinite(delta) || delta < 0 || delta > 525600)
      throw Error("Invalid calendar increment");
    const target = s.time + delta;
    if (traffic && delta > 0 && delta <= 0.35 && s.phase in paths) {
      const base = paths[s.phase as keyof typeof paths].at(
        walkingClock(s.phase,s.time).u,
      );
      const speed =
        s.phase === "out" || s.phase === "back"
          ? 9
          : s.phase.startsWith("jog")
            ? 2.8
            : 1.42;
      const before=view();
      let m=steer("WI-PILOT-01",base,speed,delta,traffic,s.motion);
      if(before.transfer)m={lag:s.motion?.lag??0,dx:0,dz:0,rate:1,reason:""};
      const next=paths[s.phase as keyof typeof paths].at(walkingClock(s.phase,s.time+delta*m.rate).u);
      if(!observed||!before.driving)m=checkedStep("WI-PILOT-01",before.person,{x:next.x+m.dx,y:next.y,z:next.z+m.dz},before.driving,traffic,s.motion,m,delta);
      let hold = delta * (1 - m.rate);
      const guide = observed && guidance();
      if (observed && guide) {
        s.chassis = { ...observed };
        const distance = Math.hypot(
          observed.x - guide.end.x,
          observed.z - guide.end.z,
        );
        const offsetX = observed.x - base.x,
          offsetZ = observed.z - base.z;
        const behind =
          offsetX * Math.sin(base.yaw) + offsetZ * Math.cos(base.yaw) < -1.6 ||
          Math.abs(
            offsetX * Math.cos(base.yaw) - offsetZ * Math.sin(base.yaw),
          ) > 2.2;
        const parking =
          target >= s.end && (distance > 1.18 || observed.speed > 0.38);
        // A bend can put the forward target closer than the current segment.
        // Release the route clock inside the pickup radius to avoid oscillating
        // between reverse and forward around a stale point behind the axle.
        const nearTarget =
          Math.hypot(
            observed.x - guide.target.x,
            observed.z - guide.target.z,
          ) <= 3;
        if (parking || (behind && !nearTarget)) hold = delta;
        if (guide.remaining < 1.8 && distance < 1.18 && observed.speed <= 0.38)
          hold = 0;
      } else delete s.chassis;
      s.start += hold;
      s.end += hold;
      if (m.lag || m.dx || m.dz) s.motion = m;
    } else if (delta > 0) {
      delete s.motion;
      delete s.chassis;
    }
    while (s.end <= target) step();
    s.time = target;
  }
  function view() {
    const p = s.phase,
      progress = (s.time - s.start) / (s.end - s.start);
    const clock=walkingClock(p,s.time);
    const moving = p in paths ? paths[p as keyof typeof paths].at(clock.u) : undefined;
    if (moving && s.motion) {
      moving.x += s.motion.dx;
      moving.z += s.motion.dz;
    }
    const driving = p === "out" || p === "back";
    const away = ["toDesk", "review", "lunch", "finish", "leave"].includes(p);
    const at =
      p === "practice"
        ? leisure.at(-1)!
        : away
          ? office.points[0]!
          : home.points[0]!;
    const searching = p === "searchHome" || p === "searchOffice";
    const person =
      s.chassis ??
      moving ??
      (searching
        ? {
            ...(p === "searchHome" ? home : office).points.at(-1)!,
            yaw: progress * Math.PI * 2,
          }
        : { ...at, yaw: 0 });
    const car = s.displaced
      ? { ...s.displaced }
      : driving
        ? person
        : away
          ? { ...back[0]!, yaw: b.yaw }
          : { ...out[0]!, yaw: a.yaw };
    return {
      ...s,
      progress,
      person,
      car,
      driving,
      transfer:clock.transfer,walking: !clock.transfer&&!!moving && !driving && (s.motion?.rate ?? 1) > 0.02,
      bay: driving
        ? null
        : s.displaced
          ? ([a, b].find(
              (bay) => Math.hypot(car.x - bay.x, car.z - bay.z) < 1.35,
            )?.id ?? null)
          : away
            ? b.id
            : a.id,
      mode: driving
        ? "driving"
        : searching
          ? "searching"
          : p === "jogOut" || p === "jogBack"
            ? "jogging"
            : moving
              ? "walking"
              : "stationary",
      desk: away && !moving && p !== "lunch" ? office.unit : null,
    };
  }
  advance(minute);
  return {
    view,
    guidance,
    advance,
    // Only the physical vehicle can update its position after handoff.
    observeCar(pose: CarPose, taken: boolean, disabled = false) {
      const v = view();
      if (v.driving) return;
      if (
        !s.displaced &&
        !taken &&
        !disabled &&
        Math.hypot(pose.x - v.car.x, pose.z - v.car.z) < 1.35
      )
        return;
      s.displaced = {
        x: pose.x,
        y: pose.y,
        z: pose.z,
        yaw: pose.yaw,
        taken: taken || !!s.displaced?.taken,
      };
    },
    save: () => ({
      ...s,
      ...(s.chassis ? { chassis: { ...s.chassis } } : {}),
      ...(s.motion ? { motion: { ...s.motion } } : {}),
      ...(s.displaced ? { displaced: { ...s.displaced } } : {}),
    }),
    restore(data: WeekSave | undefined, minute: number) {
      if (data && !validWeek(data)) throw Error("Invalid population save");
      s = data ? structuredClone(data) : initial();
      if (!data) advance(minute);
    },
  };
}
