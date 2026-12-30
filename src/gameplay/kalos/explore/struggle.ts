import { once, seconds } from "../../kalagun/cast/source-time";
import * as T from "three";
import type { Officer } from "./custody";
import { PoseLayer, reach } from "./pose";

export type Effort = {
  taps: number;
  held: boolean;
  assist: boolean;
  visible?: boolean;
};
export type GrappleStage =
  "Lunge" | "Miss" | "Tackle" | "Struggle" | "Escape" | "Restrain";
const s = T.MathUtils.smoothstep;
const V = T.Vector3;
const stopped = { x: 0, z: 0, jump: false };

// All contest time is simulation time. A press on the last tick wins ties.
export class Resistance {
  elapsed = 0;
  progress = 0;
  idle = 0;
  readonly points: number;
  constructor(catches: number) {
    this.points = Math.max(8, 10 - catches);
  }
  update(dt: number, input?: Effort) {
    if (input?.visible === false) return;
    const gain = input?.assist ? (input.held ? dt * 5 : 0) : (input?.taps ?? 0);
    const before = this.idle;
    this.elapsed += dt;
    this.idle = gain > 0 ? 0 : this.idle + dt;
    const drain = Math.max(0, this.idle - Math.max(before, 0.45));
    this.progress = T.MathUtils.clamp(
      this.progress + this.points * gain - 12 * drain,
      0,
      100,
    );
    if (this.progress >= 100 - 1e-7) return "Escape";
    if (this.elapsed >= 3 - 1e-7) return "Restrain";
  }
}

