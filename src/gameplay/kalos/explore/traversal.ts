import { accent } from "../../kalagun/cast/layers";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import {
  type PhysicsWorld,
  type CharacterMotor,
  characterFootOffset as feet,
} from "../../../engine/physics/physics-world";
import { PoseLayer, reach } from "./pose";
const V = T.Vector3,
  down = new V(0, -1, 0),
  smooth = T.MathUtils.smoothstep;
type Kind =
  | "Step over"
  | "Speed vault"
  | "Fence climb"
  | "Ledge grab"
  | "Slide"
  | "Roll"
  | "Pull up"
  | "Drop";
type Route = {
  kind: Kind;
  from: T.Vector3;
  to: T.Vector3;
  edge: T.Vector3;
  dir: T.Vector3;
  time: number;
  peak: number;
  duration: number;
};
export class Traversal {
  route?: Route;
  layer = new PoseLayer();
  stamina = 1;
  hanging = false;
  private hangTime = 0;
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
    return this.hanging ? "Hang" : this.route?.kind;
  }
  reset() {
    this.layer.restore();
    if (this.route) this.motor.suspend(false);
    this.route = undefined;
    this.hanging = false;
    this.cooldown = 0;
    this.stamina = 1;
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
    if (!ground || !this.walkable(ground) || ground.normal.y < 0.8 || ground.timeOfImpact < 0.56)
      return false;
    end.y += feet + 0.03 - ground.timeOfImpact;
    if (!this.physics.canPlaceCharacter(end, this.motor)) return false;
    this.cooldown = 0.72;
    return true;
  }
  private walkable(hit: R.RayColliderIntersection) {
    const policy = hit.collider.parent()?.userData as Partial<import("../collision").StreetBox> | undefined;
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
    const feel = (h: number) => this.hit(at(0, h), dir, 1.32);
    const low = feel(0.39),
      high = feel(1.48);
    if (!low && !high && !roll) return;
    const landing = (d: number, ceiling: number) => {
      const v = at(d, ceiling),
        floor = this.hit(v, down, ceiling + 1.1);
      if (!floor || !this.walkable(floor) || floor.normal.y < 0.78 || floor.timeOfImpact < 0.05) return;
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
        duration: roll ? 0.72 : 0.83,
      };
    }
    if (
      !low ||
      Math.abs(low.normal.y) > 0.45 ||
      low.normal.x * dir.x + low.normal.z * dir.z > -0.63
    )
      return;
    const body = low.collider.parent();
    const policy = body?.userData as Partial<import("../collision").StreetBox> | undefined;
    if (policy?.version === 1 && !policy.vaultable && !policy.climbable) return;
    if (body?.isDynamic() && new V().copy(body.linvel()).length() > 0.4) return;
    const d = low.timeOfImpact,
      edge = at(d + 0.065, 2.64),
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
    if (policy?.version === 1 && !(height > 1.23 ? policy.climbable : policy.vaultable)) return;
    let to: T.Vector3 | undefined;
    for (let depth = 0.66; depth <= 2.75; depth += 0.19) {
      const far = landing(d + depth, height + 0.28);
      if (far && far.y < from.y + 0.3) {
        to = far;
        break;
      }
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
      onTop && height > 1.38
        ? "Ledge grab"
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
      duration: Math.max(
        0.58,
        0.48 + height * 0.46 + span * 0.066 - speed * 0.038,
      ),
    };
  }
  start(p: Route) {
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
    side = 0,
    drop = false,
    auto = false,
    roll = false,
  ) {
    this.cooldown -= dt;
    this.scan -= dt;
    let p = this.route;
    if (!p) {
      this.stamina = Math.min(1, this.stamina + 0.095 * dt);
      if (!this.motor.isGrounded || this.cooldown > 0) {
        this.hint = "";
        return false;
      }
      if (!jump && !roll && this.scan > 0) return false;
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
    p.time += dt;
    if (this.hanging) {
      this.hangTime += dt;
      this.stamina -= dt * 0.055;
      if (drop || this.stamina < 0.03) {
        p.kind = "Drop";
        p.to = p.from.clone();
        p.from.copy(this.motor.body.translation());
        p.duration = 0.38;
        p.time = 0;
        this.hanging = false;
      } else if (jump || auto) {
        p.kind = "Pull up";
        this.hanging = false;
      } else {
        if (Math.abs(side) > 0.1) {
          const delta = new V(-p.dir.z, 0, p.dir.x).multiplyScalar(
            dt * side * 1.12,
          );
          const check = p.edge.clone().add(delta);
          check.y += 0.25;
          const next = this.hit(check, down, 0.35);
          if (
            next &&
            Math.abs(next.timeOfImpact - 0.25) < 0.04 &&
            [p.from, p.to, new V().copy(this.motor.body.translation())].every(
              (v) =>
                this.physics.canPlaceCharacter(
                  v.clone().add(delta),
                  this.motor,
                ),
            )
          ) {
            for (const v of [p.from, p.edge, p.to]) v.add(delta);
            this.motor.move(
              new V().copy(this.motor.body.translation()).add(delta),
            );
          }
        }
        p.time = p.duration * 0.25;
        return true;
      }
    }
    let t = Math.min(1, p.time / p.duration);
    if (p.kind === "Ledge grab" && t >= 0.25) {
      t = 0.25;
      p.time = p.duration * t;
      this.hangTime = 0;
      this.hanging = true;
    }
    const q = p.from.clone();
    if (["Slide", "Roll", "Drop"].includes(p.kind))
      q.lerp(p.to, smooth(t, 0, 1));
    else {
      const ledge = p.kind === "Ledge grab" || p.kind === "Pull up";
      const base = p.edge.clone().addScaledVector(p.dir, -0.5);
      const hangY = p.edge.y + feet - 1.85;
      q.lerp(base, smooth(t, 0, ledge ? 0.25 : 0.17)).lerp(
        p.to,
        smooth(t, ledge ? 0.45 : 0.22, 0.86),
      );
      q.y = ledge
        ? T.MathUtils.lerp(p.from.y, hangY, smooth(t, 0, 0.25))
        : p.from.y;
      q.y = T.MathUtils.lerp(
        q.y,
        p.peak,
        smooth(t, ledge ? 0.25 : 0, ledge ? 0.56 : 0.36),
      );
      q.y = T.MathUtils.lerp(q.y, p.to.y, smooth(t, 0.76, 1));
    }
    // Recheck the occupied volume each fixed tick. Slides and rolls deliberately
    // pass under low beams, so use a compact body until the standing landing.
    const low = (p.kind === "Roll" || p.kind === "Slide") && t < 1;
    const clear = (at: T.Vector3) => this.physics.canPlaceCharacter(at, this.motor);
    const blocked = low
      ? this.physics.world.intersectionWithShape(
          q.clone().setY(q.y - feet + 0.49), new T.Quaternion(), new R.Capsule(0.17, 0.28),
          R.QueryFilterFlags.EXCLUDE_SENSORS, undefined, undefined, this.motor.body)
      : !clear(q);
    const support = this.hit(p.to, down, feet + 0.15);
    if (blocked || !clear(p.to) || !support || !this.walkable(support) || support.normal.y < 0.78) {
      const previous = new V().copy(this.motor.body.translation());
      // If both endpoints are blocked, try short lateral escapes before
      // waiting in place. Never reactivate inside an occupied capsule.
      let safe = [previous, p.from].find(clear);
      if (!safe) {
        const sideways = new V(-p.dir.z, 0, p.dir.x);
        for (const sign of [-1, 1]) {
          const test = previous.clone().addScaledVector(sideways, sign * 0.65);
          if (clear(test) && !this.hit(previous, sideways.clone().multiplyScalar(sign), 0.65)) {
            safe = test;
            break;
          }
        }
      }
      if (safe) {
        this.motor.move(safe);
        this.motor.suspend(false);
        this.route = undefined;
        this.hanging = false;
        this.cooldown = 0.35;
      } else {
        p.time = Math.max(0, p.time - dt);
      }
      this.hint = "Path blocked";
      return true;
    }
    this.motor.move(q);
    if (t >= 1) {
      this.route = undefined;
      this.motor.suspend(false);
      this.cooldown = 0.2;
    }
    return true;
  }
  draw(g: T.Group) {
    const p = this.route;
    if (!p) return;
    const t = p.time / p.duration,
      w = smooth(t, 0, 0.22) * (1 - smooth(t, 0.79, 1)),
      roll = p.kind === "Roll",
      slide = p.kind === "Slide";
    this.layer.arms(g);
    if(roll) accent(g,this.layer.saved,"Tuck",t,w);
    else if(slide) accent(g,this.layer.saved,"Crouch",t,w*.74);
    else if (this.hanging || p.kind === "Ledge grab" || p.kind === "Pull up") {
      const pull = p.kind === "Pull up" ? smooth(t, 0.25, 0.48) : 0;
      accent(g, this.layer.saved, "Hang", (this.hangTime / 5.6) % 1, w * (1 - pull));
      if (pull) accent(g, this.layer.saved, "Pull", (t - 0.25) / 0.75, w * pull);
    } else if (p.kind === "Fence climb") {
      accent(g, this.layer.saved, "Climb", t, w * 0.82);
    } else if (p.kind === "Speed vault" || p.kind === "Step over") {
      accent(g, this.layer.saved, "Vault", t, w * (p.kind === "Step over" ? 0.32 : 0.86));
    }
    this.layer.save(g, ["hipL", "hipR", "kneeL", "kneeR"]);
    const tilt = roll
      ? -2 * Math.PI * smooth(t, 0.06, 0.94)
      : slide
        ? 1.12 * w
        : this.hanging
          ? -0.06
          : -0.68 * w;
    const pivot = new V(0, 0.91, 0);
    g.rotation.set(tilt, Math.atan2(-p.dir.x, -p.dir.z), 0, "YXZ");
    g.position.add(pivot.clone().sub(pivot.applyQuaternion(g.quaternion)));
    g.position.y -= w * (roll ? 0.33 : slide ? 0.58 : this.hanging ? 0 : 0.41);
    for (const [i, side] of ["L", "R"].entries()) {
      const hip = g.getObjectByName("hip" + side)!,
        knee = g.getObjectByName("knee" + side)!;
      hip.quaternion.slerp(
        new T.Quaternion().setFromAxisAngle(
          new V(1, 0, 0),
          slide ? 2.54 : roll ? 1.95 : i ? 1.81 : 1.42,
        ),
        w,
      );
      knee.quaternion.slerp(
        new T.Quaternion().setFromAxisAngle(
          new V(1, 0, 0),
          slide ? -0.4 : -1.97,
        ),
        w,
      );
      const hand = p.edge
        .clone()
        .addScaledVector(new V(-p.dir.z, 0, p.dir.x), i ? 0.25 : -0.25);
      reach(
        g,
        side,
        slide || roll
          ? g.localToWorld(new V(i ? 0.32 : -0.32, 1.35, -0.4))
          : hand,
        w * (slide || roll ? .24 : 1 - smooth(t, 0.48, 0.8)),
      );
    }
  }
}
