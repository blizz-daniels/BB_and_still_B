import * as T from "three";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { characterFootOffset } from "../../engine/physics/physics-world";
import { bonesOf } from "./articulation";
import { FullPose } from "../kalagun/cast/full-pose";
import type { Strike } from "./impact";
const V = T.Vector3;
const down = new V(0, -1, 0);
const ease = T.MathUtils.smoothstep;

// Knockdowns are authored clips. The motor stays suspended and only the
// grounded root moves, with a short swept displacement along the impact.
export class Balance {
  readonly rig;
  readonly feet = new V();
  private pose = new FullPose();
  private age = 0;
  private from = new V();
  private delta = new V();
  private fall = "Down";
  private rise = "RecoverForward";
  private duration = 0;
  private pause = 0;
  state: "standing" | "falling" | "grounded" | "recover" = "standing";
  get active() {
    return this.state !== "standing";
  }
  constructor(
    private physics: PhysicsWorld,
    readonly root: T.Group,
  ) {
    this.rig = bonesOf(root);
  }
  hit(h: Strike, v = new V()) {
    if (h.strength < 3.55) return false;
    if (this.active) return false;
    const d = new V(h.x, 0, h.z).normalize();
    const local = d
      .clone()
      .applyQuaternion(this.root.quaternion.clone().invert());
    const hard = h.strength >= 6;
    this.fall =
      Math.abs(local.x) > 0.74
        ? local.x < 0
          ? "KnockLeft"
          : "KnockRight"
        : local.z < 0
          ? "Down"
          : h.shot
            ? "ShotFall"
            : "FallForward";
    // The final posture of 214 is prone, 215 ends supine.
    this.rise =
      this.fall === "Down" || this.fall === "ShotFall"
        ? "RecoverForward"
        : "Rise";
    this.duration = this.fall.startsWith("Knock") ? 0.72 : hard ? 0.84 : 0.67;
    this.pause = hard ? 0.92 : 0.32;
    this.age = 0;
    this.from.copy(this.root.position);
    this.feet.copy(this.from);
    this.delta
      .copy(d)
      .multiplyScalar(Math.min(0.96, 0.11 * h.strength))
      .addScaledVector(v, 0.035)
      .clampLength(0, 1.06);
    // Reserve room for the head and shoulders. Shorten travel on a wall
    // hit instead of driving a second full-length slide into the surface.
    const obstruction = this.physics.firstFixedHit(
      this.from.clone().add(new V(0, 0.45, 0)),
      d,
      1.92,
    );
    if (obstruction !== undefined) {
      this.delta.clampLength(0, Math.max(0, obstruction - 0.78));
      if (obstruction < 0.74) {
        this.fall = local.x < 0 ? "KnockLeft" : "KnockRight";
        this.rise = "Rise";
      }
    }
    this.state = "falling";
    return true;
  }
  reset() {
    this.state = "standing";
    this.pose.restore();
    this.age = 0;
  }
  private drift(t: number) {
    const to = this.from.clone().addScaledVector(this.delta, ease(t, 0, 0.84));
    const p = to.clone().setY(this.feet.y + 0.62);
    const dy = this.physics.firstFixedHit(p, down, 1.05);
    if (dy === undefined || dy < 0.18) return;
    to.y = p.y - dy;
    const center = to.clone().add(new V(0, characterFootOffset + 0.03, 0));
    if (!this.physics.canPlaceCharacter(center, this.physics.primary)) return;
    const move = to.clone().sub(this.feet);
    if (
      move.length() > 0.02 &&
      this.physics.firstFixedHit(
        this.feet.clone().add(new V(0, 0.41, 0)),
        move.clone().normalize(),
        move.length(),
      ) !== undefined
    )
      return;
    this.root.position.copy(to);
    this.feet.copy(to);
  }
  step(dt: number) {
    if (!this.active) return;
    this.age += dt;
    this.pose.restore();
    const t = Math.min(1, this.age / this.duration);
    if (this.state === "falling") {
      this.drift(t);
      if (t >= 1) {
        this.age = 0;
        this.state = "grounded";
      }
    }
    if (this.state === "grounded" && this.age >= this.pause) {
      const center = this.feet
        .clone()
        .add(new V(0, characterFootOffset + 0.03, 0));
      if (this.physics.canPlaceCharacter(center, this.physics.primary)) {
        this.state = "recover";
        this.age = 0;
      }
    }
    if (this.state === "recover") {
      const f = this.age / (this.rise === "Rise" ? 1.27 : 1.52);
      if (f >= 1) {
        this.reset();
        return;
      }
      if (f < 0.17) this.pose.sample(this.root, this.fall, 1);
      const push = 0.27 * ease(f, 0, 0.33) + 0.73 * ease(f, 0.33, 1);
      this.pose.sample(this.root, this.rise, push, ease(f, 0, 0.17));
    } else {
      this.pose.sample(
        this.root,
        this.fall,
        this.state === "grounded"
          ? 1
          : 0.19 * ease(t, 0, 0.27) +
              0.57 * ease(t, 0.27, 0.69) +
              0.24 * ease(t, 0.69, 1),
        this.state === "grounded" ? 1 : ease(t, 0, 0.14),
      );
    }
  }
}

// Transform the incoming direction into local space before choosing the
// reaction. Keep weak contacts local and reserve full-body falls for Balance.
export function hitReaction(h: Strike, yaw: number) {
  const side = h.x * Math.cos(yaw) - h.z * Math.sin(yaw);
  const forward = -h.x * Math.sin(yaw) - h.z * Math.cos(yaw);
  if (h.strength > 2.15) return forward > 0.45 ? "Stagger" : "Brace";
  if (Math.abs(side) > 0.62) return side > 0 ? "FlinchLeft" : "Flinch";
  return forward < -0.45 ? "Recoil" : "Flinch";
}