// One shared timeline, two independent rigs. Motors retain their collision
// shapes. Small offsets close the last gap during the hand/shoulder contact.
export class PursuitHold {
  stage: GrappleStage = "Lunge";
  readonly effort: Resistance;
  private playerPose = new PoseLayer();
  private copPose = new PoseLayer();
  private age = 0;
  private direction = new V();
  private officerOffset = new V();
  private playerOffset = new V();
  private startYaw = 0;
  private officerStart = new V();
  private playerStart = new V();
  private paired = false;
  readonly yaw: number;
  private speed: number;
  get held() {
    return this.stage !== "Lunge" && this.stage !== "Miss";
  }
  constructor(
    readonly officer: Officer,
    readonly player: T.Group,
    count: number,
  ) {
    const p = officer.physics.probe.translation();
    this.effort = new Resistance(count);
    this.direction.copy(p).sub(officer.pos).setY(0);
    this.speed = Math.min(6.2, Math.max(2.1, this.direction.length() * 3.5));
    this.direction.normalize();
    this.yaw = Math.atan2(-this.direction.x, -this.direction.z);
  }
  private enter(stage: GrappleStage) {
    this.age = 0;
    this.stage = stage;
  }
  restore() {
    this.playerPose.restore();
    this.copPose.restore();
    if (this.paired) {
      this.player.rotation.y = this.startYaw;
      this.player.position.copy(this.playerStart);
      this.officer.actor.root.position.copy(this.officerStart);
      this.paired = false;
    }
  }
  step(dt: number, valid: boolean, input?: Effort) {
    const a = this.officer,
      p = a.physics.probe.translation(),
      q = a.pos;
    this.age += dt;
    const gap = new V().copy(p).sub(q);
    if (this.stage === "Lunge") {
      a.yaw +=
        Math.atan2(Math.sin(this.yaw - a.yaw), Math.cos(this.yaw - a.yaw)) *
        Math.min(1, dt * 20);
      a.speed = this.speed;
      const vel = this.direction.clone().multiplyScalar(this.speed);
      a.motor.prepareStep(dt, { ...stopped, x: vel.x, z: vel.z });
      if (!valid || !a.physics.primary.isGrounded || Math.abs(gap.y) > 0.43) {
        this.enter("Miss");
      } else if (this.age >= 0.24) {
        // A sidestep can beat the committed line even if both capsules touch.
        const toward = gap.clone().setY(0).normalize().dot(this.direction);
        if (gap.length() <= 1.06 && toward > 0.48 && a.motor.isGrounded) {
          this.enter("Tackle");
          a.speed = 0;
        } else if (this.age >= 0.34) this.enter("Miss");
      }
      return;
    }
    a.speed = 0;
    a.motor.prepareStep(dt, stopped);
    if (this.stage === "Miss") return this.age >= 0.74 ? "Miss" : undefined;
    if (!valid || gap.length() > 1.46 || Math.abs(gap.y) > 0.48)
      return "Interrupted";
    if (this.stage === "Tackle" && this.age >= seconds("Down")) this.enter("Struggle");
    else if (this.stage === "Struggle") {
      const result = this.effort.update(dt, input);
      if (result) this.enter(result);
    } else if (this.stage === "Escape" && this.age >= seconds("RecoverForward")) return "Escape";
    else if (this.stage === "Restrain" && this.age >= 0.82) return "Busted";
  }
  draw() {
    const g = this.player,
      a = this.officer.actor.root,
      t = this.age;
    const cop = this.copPose,
      player = this.playerPose;
    if (this.stage === "Miss") {
      cop.body.sample(
        a,
        "Stagger",
        once("Stagger",t),
        1 - s(t, 0.49, 0.74),
      );
      return;
    }
    const lunging = this.stage === "Lunge";
    const fall =
      this.stage === "Tackle" ? once("Down",t) : lunging ? 0 : 1;
    const escape = this.stage === "Escape" ? once("RecoverForward", t) : 0;
    const pin = this.stage === "Restrain" ? s(t, 0, 0.71) : 0;
    const effort = (this.effort.progress / 100) * (1 - pin);
    const pulse = Math.sin(this.effort.elapsed * 11.7) * 0.5 + 0.5;
    const plant = lunging ? s(t, 0, 0.14) : 1;
    const release = 1 - s(escape, 0.04, 0.42);
    const press = s(fall, 0.06, 0.93) * release;
    this.startYaw = g.rotation.y;
    this.playerStart.copy(g.position);
    this.officerStart.copy(a.position);
    this.paired = true;
    if (!lunging) {
      const down = fall;
      const rise = (0.055 + 0.08 * pulse + 0.17 * effort) * (1 - pin);
      player.body.sample(
        g,
        "Down",
        down,
        s(fall, 0, 0.18) * (1 - s(escape, 0.8, 1)),
      );
      if (fall > 0.85)
        player.body.sample(
          g,
          "RecoverForward",
          this.stage === "Escape" ? escape : rise,
          s(fall, 0.85, 1) * (1 - s(escape, 0.82, 1)),
        );
      const chest = g.getObjectByName("chest")!;
      chest.rotateZ(0.14 * (pulse - 0.5) * press * (1 - pin));
      this.playerOffset
        .copy(this.direction)
        .multiplyScalar(0.14 * s(fall, 0, 0.62) * (1 - escape));
      g.position.add(this.playerOffset);
      // Turn into the fall gradually, including catches from the flank.
      const gap = this.yaw - g.rotation.y;
      g.rotation.y +=
        Math.atan2(Math.sin(gap), Math.cos(gap)) *
        s(fall, 0, 0.6) *
        (1 - escape);
      const anchor = new V(-0.28, 0, 0.14)
        .applyAxisAngle(new V(0, 1, 0), this.yaw)
        .add(g.position);
      this.officerOffset
        .copy(anchor)
        .sub(a.position)
        .setY(0)
        .clampLength(0, 0.87);
      a.position.addScaledVector(
        this.officerOffset,
        s(fall, 0, 0.76) * (1 - escape),
      );
    }
    cop.body.sample(
      a,
      "Shove",
      once("Shove", lunging ? t : t + 0.24, 0.11),
      plant * (1 - s(fall, 0.24, 0.82)),
    );
    cop.body.sample(
      a,
      "LowReady",
      once("LowReady",t,0.32),
      s(fall, 0.12, 0.8) * (1 - s(escape, 0.22, 0.96)),
    );
    if (escape > 0)
      cop.body.sample(
        a,
        "Stagger",
        once("Stagger",t),
        s(escape, 0, 0.27) * (1 - s(escape, 0.76, 1)),
      );
    // The drive starts with one planted foot. Tuck the other leg through
    // contact, then let LowReady absorb the landing. Never lift the capsule.
    const leap = lunging ? s(t, 0.06, 0.25) : 1 - s(fall, 0, 0.65);
    if (leap > 0) {
      a.position.y += 0.16 * leap;
      cop.save(a, ["hipR", "kneeR", "hipL", "kneeL"]);
      a.getObjectByName("hipR")!.rotateX(0.63 * leap);
      a.getObjectByName("kneeR")!.rotateX(-0.96 * leap);
      a.getObjectByName("hipL")!.rotateX(-0.34 * leap);
      a.getObjectByName("kneeL")!.rotateX(-0.38 * leap);
    }
    cop.arms(a);
    a.getObjectByName("chest")!.rotateX(
      -0.42 * plant * release - 0.25 * press + 0.13 * effort,
    );
    for (const side of ["L", "R"]) {
      const hand = g.getObjectByName("hand" + side)!;
      const shoulder = g.getObjectByName("shoulder" + side)!;
      if (pin > 0) {
        const target = g.localToWorld(
          new V(side === "L" ? -0.09 : 0.09, 0.45, 0.02),
        );
        reach(g, side, target, pin * 0.92);
      }
      const grip = shoulder
        .getWorldPosition(new V())
        .lerp(hand.getWorldPosition(new V()), pin * 0.85);
      reach(a, side, grip, plant * release);
    }
  }
}
