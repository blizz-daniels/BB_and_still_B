import { solve } from "../characters/two-link";
import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { bonesOf, puppet } from "./articulation";
import type { Strike } from "./impact";
const V = T.Vector3,
  Q = T.Quaternion,
  down = new V(0, -1, 0);
const ease = (x: number, a: number, b: number) =>
  T.MathUtils.smoothstep(x, a, b);
const axis = (x: number, y = 0, z = 0) =>
  new Q().setFromEuler(new T.Euler(x, y, z));
const supports = [
  ["pelvis", 0.137],
  ["head", 0.165],
  ["chest", 0.138],
  ["kneeL", 0.085],
  ["kneeR", 0.085],
  ["handL", 0.065],
  ["handR", 0.065],
  ["footL", 0.079],
  ["footR", 0.079],
  ["toeL", 0.033],
  ["toeR", 0.033],
] as const;
const space = new R.Capsule(0.53, 0.3);
// One owner of pose and root at any time. During recovery drive from a frozen local
// snapshot, resolving vertical root height from the lowest supported joint.
export class Balance {
  readonly rig;
  readonly feet = new V();
  private sim?: ReturnType<typeof puppet>;
  private age = 0;
  private calm = 0;
  private passive = false;
  private rise = -1;
  private from = new V();
  private to = new V();
  private start: T.Quaternion[] = [];
  private resting: T.Quaternion[] = [];
  private seated = new Q();
  private side = 0;
  style = "front";
  get active() {
    return !!this.sim || this.rise >= 0;
  }
  get state() {
    return this.sim
      ? this.calm > 0
        ? "settling"
        : this.passive
          ? "passive"
          : "fall"
      : this.rise >= 0
        ? "recover"
        : "standing";
  }
  constructor(
    private physics: PhysicsWorld,
    readonly root: T.Group,
  ) {
    this.rig = bonesOf(root);
  }
  hit(h: Strike, v = new V()) {
    if (h.strength < 3.55) return false;
    this.age = this.calm = 0;
    this.rise = -1;
    this.passive = h.strength >= 6;
    this.start = this.rig.capture();
    this.feet.copy(this.root.position);
    if (this.sim) this.sim.strike(h, new V().copy(this.sim.pelvis.linvel()));
    else this.sim = puppet(this.physics.world, this.root, this.rig, v, h);
    return true;
  }
  reset() {
    this.sim?.dispose();
    this.sim = undefined;
    this.rise = -1;
    this.style = "front";
    this.rig.sway.position.setScalar(0);
    this.rig.sway.quaternion.identity();
    for (const n of this.rig.nodes) n.quaternion.identity();
  }
  private ground(p: T.Vector3, extra = 0.24) {
    const y = p.y + extra;
    const hit = this.physics.world.castRayAndGetNormal(
      new R.Ray({ x: p.x, y, z: p.z }, down),
      extra + 1.85,
      true,
      R.QueryFilterFlags.ONLY_FIXED,
    );
    if (hit && hit.normal.y > 0.73) return y - hit.timeOfImpact;
  }
  private free(p: T.Vector3) {
    return !this.physics.world.intersectionWithShape(
      new V(p.x, p.y + 0.87, p.z),
      new Q(),
      space,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      0xfffffff7,
      undefined,
      this.physics.primary.body,
    );
  }
  private room() {
    for (let i = 0; i <= 24; i++) {
      const d = 0.32 * Math.ceil(i / 8),
        a = (i * Math.PI) / 4;
      const offset = new V(Math.sin(a), 0, Math.cos(a)),
        q = this.feet.clone().addScaledVector(offset, d);
      const y = this.ground(q, 0.4);
      if (y === undefined || Math.abs(y - this.feet.y) > 0.35) continue;
      q.y = y;
      if (
        this.free(q) &&
        (!d ||
          this.physics.firstFixedHit(
            this.feet.clone().add(new V(0, 0.22, 0)),
            offset,
            d,
          ) === undefined)
      )
        return q;
    }
  }
  private align(base: number, rest: number, blend: number) {
    this.root.position.set(this.feet.x, base, this.feet.z);
    this.root.updateMatrixWorld(true);
    let lift = -Infinity;
    const p = new V();
    for (const [name, r] of supports) {
      p.setFromMatrixPosition(this.rig.get(name).matrixWorld);
      const floor = this.ground(p) ?? this.feet.y;
      lift = Math.max(lift, floor + r - p.y);
    }
    this.root.position.y += Math.max(rest, lift) * blend;
  }
  step(dt: number) {
    const sim = this.sim;
    if (!sim && this.rise < 0) return;
    this.rig.sway.position.setScalar(0);
    this.rig.sway.quaternion.identity();
    if (sim) {
      this.age += dt;
      const speed = sim.step(this.passive ? 0 : 1 - ease(this.age, 0.34, 0.7));
      const hip = sim.center(),
        floor = this.ground(hip);
      this.feet.set(hip.x, floor ?? hip.y - 0.85, hip.z);
      const pose = sim.sample();
      this.rig.nodes.forEach((n, i) =>
        n.quaternion
          .copy(this.start[i]!)
          .slerp(pose[i]!, ease(this.age, 0, 0.115)),
      );
      this.align(hip.y - this.rig.get("pelvis").position.y, 0, 1);
      this.calm =
        speed < 0.86 && floor !== undefined && hip.y - floor < 0.73
          ? this.calm + dt
          : 0;
      if (this.calm < 0.34 || this.age < 1.12) return;
      const target = this.room();
      if (!target) return;
      this.to.copy(target);
      this.from.copy(this.feet);
      this.resting = this.rig.capture();
      const q = this.rig.get("pelvis").getWorldQuaternion(new Q());
      const face = new V(0, 0, -1).applyQuaternion(q).y;
      this.side = Math.sign(new V(1, 0, 0).applyQuaternion(q).y);
      this.style =
        new V(0, 1, 0).applyQuaternion(q).y > 0.68
          ? "kneel"
          : Math.abs(face) < 0.49
            ? this.side > 0
              ? "left"
              : "right"
            : face > 0
              ? "back"
              : "front";
      const up = new V(0, 1, 0).applyQuaternion(q);
      // Preserve the heading of the supported torso as it rotates to vertical.
      const relative = up.applyQuaternion(
        this.root.quaternion.clone().invert(),
      );
      this.seated.setFromAxisAngle(
        new V(0, 1, 0),
        Math.atan2(relative.x, relative.z) +
          (this.style === "back" ? 0 : Math.PI),
      );
      if (this.style === "kneel") this.seated.identity();
      sim.dispose();
      this.sim = undefined;
      this.rise = 0;
      return;
    }
    if (!this.free(this.to)) {
      const target = this.room();
      if (!target) return;
      this.to.copy(target);
    }
    const t = (this.rise = Math.min(
      1,
      this.rise + dt / (this.style === "kneel" ? 1.06 : 1.94),
    ));
    const back = this.style === "back",
      side = this.style === "left" || this.style === "right";
    this.feet.lerpVectors(this.from, this.to, ease(t, 0, 0.48));
    this.rig.nodes.forEach((n, i) => {
      const k = n.name,
        s = k.endsWith("R") ? 1 : -1;
      let a = new Q(),
        b = new Q(),
        end = new Q();
      if (k === "pelvis") {
        a = this.seated
          .clone()
          .multiply(
            axis(
              back ? 0.4 : this.style === "kneel" ? -0.3 : -1.15,
              0,
              side ? this.side * 0.33 : 0,
            ),
          );
        b = this.seated.clone().multiply(axis(-0.68));
        end = this.seated.clone();
      }
      if (k.startsWith("hip")) {
        a = axis(back ? 1.49 : 0.8, 0, s * 0.2);
        b = axis(s === 1 ? 1.75 : 1.35, 0, s * 0.14);
      }
      if (k.startsWith("knee")) {
        a = axis(back ? -0.61 : -1.58);
        b = axis(s === 1 ? -1.78 : -2.06);
      }
      if (k.startsWith("foot")) b = axis(0.31);
      if (k.startsWith("shoulder")) {
        a = axis(back ? -0.68 : 1.13, 0, s * (side ? 0.61 : 0.32));
        b = axis(0.97, 0, s * 0.34);
        end = axis(0.04, 0, s * 0.13);
      }
      if (k.startsWith("elbow")) {
        a = axis(0.34);
        b = axis(0.45);
        end = axis(0.14);
      }
      if (k === "head" || k === "neck") a = axis(back ? -0.19 : 0.17);
      n.quaternion
        .copy(this.resting[i]!)
        .slerp(a, ease(t, 0, 0.4))
        .slerp(b, ease(t, 0.34, 0.67))
        .slerp(end, ease(t, 0.62, 1));
    });
    this.align(this.feet.y, -2, 1 - ease(t, 0.88, 1));
    // Plant palms on the support plane during prone and lateral push-offs.
    const weight = ease(t, 0.045, 0.29) * (1 - ease(t, 0.45, 0.66));
    if (!back && weight > 0) {
      const frame = this.root.quaternion.clone().multiply(this.seated);
      for (const s of [-1, 1]) {
        const suffix = s > 0 ? "R" : "L";
        const goal = new V(s * 0.32, 0, -0.53)
          .applyQuaternion(frame)
          .add(this.feet);
        goal.y = (this.ground(goal, 0.4) ?? this.feet.y) + 0.086;
        const pole = new V(s * 0.83, 0.1, 1).applyQuaternion(frame);
        solve(
          this.rig.get("shoulder" + suffix),
          this.rig.get("elbow" + suffix),
          this.rig.get("hand" + suffix),
          goal,
          pole,
          weight,
        );
      }
    }
    if (t === 1) {
      this.root.quaternion.multiply(this.seated);
      this.rig.get("pelvis").quaternion.identity();
      this.rise = -1;
    }
  }
}
