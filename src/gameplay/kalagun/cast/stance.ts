import { Group, MathUtils, Quaternion, Vector3 } from "three";
import { solve } from "../../characters/two-link";
import type { Travel } from "./direction";

const { clamp, damp, smoothstep } = MathUtils;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const V = Vector3,
  Q = Quaternion;
export type RigFit = { ankle: number; stance: number; hip: number; leg: number };
export function stance(root: Group) {
  const fit: RigFit = root.userData.fit;
  const get = (name: string) => root.getObjectByName(name)!;
  const sway = get("sway"),
    chest = get("chest"),
    head = get("head"),
    pelvis = get("pelvis");
  const legs = [-1, 1].map((sign) => {
    const s = sign < 0 ? "L" : "R";
    return {
      sign,
      hip: get("hip" + s),
      knee: get("knee" + s),
      foot: get("foot" + s),
      anchor: new V(),
      start: new V(),
      yaw: 0,
      from: 0,
    };
  });
  let x = 0,
    z = 0,
    lastYaw = 0,
    live = false,
    pitch = 0,
    push = 0,
    curve = 0,
    bank = 0,
    gaze = 0,
    grade = 0;
  let settle = 0,
    drop = 0,
    stepping = 0,
    fraction = 0,
    braking = 0,
    support = 0;
  const prev = new V(),
    heading = new Q(),
    target = new V(),
    bend = new V(),
    shoe = new Q();
  function reset() {
    live = false;
    x =
      z =
      pitch =
      push =
      curve =
      bank =
      gaze =
      grade =
      settle =
      drop =
      stepping =
      fraction =
      braking =
      support =
        0;
    root.userData.stance = false;
    root.userData.support = "";
    root.userData.turnStep = 0;
  }
  function apply(dt: number, v: Travel, phase: number) {
    const ctrl = v.control;
    if (!ctrl) {
      reset();
      return;
    }
    const yaw = root.rotation.y,
      p = root.position,
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    const speed = Math.hypot(v.x, v.z),
      desired = Math.hypot(ctrl.x, ctrl.z);
    if (live && p.distanceToSquared(prev) > 2.25) reset();
    prev.copy(p);
    const turn = live ? wrap(yaw - lastYaw) / Math.max(dt, 0.01) : 0;
    lastYaw = yaw;
    const dx = live ? (v.x - x) / Math.max(dt, 0.015) : 0;
    const dz = live ? (v.z - z) / Math.max(dt, 0.015) : 0;
    const forward = -v.x * s - v.z * c;
    const accel = clamp(-dx * s - dz * c, -18, 15);
    const side = clamp(dx * c - dz * s, -15, 15);
    const sample = (dist: number) =>
      v.terrain?.(p.x - s * dist, p.z - c * dist, p.y + 0.08);
    const ahead = sample(0.31),
      behind = sample(-0.31);
    const slope =
      ahead !== undefined && behind !== undefined ? (ahead - behind) / 0.62 : 0;
    grade = damp(grade, clamp(slope, -0.35, 0.35), 9, dt);
    const free = 1 - 0.8 * ctrl.aim;
    const run = smoothstep(forward, 2.3, 5.2);
    const effort = smoothstep(desired, 1.4, 2.35);
    pitch = damp(
      pitch,
      clamp(-0.008 * accel * (accel > 0 ? 0.2 + 0.8 * effort : 1) - 0.025 * run - 0.36 * grade, -0.21, 0.16) * free,
      12,
      dt,
    );
    bank = damp(
      bank,
      clamp(-0.004 * side + 0.005 * turn * forward, -0.085, 0.085) * free,
      11,
      dt,
    );
    gaze = damp(gaze, clamp(ctrl.gaze * 0.94, -0.66, 0.66) * free, 16, dt);
    // Follow the actual change of heading, including an interrupted pivot.
    // At launch move off the supporting leg, then unwind into the first stride.
    const drive = effort * smoothstep(accel, 2, 12) * (1 - smoothstep(speed, 0.8, 2.5));
    push = damp(push, drive * free, drive > push ? 24 : 9, dt);
    curve = damp(curve, clamp(turn / 9, -1, 1) * free, 17, dt);
    sway.position.y -= 0.006 * push + 0.029 * Math.abs(curve);
    sway.position.x -= 0.028 * curve;
    pelvis.rotateY(-0.078 * curve);
    chest.rotateY(0.115 * curve);
    chest.rotateX(pitch - 0.022 * push);
    chest.rotateZ(bank);
    // Let the gaze anticipate a turn without winding up the torso.
    head.rotateX(-pitch * 0.52);
    head.rotateY(gaze * 0.85 + 0.085 * curve);
    head.rotateZ(-bank * 0.65);
    const slowing = x * x + z * z > 0.36 && desired < 0.15;
    if (slowing && !support) {
      // Brake over the nearer support beat. Remember which shoe bears weight
      // until the next deliberate move, even when the footfall clock stops.
      support = MathUtils.euclideanModulo(phase + 0.08, 1) < 0.5 ? -1 : 1;
    }
    if (desired > 0.3 && speed > 0.62) support = 0;
    braking = damp(
      braking,
      slowing ? Math.min(1, Math.hypot(x, z) * 0.45) : 0,
      slowing ? 19 : 6,
      dt,
    );
    sway.position.y -= 0.067 * braking;
    sway.position.x += (0.029 * braking + 0.023 * push) * support;
    pelvis.rotateY(-0.13 * support * braking);
    // The heading controller already rotates the entire character. Ease the
    // widest captured hip twists before anchoring the feet in world space.
    const twist = pelvis.rotation.y;
    if (Math.abs(twist) > 0.26) {
      const excess = Math.abs(twist) - 0.26;
      pelvis.rotation.y = Math.sign(twist) * (0.26 + 0.08 * Math.tanh(excess / 0.08));
    }
    root.userData.support = support < 0 ? "left" : support > 0 ? "right" : "";
    x = v.x;
    z = v.z;
    // Keep the supporting shoe fixed and move its partner to a new footprint
    // during a stop or pivot. Targets stay within the two-link reach limit.
    const still = speed < 0.23 && desired < 0.2;
    const entering = still && settle < 0.001;
    settle = damp(settle, still ? 1 : 0, still ? 21 : 32, dt);
    root.userData.stance = still;
    if (!still) {
      stepping = 0;
      settle = 0;
      drop = 0;
    }
    if (still) {
      heading.setFromAxisAngle(bend.set(0, 1, 0), yaw);
      for (const l of legs) {
        if (entering || !live) {
          l.foot.getWorldPosition(l.anchor);
          l.yaw = yaw;
          if (!live)
            l.anchor
              .copy(p)
              .add(
                target.set(l.sign * fit.stance, fit.ankle, 0).applyQuaternion(heading),
              );
        }
      }
      if (!stepping) {
        const err = wrap(yaw - legs[0]!.yaw),
          other = wrap(yaw - legs[1]!.yaw);
        if (Math.max(Math.abs(err), Math.abs(other)) > 0.21) {
          stepping =
            Math.abs(err - other) < 0.02
              ? err > 0
                ? -1
                : 1
              : Math.abs(err) > Math.abs(other)
                ? -1
                : 1;
        } else if (support && entering) stepping = -support;
        if (stepping) {
          const l = legs[stepping < 0 ? 0 : 1]!;
          l.start.copy(l.anchor);
          l.from = l.yaw;
          fraction = 0;
        }
      }
      fraction = Math.min(1, fraction + dt * Math.min(15, 5.8 + Math.abs(turn)*0.91));
      const t = smoothstep(fraction, 0, 1),
        lift = Math.sin(Math.PI * fraction);
      let low = 0;
      for (const l of legs) {
        if (l.sign === stepping) {
          target
            .set(l.sign * (fit.stance + 0.01), 0, 0.027 * l.sign)
            .applyQuaternion(heading)
            .add(p);
          l.anchor.lerpVectors(l.start, target, t);
          l.yaw = l.from + wrap(yaw - l.from) * t;
        }
        const floor = v.terrain?.(l.anchor.x, l.anchor.z, p.y + 0.06);
        const dy = clamp((floor ?? p.y) - p.y, -0.14, 0.16);
        low = Math.min(dy, low);
        l.anchor.y = p.y + dy + fit.ankle;
      }
      drop = damp(drop, low - 0.007 - sway.position.y * 0.8, 18, dt);
      sway.position.y += drop * settle;
      if (stepping) sway.position.x -= 0.027 * lift * stepping;
      for (const l of legs) {
        target.copy(l.anchor);
        if (l.sign === stepping) target.y += 0.085 * lift;
        bend.set(l.sign * 0.14, 0, -1).applyQuaternion(heading);
        solve(l.hip, l.knee, l.foot, target, bend, settle);
        l.foot.parent!.getWorldQuaternion(shoe).invert();
        shoe
          .multiply(heading)
          .multiply(
            new Q().setFromAxisAngle(
              bend.set(0, 1, 0),
              clamp(wrap(l.yaw - yaw), -0.52, 0.52) - l.sign * 0.055,
            ),
          );
        shoe.multiply(
          new Q().setFromAxisAngle(bend.set(1, 0, 0), grade * 0.65),
        );
        l.foot.quaternion.slerp(shoe, settle);
      }
      if (fraction >= 1) stepping = 0;
    }
    root.userData.turnStep = stepping;
    live = true;
  }
  return {
    reset,
    trackTravel(v: Travel) {
      x = v.x;
      z = v.z;
    },
    apply,
    get grade() {
      return grade;
    },
  };
}
