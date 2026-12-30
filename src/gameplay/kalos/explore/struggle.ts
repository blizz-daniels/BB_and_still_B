import { once, seconds } from "../../kalagun/cast/source-time";
import * as T from "three";
import type { Officer } from "./custody";
import { PoseLayer } from "./pose";
import { handsUp, Restraint } from "./restraint";
import { placePalm } from "./weapon-grip";

export type Effort = {
  taps: number;
  held: boolean;
  assist: boolean;
  visible?: boolean;
};
export type GrappleStage =
  "Lunge" | "Miss" | "Tackle" | "Struggle" | "Escape" | "Restrain" | "Surrender" | "Cuff";
const s = T.MathUtils.smoothstep;
const V = T.Vector3;
// RecoverForward reaches the driving foot at 2 seconds, then settles into
// a standing hold. Keep the rise at 1x and blend its last push into locomotion.
export const launchAt = 2;
const toppleAt = .13;
const fallenAt = toppleAt + .69 * seconds("Down");
const pursuitAt = fallenAt + 2.22;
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
  private cuffs?: Restraint;
  private copYaw = 0;
  private drive = 0;
  private contact = 0;
  readonly standing: boolean;
  private playerOffset = new V();
  private startYaw = 0;
  private officerStart = new V();
  private playerStart = new V();
  private paired = false;
  readonly yaw: number;
  private speed: number;
  touchedDown(dt: number) {
    const landing = this.stage === "Tackle" ? .89 : this.stage === "Escape" ? .65 : -1;
    return this.age >= landing && this.age - dt < landing;
  }
  get launch() {
    return this.stage === "Escape" && this.age >= launchAt && this.age < launchAt + .54;
  }
  get lift() {
    return this.stage === "Escape" ? s(this.age, 1.38, launchAt) : 0;
  }
  // The player can leave before the officer has found their feet.
  follow(dt: number) {
    this.age += dt;
    if (this.age >= pursuitAt) return false;
    this.officer.motor.prepareStep(dt, stopped);
    return true;
  }
  get held() {
    return this.stage !== "Lunge" && this.stage !== "Miss";
  }
  constructor(
    readonly officer: Officer,
    readonly player: T.Group,
    count: number,
    private raised?: number,
  ) {
    const p = officer.physics.probe.translation();
    this.effort = new Resistance(count);
    this.standing = raised !== undefined;
    if (this.standing) this.stage = "Surrender";
    this.direction.copy(p).sub(officer.pos).setY(0);
    this.speed = Math.min(6.2, Math.max(2.1, this.direction.length() * 3.5));
    this.direction.normalize();
    this.yaw = Math.atan2(-this.direction.x, -this.direction.z);
  }
  private enter(stage: GrappleStage) {
    this.age = 0;
    this.stage = stage;
  }
  dispose() {
    this.restore();
    this.cuffs?.dispose();
    this.cuffs = undefined;
  }
  restore() {
    this.cuffs?.hide();
    this.playerPose.restore();
    this.copPose.restore();
    if (this.paired) {
      this.player.rotation.y = this.startYaw;
      this.officer.actor.root.rotation.y = this.copYaw;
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
      this.drive += dt;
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
    const recoil = this.stage === "Escape" ? s(this.age, .08, .23) * (1 - s(this.age, .42, .75)) : 0;
    a.motor.prepareStep(dt, { jump:false, x:this.direction.z * 1.19 * recoil,
      z:-this.direction.x * 1.19 * recoil });
    if (this.stage === "Miss") return this.age >= 0.74 ? "Miss" : undefined;
    if (!valid || gap.length() > 1.46 || Math.abs(gap.y) > 0.48)
      return "Interrupted";
    if (this.stage !== "Struggle" || input?.visible !== false) this.contact += dt;
    if (this.stage === "Surrender") {
      if (this.age >= .48 && this.contact + this.raised! >= 1.16) this.enter("Cuff");
    } else if (this.stage === "Cuff" && this.age >= 1.36) return "Busted";
    else if (this.stage === "Tackle" && this.age >= seconds("Down")) this.enter("Struggle");
    else if (this.stage === "Struggle") {
      const result = this.effort.update(dt, input);
      if (result) this.enter(result);
    } else if (this.stage === "Escape" && this.age + 1e-7 >= launchAt) {
      this.age = Math.max(launchAt, this.age);
      return "Escape";
    }
    else if (this.stage === "Restrain" && this.age >= 1.36) return "Busted";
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
    this.startYaw = g.rotation.y;
    this.copYaw = a.rotation.y;
    this.playerStart.copy(g.position);
    this.officerStart.copy(a.position);
    this.paired = true;
    if (this.stage === "Escape" && t >= launchAt) {
      // Both motors are now independent. Never pull either actor back to
      // the position at which they were paired.
      if (t < launchAt + .41)
        player.body.sample(g, "RecoverForward", once("RecoverForward", t),
          1 - s(t, launchAt, launchAt + .41));
      this.topple(a, t);
      return;
    }
    const pin = this.stage === "Restrain" || this.stage === "Cuff";
    const close = pin ? s(t, 0, .86) : 0;
    const axis = new V(0, 1, 0);
    const align = (x: number, z: number, turn: number, w: number) => {
      const delta = new V(x, 0, z).applyAxisAngle(axis, this.yaw).add(g.position)
        .sub(a.position).setY(0).clampLength(0, 1.23);
      a.position.addScaledVector(delta, w);
      const gap = this.yaw + turn - a.rotation.y;
      a.rotation.y += Math.atan2(Math.sin(gap), Math.cos(gap)) * w;
    };
    let contact: number, driveAcross = 0;
    cop.arms(a);
    cop.save(a, ["handL", "handR", "lowerSpine"]);
    if (this.standing) {
      handsUp(g, player, this.contact + this.raised!);
      contact = s(this.contact, .14, .55);
      align(-.055, .65, -.08, s(this.contact, 0, .48));
      a.getObjectByName("chest")!.rotateX(-.18 * contact - .22 * close);
    } else {
      const lunging = this.stage === "Lunge";
      const fall = this.stage === "Tackle" ? once("Down", t) : lunging ? 0 : 1;
      const rising = this.stage === "Escape";
      const escape = rising ? once("RecoverForward", t) : 0;
      const plant = lunging ? s(t, 0, .18) : 1;
      const release = rising ? 1 - s(t, .08, .32) : 1;
      const press = s(fall, .1, .79) * release;
      const pulse = Math.sin(this.effort.elapsed * 9.4);
      const effort = this.effort.progress / 100;
      const fight = s(this.effort.elapsed, 0, .19) * (1 - close) * release;
      const wrench = rising ? s(t, 0, .16) * (1 - s(t, .16, .48)) : 0;
      const roll = fight * (.48 + pulse * .38 + effort * .36) + .88 * wrench;
      contact = plant * release;
      // Down rolls across the pursuing arm before settling onto the side.
      driveAcross = s(fall, 0, .17) * (1 - s(fall, .39, .61));
      if (!lunging) {
        // The last Down key and first RecoverForward key share a pose.
        // Keep it as the base for a live contest, never seek the get-up.
        if (rising) player.body.sample(g, "RecoverForward", escape);
        else player.body.sample(g, "Down", fall, s(fall, 0, .15));
        player.save(g, ["chest", "lowerSpine", "hipR", "kneeR"]);
        g.getObjectByName("lowerSpine")!.rotateY(.33 * roll);
        g.getObjectByName("chest")!.rotateZ(-.37 * roll);
        g.getObjectByName("hipR")!.rotateX(.61 * roll);
        g.getObjectByName("kneeR")!.rotateX(-.82 * roll);
        this.playerOffset.copy(this.direction).multiplyScalar(.14 * s(fall, 0, .62) * (rising ? 1 - s(t, .45, 1.85) : 1));
        g.position.add(this.playerOffset);
        g.position.y += .043 * roll;
        const gap = this.yaw - g.rotation.y;
        g.rotation.y += Math.atan2(Math.sin(gap), Math.cos(gap)) * s(fall, 0, .6) * (1 - this.lift);
        align(-.37, -.14, -.89, s(fall, 0, .7) * (rising ? 1 - s(t, .13, .79) : 1));
      }
      a.position.add(new V(.145, -.07, -.16).applyAxisAngle(axis, this.yaw).multiplyScalar(driveAcross));
      cop.body.sample(a, "Shove", once("Shove", this.drive + this.contact, .11),
        plant * (1 - s(fall, .24, .82)));
      cop.body.sample(a, "LowReady", once("LowReady", this.contact, .32),
        s(fall, .12, .78) * (1 - s(escape, .03, .26)));
      if (rising) {
        this.topple(a, t);
        // Roll the upper arm free and press against the patrol's near
        // shoulder before the officer loses balance. Release before landing.
        if (wrench > 0) {
          player.arms(g);
          player.save(g, ["handR"]);
          const shoulder = a.getObjectByName("shoulderR")!.getWorldPosition(new V());
          placePalm(g, "R", shoulder, wrench);
        }
      }
      const leap = lunging ? s(t, .06, .25) : 1 - s(fall, 0, .65);
      if (leap > 0) {
        a.position.y += .10 * leap;
        cop.save(a, ["hipR", "kneeR", "hipL", "kneeL"]);
        a.getObjectByName("hipR")!.rotateX(.63 * leap);
        a.getObjectByName("kneeR")!.rotateX(-.96 * leap);
        a.getObjectByName("hipL")!.rotateX(-.34 * leap);
        a.getObjectByName("kneeL")!.rotateX(-.38 * leap);
      }
      a.getObjectByName("lowerSpine")!.rotateX(-.46 * press);
      a.getObjectByName("chest")!.rotateX(-.52 * contact - .16 * press + .21 * roll);
    }
    if (pin) (this.cuffs ??= new Restraint(g)).apply(g, player, this.standing, t);
    for (const side of ["R", "L"] as const) {
      if (contact <= 0) break;
      const grip = g.getObjectByName("shoulder" + side)!.getWorldPosition(new V());
      const wrist = g.getObjectByName("hand" + side)!.getWorldPosition(new V());
      // Near shoulder and upper back support the weight before the wrists
      // are brought within reach, one after the other.
      if (!this.standing && side === "L")
        grip.lerp(g.getObjectByName("shoulderR")!.getWorldPosition(new V()), .52);
      if (side === "L" && driveAcross > 0)
        grip.lerp(g.getObjectByName("lowerSpine")!.getWorldPosition(new V()), .82 * driveAcross);
      const back = this.standing ? new V(0, .01, .065) : new V(-.065, .055, .015 + .07 * driveAcross);
      grip.add(back.applyAxisAngle(axis, this.yaw));
      const delay = side === "R" ? 0 : .27;
      if (pin) grip.lerp(wrist, s(t, delay + .19, delay + .77));
      placePalm(a, side, grip, contact);
    }
  }
  private topple(a: T.Group, t: number) {
    // Enter the mirrored side fall at crouch height, keeping the officer
    // on the opposite side of the player. The touching end keys match.
    const turn = s(t, .09, .59) * (1 - s(t, fallenAt + 1.68, pursuitAt));
    const gap = this.yaw + .82 - a.rotation.y;
    a.rotation.y += Math.atan2(Math.sin(gap), Math.cos(gap)) * turn;
    if (t < fallenAt) {
      this.copPose.body.sample(a, "Down", once("Down", t - toppleAt, .31),
        s(t, toppleAt, .43), true);
    } else {
      this.copPose.body.sample(a, "RecoverForward", once("RecoverForward", t - fallenAt),
        1 - s(t, pursuitAt - .37, pursuitAt), true);
    }
  }
}
