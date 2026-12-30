import { once, seconds, interval } from "../../kalagun/cast/source-time";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {
  type PhysicsWorld,
  type CharacterMotor,
  characterFootOffset as feet,
} from "../../../engine/physics/physics-world";
import { parkour, crossingSeconds, crossingPhase, join, runOut } from "./parkour";
import { mixamoActive } from "../../kalagun/cast/kalos-rig";
import { PoseLayer, reach } from "./pose";
const V = T.Vector3,
  down = new V(0, -1, 0),
  smooth = T.MathUtils.smoothstep;
type Kind =
  | "Step over"
  | "Speed vault"
  | "Fence climb"
  | "Mantle"
  | "Slide"
  | "Roll";
export type Route = {
  kind: Kind;
  from: T.Vector3;
  to: T.Vector3;
  edge: T.Vector3;
  dir: T.Vector3;
  time: number;
  peak: number;
  duration: number;
  runUp?:number;
  stopping?:boolean;
};
export class Traversal {
  reggie = false;
  route?: Route;
  private recovery?: { time: number; weight: number; stopping: boolean };
  layer = new PoseLayer();
  stamina = 1;
  cooldown = 0;
  scan = 0;
  hint = "";
  constructor(
    readonly physics: PhysicsWorld,
    readonly motor: CharacterMotor = physics.primary,
  ) {}
  get active() {
    return !!this.route;
  }
  get label() {
    return this.route?.kind;
  }
  reset() {
    this.layer.restore();
    this.recovery = undefined;
    if (this.route) this.motor.suspend(false);
    this.route = undefined;
    this.cooldown = 0;
    this.stamina = 1;
  }
  dropETA() {
    if (!mixamoActive || this.active || this.motor.isGrounded) return;
    const pos = new V().copy(this.motor.body.translation());
    const floor = this.hit(pos,down,feet+8);
    return floor ? this.motor.fallTime(floor.timeOfImpact-feet) : Infinity;
  }
  gap(yaw: number, speed: number) {
    if (speed < 3 || !this.motor.isGrounded || this.active || this.cooldown > 0)
      return false;
    const p = new V().copy(this.motor.body.translation()),
      d = new V(-Math.sin(yaw), 0, -Math.cos(yaw));
    const span = speed * 0.63,
      end = p.clone().addScaledVector(d, span);
    if (
      this.hit(p.clone().addScaledVector(d, 0.87), down, feet + 0.66) ||
      this.hit(p, d, span)
    )
      return false;
    const ground = this.hit(end, down, feet + 0.46);
    if (
      !ground ||
      !this.walkable(ground) ||
      ground.normal.y < 0.8 ||
      ground.timeOfImpact < 0.56
    )
      return false;
    end.y += feet + 0.03 - ground.timeOfImpact;
    if (!this.physics.canPlaceCharacter(end, this.motor)) return false;
    this.cooldown = 0.72;
    return true;
  }
  private walkable(hit: R.RayColliderIntersection) {
    const policy = hit.collider.parent()?.userData as
      | Partial<import("../collision").StreetBox>
      | undefined;
    return policy?.version !== 1 || policy.walkable !== false;
  }
  private hit(o: T.Vector3, d: T.Vector3, l: number) {
    return this.physics.world.castRayAndGetNormal(
      new R.Ray(o, d),
      l,
      true,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      this.motor.body,
    );
  }
  plan(yaw: number, speed: number, roll = false): Route | undefined {
    const from = new V().copy(this.motor.body.translation()),
      dir = new V(-Math.sin(yaw), 0, -Math.cos(yaw)),
      at = (d: number, h: number) =>
        from
          .clone()
          .addScaledVector(dir, d)
          .setY(from.y - feet + h);
    const reach = T.MathUtils.clamp(1.04 + speed * 0.105, 1.04, 1.58);
    const feel = (h: number) => this.hit(at(0, h), dir, reach);
    // Open rails, bumper-height lips, solid walls and overhead beams.
    const low = [feel(0.34), feel(0.64), feel(0.91), feel(1.06)]
        .filter((h) => h !== null)
        .sort((a, b) => a.timeOfImpact - b.timeOfImpact)[0],
      high = feel(1.48) ?? feel(1.87);
    if (!low && !high && !roll) return;
    const landing = (d: number, ceiling: number) => {
      const v = at(d, ceiling),
        floor = this.hit(v, down, ceiling + 1.1);
      if (
        !floor ||
        !this.walkable(floor) ||
        floor.normal.y < 0.78 ||
        floor.timeOfImpact < 0.05
      )
        return;
      v.y += feet + 0.025 - floor.timeOfImpact;
      if (this.physics.canPlaceCharacter(v, this.motor)) return v;
    };
    if (roll || (!low && high)) {
      if (speed < 2.2 || low) return;
      const d = roll ? 2.25 : 2.7,
        to = landing(d, 1.1);
      if (!to || Math.abs(to.y - from.y) > 0.2) return;
      for (const h of [0.22, 0.69, 0.89])
        for (const r of [-0.23, 0.23]) {
          const p = at(0, h);
          p.x -= r * dir.z;
          p.z += r * dir.x;
          if (this.hit(p, dir, d + 0.18)) return;
        }
      return {
        kind: roll ? "Roll" : "Slide",
        from,
        to,
        edge: from.clone(),
        dir,
        time: 0,
        peak: from.y,
        duration: mixamoActive ? crossingSeconds(roll ? "Roll" : "Slide", this.reggie)
          : roll ? seconds(this.reggie ? "RollLeft" : "RollRight") : 1.08,
      };
    }
    if (
      !low ||
      Math.abs(low.normal.y) > 0.45 ||
      low.normal.x * dir.x + low.normal.z * dir.z > -0.63
    )
      return;
    const body = low.collider.parent();
    const policy = body?.userData as
      | Partial<import("../collision").StreetBox>
      | undefined;
    if (policy?.version === 1 && !policy.vaultable && !policy.climbable) return;
    if (body?.isDynamic() && new V().copy(body.linvel()).length() > 0.4) return;
    const d = low.timeOfImpact,
      edge = at(d + 0.018, 2.64),
      cap = this.hit(edge, down, 2.36);
    if (
      cap?.collider.handle !== low.collider.handle ||
      !cap ||
      cap.normal.y < 0.75 ||
      cap.timeOfImpact < 0.18
    )
      return;
    edge.y -= cap.timeOfImpact;
    const height = edge.y - from.y + feet;
    if (height < 0.35 || height > 2.38 || this.stamina < height * 0.09) return;
    if (
      policy?.version === 1 &&
      !(height > 1.23 ? policy.climbable : policy.vaultable)
    )
      return;
    let to: T.Vector3 | undefined;
    let additional = 0;
    for (let depth = 0.66; depth <= 2.75; depth += 0.19) {
      const far = landing(d + depth, height + 0.28);
      if (far && far.y < from.y + 0.3) {
        to = far;
        // The standing capsule clears before the trailing shoe does.
        // Prefer another 38 cm of contiguous landing when available.
        if (++additional >= 3) break;
      } else if (to) break;
    }
    const onTop = !to;
    to ??= landing(d + 0.55, height + 0.28);
    if (!to || (onTop && Math.abs(to.y - from.y - height) > 0.15)) return;
    // Sample the raised capsule across the span, including both shoulders.
    const peak = edge.y + feet + 0.095,
      span = Math.hypot(from.x - to.x, from.z - to.z);
    for (let i = 0; i <= Math.ceil(span / 0.19); i++) {
      const p = at(Math.min(span, i * 0.19), height + feet + 0.095);
      if (!this.physics.canPlaceCharacter(p, this.motor)) return;
    }
    const kind =
      onTop && height > 1.23
        ? "Mantle"
        : height > 1.23
          ? "Fence climb"
          : height < 0.68
            ? "Step over"
            : "Speed vault";
    return {
      from,
      to,
      dir,
      kind,
      edge,
      peak,
      time: 0,
      runUp:smooth(speed,.5,3.75),
      duration: mixamoActive ? crossingSeconds(kind) : Math.max(
        0.52,
        0.51 + height * 0.46 + span * 0.066 - Math.min(speed,5) * 0.044,
      ),
    };
  }
  start(p: Route) {
    this.recovery = undefined;
    this.route = p;
    this.motor.suspend(true);
    this.hint = "";
    this.stamina -= 0.09 + Math.max(0, p.peak - p.from.y) * 0.055;
  }
  tick(
    dt: number,
    yaw: number,
    speed: number,
    jump: boolean,
    auto = false,
    roll = false,
    wantsMotion = speed > .3,
  ) {
    if (this.recovery) {
      const r = this.recovery;
      r.time += dt;
      // On release the last measured speed still belongs to the
      // constrained route. Allow the motor to accelerate from contact.
      if (r.time > interval("RunLanding",0,22) && (r.stopping === wantsMotion || !this.motor.isGrounded))
        r.weight = Math.max(0,r.weight-dt*6);
      if (r.weight<=0 || r.time>=seconds(r.stopping ? "StandLanding" : "RunLanding")) this.recovery = undefined;
    }
    this.cooldown -= dt;
    this.scan -= dt;
    let p = this.route;
    if (!p) {
      this.stamina = Math.min(1, this.stamina + 0.095 * dt);
      if (!this.motor.isGrounded || this.cooldown > 0) {
        this.hint = "";
        return false;
      }
      if (!jump && !roll && (!auto || this.scan > 0)) return false;
      this.scan = auto ? 0.14 : 0.19;
      const next = this.plan(yaw, speed, roll);
      this.hint = next?.kind ?? "";
      if (
        !next ||
        (!jump && !auto && !roll) ||
        (auto && next.peak - next.from.y > 1.96)
      )
        return false;
      p = next;
      this.start(p);
    }
    // Both finishes start at the same apex. Pick once before the first
    // landing sample, so changing input can never rewind the descent.
    if (mixamoActive && (p.kind==="Fence climb" || p.kind==="Speed vault") &&
        p.time<join(p.kind)) p.stopping = !wantsMotion;
    p.time += dt;
    const t = mixamoActive ? crossingPhase(p) : Math.min(1,p.time/p.duration);
    const q = p.from.clone();
    if (["Slide", "Roll"].includes(p.kind)) {
      // Retain forward momentum on entry and exit. The roll travels
      // fastest over the shoulder, while the slide loses speed gradually.
      const u = p.kind === "Roll" ? 0.64*t + 0.36*smooth(t,0.18,0.74)
        : t + 0.15*t*(1-t);
      q.lerp(p.to, u);
    }
    else {
      const wall = p.kind === "Mantle" || p.kind === "Fence climb";
      // Clamp the approach to the remaining distance. An actor starting
      // close to the wall must never walk backwards to a fixed run-up.
      const distance = Math.max(0,p.edge.clone().sub(p.from).dot(p.dir));
      const buffer = !mixamoActive ? .46 : p.kind==="Speed vault" ? .685 : .56;
      const approach = Math.max(0,distance - (wall ? .50 : buffer));
      const span = p.to.clone().sub(p.from).dot(p.dir);
      const advance = approach * smooth(t,0,wall ? 0.26 : 0.24)
        + (span-approach)*smooth(t,wall ? 0.50 : 0.22,wall ? (p.kind === "Mantle" ? 0.94 : 0.85) : 0.86);
      // Reserve some of the landing pad for the advancing contact foot.
      // Keep the trailing ankle beyond the rail during that last step.
      const follow = mixamoActive && p.kind!=="Mantle" ? Math.min(.24,span*.12) : 0;
      const finish = smooth(t,wall ? .5 : .22,.86);
      q.addScaledVector(p.dir,advance+follow*(smooth(t,.71,1)-finish));
      const hangY = Math.max(p.from.y, p.edge.y + feet - 1.64);
      q.y = wall ? T.MathUtils.lerp(p.from.y,hangY,smooth(t,0,0.23)) : p.from.y;
      q.y = T.MathUtils.lerp(q.y,p.peak,smooth(t,wall ? 0.23 : 0,wall ? 0.54 : 0.34));
      q.y = T.MathUtils.lerp(q.y,p.to.y,smooth(t,wall ? 0.82 : 0.73,1));
    }
    // Recheck the occupied volume each fixed tick. Slides and rolls deliberately
    // pass under low beams, so use a compact body until the standing landing.
    const low = (p.kind === "Roll" || p.kind === "Slide") && t < 1;
    const clear = (at: T.Vector3) =>
      this.physics.canPlaceCharacter(at, this.motor);
    const blocked = low
      ? this.physics.world.intersectionWithShape(
          q.clone().setY(q.y - feet + 0.49),
          new T.Quaternion(),
          new R.Capsule(0.17, 0.28),
          R.QueryFilterFlags.EXCLUDE_SENSORS,
          undefined,
          undefined,
          this.motor.body,
        )
      : !clear(q);
    const support = this.hit(p.to, down, feet + 0.15);
    if (
      blocked ||
      !clear(p.to) ||
      !support ||
      !this.walkable(support) ||
      support.normal.y < 0.78
    ) {
      const previous = new V().copy(this.motor.body.translation());
      // If both endpoints are blocked, try short lateral escapes before
      // waiting in place. Never reactivate inside an occupied capsule.
      let safe = [previous, p.from].find(clear);
      if (!safe) {
        const sideways = new V(-p.dir.z, 0, p.dir.x);
        for (const sign of [-1, 1]) {
          const test = previous.clone().addScaledVector(sideways, sign * 0.65);
          if (
            clear(test) &&
            !this.hit(previous, sideways.clone().multiplyScalar(sign), 0.65)
          ) {
            safe = test;
            break;
          }
        }
      }
      if (safe) {
        this.motor.move(safe);
        this.motor.suspend(false);
        this.route = undefined;
        this.cooldown = 0.35;
      } else {
        p.time = Math.max(0, p.time - dt);
      }
      this.hint = "Path blocked";
      return true;
    }
    this.motor.move(q);
    if (t >= 1) {
      if (mixamoActive && (p.kind==="Fence climb" || p.kind==="Speed vault"))
        this.recovery = {time:interval("RunLanding",0,16)+p.time-p.duration,weight:1,stopping:!!p.stopping};
      this.route = undefined;
      this.motor.suspend(false);
      this.cooldown = 0.2;
    }
    return true;
  }
  draw(g: T.Group) {
    const p = this.route;
    if (!p) {
      if (this.recovery) runOut(g,this.layer,this.recovery.time,this.recovery.weight,this.recovery.stopping);
      return;
    }
    const t = p.time / p.duration,
      w = smooth(t, 0, 0.22) * (1 - smooth(t, 0.79, 1)),
      roll = p.kind === "Roll",
      slide = p.kind === "Slide";
    const pose = this.layer.body;
    g.rotation.set(0, Math.atan2(-p.dir.x, -p.dir.z), 0, "YXZ");
    if (mixamoActive) {
      parkour(g, p, this.layer);
      return;
    }
    if (roll || slide) {
      if (roll) pose.sample(g, g.userData.assetId === "CHR-REGGIE-001" ? "RollLeft" : "RollRight", t, w);
      else pose.sample(g, "LowReady", once("LowReady",p.time,0.35), w);
      return;
    }
    const tall = p.kind === "Mantle" || p.kind === "Fence climb";
    const small = p.kind === "Step over";
    const fast=p.runUp??0;
    if(small){
      // Drive a single knee up and let the trailing foot clear the lip.
      pose.sample(g,"ClearEdge",once("ClearEdge",p.time,.07),w*(.62+.22*fast));
      const knee=w*Math.sin(Math.PI*t);
      g.getObjectByName("chest")!.rotateX(-.12*knee);
      g.getObjectByName("shoulderL")!.rotateX(.37*knee);
      g.getObjectByName("shoulderR")!.rotateX(-.37*knee);
      return;
    }
    const rise = tall ? 0.24 : 0.22-.10*fast;
    if (t < rise + 0.09) pose.sample(g, "TakeEdge", once("TakeEdge",p.time), w);
    if (t > rise) {
      const phase=(t-rise)/(1-rise);
      const weight=w*smooth(t,rise,rise+.09);
      if(tall){
        pose.sample(g,"Ascend",once("Ascend",p.time-rise*p.duration),weight);
        pose.sample(g,"ClearEdge",once("ClearEdge",p.time-(rise+(1-rise)*.55)*p.duration,.45),weight*smooth(phase,.55,.77));
      } else {
        pose.sample(g,"ClearEdge",once("ClearEdge",p.time-rise*p.duration),weight);
        g.getObjectByName("chest")!.rotateZ(.34*fast*w);
        g.getObjectByName("hipL")!.rotateZ(-.38*fast*w);
        g.getObjectByName("shoulderL")!.rotateZ(-.72*fast*w);
      }
    }
    // Root travel belongs to the measured capsule route. Only hands go
    // to the actual edge and release before the feet swing past the lip.
    const contact = smooth(t, 0.08, 0.22) *
        (1 - smooth(t, tall ? 0.46 : 0.31, tall ? 0.62 : 0.5));
    if (contact > 0) {
      this.layer.arms(g);
      for (const [i, side] of ["L", "R"].entries()) {
        const hand = p.edge
          .clone()
          .addScaledVector(new V(-p.dir.z, 0, p.dir.x), i ? 0.24 : -0.24);
        reach(g, side, hand, contact*(tall||i?1:1-fast));
      }
    }
  }
}
