import { createSkin, neighbourRecipe } from "../../kalagun/cast/model";
import { performResident } from "../../kalagun/cast/performance";
import { look } from "./identity";
import { rider, type Cabin } from "./boarding";
import type { Citizen } from "./westCensus";

import { motorRoutes } from "./flow";
import { navigatorFor } from "./navigation";
import { drivePath, driveway, type DrivePoint } from "./driveway";
import type { Bay, Point } from "./parcelPlan";
import { commuteInput, type Observation } from "./commuteMotor";
import { parked } from "../../vehicles/vehicle-physics";

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

// Start on the connected street outside the observer's immediate area.
// Trim the far leg only. The same chassis owns the gate and the stall.
export function homeRoad(bay: Bay, eye: Point) {
  const entrance = driveway(bay)[0];
  if (!entrance) return;
  const candidates: Point[] = [];
  for (const r of motorRoutes) {
    for (let i = 0; i < r.road.length; i += 32) {
      const p = r.road[i]!;
      if (distance(p, eye) > 145 && distance(p, bay) < 290) candidates.push(p);
    }
  }
  candidates.sort((a, b) => distance(a, bay) - distance(b, bay));
  const plan = navigatorFor(false, entrance);
  for (const p of candidates.slice(0, 6)) {
    const trip = plan(p);
    if (!trip) continue;
    const leg = trip.points.slice(0, -1);
    if (leg.length < 2) continue;
    return drivePath([...leg, bay], undefined, bay);
  }
}

export function homeDrive(line: DrivePoint[], inbound: boolean) {
  const path = inbound ? line : [...line].reverse();
  const end = path.at(-1)!;
  const first = path[0]!,
    second = path[1]!;
  const startYaw = Math.atan2(first.x - second.x, first.z - second.z);
  let cursor = 0;
  // Aim the rear axle into tight bays. The nose swings back toward
  // the centre line during the final opposite-lock correction.
  const axis = end.heading ?? 0;
  const gate = path.at(-25) ?? first;
  const lateral =
    (end.x - gate.x) * Math.cos(axis) - (end.z - gate.z) * Math.sin(axis);
  const depth = Math.abs(
    (end.x - gate.x) * Math.sin(axis) + (end.z - gate.z) * Math.cos(axis),
  );
  const lead =
    inbound && depth < 5 && Math.abs(lateral) > 4
      ? Math.sign(lateral) * 0.44
      : 0;
  const aim = {
    x: end.x + lead * Math.cos(axis),
    z: end.z - lead * Math.sin(axis),
  };
  let align = 0;
  let shunts = 0;
  return {
    first,
    startYaw,
    inbound,
    control(body: Observation, wet: boolean, occupied: (p: Point) => boolean) {
      while (cursor < path.length - 2) {
        const a = path[cursor]!,
          b = path[cursor + 1]!;
        const dx = b.x - a.x,
          dz = b.z - a.z;
        if (
          distance(body, b) > 0.85 &&
          (body.x - b.x) * dx + (body.z - b.z) * dz < 0
        )
          break;
        cursor++;
      }
      const a = path[cursor]!,
        b = path[cursor + 1]!;
      const parking = a.heading !== undefined || b.heading !== undefined;
      const remaining = distance(body, end);
      if (
        inbound &&
        end.heading !== undefined &&
        (align || (cursor >= path.length - 3 && distance(body, aim) < 0.48))
      ) {
        const angle = body.yaw - end.heading;
        const error =
          Math.atan2(Math.sin(2 * angle), Math.cos(2 * angle)) * 0.5;
        const dx = end.x - body.x,
          dz = end.z - body.z;
        const along = -dx * Math.sin(body.yaw) - dz * Math.cos(body.yaw);
        const side = dx * Math.cos(body.yaw) - dz * Math.sin(body.yaw);
        const lined = Math.abs(error) < 0.14 && Math.abs(side) < 0.45;
        if (lined && remaining < 0.65) {
          if (body.speed > 0.08) return parked;
          return;
        }
        if (!align) {
          if (body.speed > 0.13) return parked;
          align = lead || along >= 0 ? 1 : -1;
        }
        // Make a short opposite-lock correction. Brake before changing gear.
        // Shallow courts need the first reverse to stop short of the centre
        // line. Leave room for the rear axle to turn on the next pull-up.
        const room = lead
          ? ([1.36, -0.69, 1.94][shunts] ?? (shunts % 2 === 1 ? 0.18 : 1.94))
          : align === 1 && side * error < 0
            ? 1.28
            : 0.56;
        if (align * along < -room && shunts < 8) {
          if (body.speed > 0.09) return parked;
          align = -align;
          shunts++;
        }
        if (shunts >= 8) {
          if (body.speed > 0.09) return parked;
          return;
        }
        const nose = {
          x: body.x - Math.sin(body.yaw) * align * 2.65,
          z: body.z - Math.cos(body.yaw) * align * 2.65,
        };
        if (occupied(nose) || body.speed > 0.82) return parked;
        return {
          forward: align * 0.19,
          strafe: Math.max(
            -1,
            Math.min(1, align * error * (lead ? 9 : 5) + side * 0.35),
          ),
          brake: false,
        };
      }
      if (
        !inbound &&
        cursor >= path.length - 3 &&
        remaining < 0.85 &&
        body.speed < 0.35
      )
        return;
      let target = b,
        look = parking ? 1.7 : Math.min(6, 3 + body.speed * 0.42);
      for (
        let i = cursor + 2;
        i < path.length && distance(body, target) < look;
        i++
      )
        target = path[i]!;
      if (target === end && lead) target = { ...end, ...aim };
      const gap = distance(body, target);
      if (
        gap > 0.1 &&
        occupied({
          x: body.x + ((target.x - body.x) * 3.2) / gap,
          z: body.z + ((target.z - body.z) * 3.2) / gap,
        })
      )
        return parked;
      const pace = Math.min(
        wet ? 5 : 6.5,
        parking ? 1.8 : (target.pace ?? 6.5),
      );
      return commuteInput(body, {
        target: { ...target, yaw: 0 },
        end: { ...end, yaw: 0 },
        remaining: inbound ? Math.max(10, remaining) : remaining,
        rate: pace / 9,
        parking,
      });
    },
  };
}

export function atWheel(owner: Citizen, car: Cabin) {
  const { root } = createSkin(
    neighbourRecipe(look(owner.id, owner.role)),
    owner.name,
  );
  const pose = performResident(root, (owner.seed % 100) / 100),
    seat = rider(root);
  pose.reset();
  return {
    update(dt: number, transfer?:{exit:boolean;time:number}) {
      pose.update(dt, 0, true);
      pose.layer(dt, "Steer");
      seat.sit(car, dt, transfer);
    },
    dispose() {
      seat.reset(car.frame);
      root.removeFromParent();
      pose.dispose();
      root.traverse((o) => {
        if ("isSkinnedMesh" in o) {
          const mesh = o as import("three").SkinnedMesh;
          mesh.skeleton.dispose();
          mesh.geometry.dispose();
        }
      });
    },
  };
}
