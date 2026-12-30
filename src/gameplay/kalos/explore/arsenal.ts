import { kalaMotion, mixamoActive } from "../../kalagun/cast/kalos-rig";
import { solve } from "../../characters/two-link";
import { sight } from "./perspective";
import { localVelocity, type Travel } from "../../kalagun/cast/direction";
import { accent } from "../../kalagun/cast/layers";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { catalogue, model, type Device } from "./equipment";
import { reach, PoseLayer } from "./pose";
import { connects, type Fight } from "./combat";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";
import type { Resident } from "./publicLife";
const V = T.Vector3,
  Q = T.Quaternion,
  s = T.MathUtils.smoothstep,
  front = new V(0, 0, -1);
type Bolt = { pos: T.Vector3; dir: T.Vector3; left: number; d: Device };
type Effect = {
  mesh: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
  age: number;
  life: number;
  growth: number;
  drift: number;
};
type Vehicle = { frame: T.Group };
export class Arsenal {
  selected = -1;
  pending = -1;
  ready = 0;
  charge = 0;
  cooldown = 0;
  energy = 100;
  reload = 0;
  aim = 0;
  time = 0;
  kick = 0;
  shot = false;
  secured = true;
  low = false;
  crouch = 0;
  moving = 0;
  get drop() {
    return this.crouch * (0.55 - 0.26 * this.moving);
  }
  private stride = 0;
  private gait = "";
  private prior = "";
  private fade = 0;
  private gaitPose(
    dt: number,
    g: T.Group,
    speed: number,
    travel: Travel,
    armed: boolean,
    w: number,
  ) {
    const { right, forward } = localVelocity(travel, g.rotation.y);
    const side = Math.abs(right) > Math.abs(forward);
    const aiming = this.aim > 0.15 || forward < 0 || side;
    const role = side
      ? right < 0
        ? "GunLeft"
        : "GunRight"
      : forward < 0
        ? "GunBack"
        : aiming
          ? "GunForward"
          : speed > 4.25
            ? "ArmedDash"
            : speed > 1.96
              ? this.item?.support
                ? "ArmedRun"
                : "PistolRun"
              : "ArmedWalk";
    if (role !== this.gait) {
      this.prior = this.gait;
      this.gait = role;
      this.fade = 0;
    }
    this.fade = Math.min(1, this.fade + dt * 8);
    // Anchored weapon poses use the same support foot as the movement
    // controller. Keep the independent clock for stationary preview rigs.
    const phase = g.userData.stridePhase;
    this.stride = mixamoActive && Number.isFinite(phase) && speed > 0.3
      ? phase % 1
      : (this.stride + (dt * speed) / (speed > 2 ? 2.7 : 1.48)) % 1;
    const body = this.layer.body;
    if (armed) {
      if (this.moving < 0.999)
        body.sample(g, "ArmedIdle", (this.time / kalaMotion.body.clips.ArmedIdle!.length) % 1, w);
      if (this.prior && this.fade < 1)
        body.sample(g, this.prior, this.stride, w * this.moving);
      body.sample(
        g,
        role,
        this.stride,
        w * this.moving * (this.prior ? this.fade : 1),
      );
    }
    if (this.crouch > 0.001) {
      // The full-body low clips replace the legs as well as the torso.
      // Retain the measured ground targets from the directional solver.
      const contacts = !armed && Number.isFinite(phase) ? [-1, 1].map(sign => {
        const side = sign < 0 ? "L" : "R";
        const foot = g.getObjectByName("foot" + side)!;
        return {
          foot, side, sign,
          point: foot.getWorldPosition(new V()),
          rotation: foot.getWorldQuaternion(new Q()),
        };
      }) : undefined;
      // 280 includes standing on both ends. Stay inside the held section.
      body.sample(
        g,
        "LowReady",
        0.13 + 0.7 * ((this.time / 18) % 1),
        this.crouch,
      );
      const low = forward < -0.1 ? "LowBack" : armed ? "LowAdvance" : "Sneak";
      body.sample(g, low, this.stride, this.crouch * this.moving);
      if (side && armed)
        body.sample(g, role, this.stride, this.crouch * this.moving * 0.22);
      if (contacts) {
        // Narrow the height gap between the held crouch and the sneak cycle.
        // FullPose already saves these joints and restores them on release.
        g.getObjectByName("sway")!.position.y += this.crouch * (0.095 - 0.185 * this.moving);
        const facing = g.getWorldQuaternion(new Q());
        for (const {foot, side, sign, point, rotation} of contacts) {
          const pole = new V(sign * 0.31, 0, -1).applyQuaternion(facing);
          solve(g.getObjectByName("hip" + side)!, g.getObjectByName("knee" + side)!,
            foot, point, pole, 1);
          foot.quaternion.copy(foot.parent!.getWorldQuaternion(new Q()).invert().multiply(rotation));
        }
      }
    }
  }
  private grip(
    d: Device,
    origin: T.Vector3,
    frame: T.Quaternion,
    look: T.Vector3,
    raise: number,
    first: boolean,
  ) {
    const dipped = Math.sin((Math.PI * Math.max(0, this.reload)) / 0.83);
    if (first && !d.melee) {
      const right = new V(1, 0, 0).applyQuaternion(frame);
      const up = right.clone().cross(look);
      const sightHeight =
        d.kind === "photon"
          ? 0.234
          : d.kind === "spark"
            ? 0.19
            : d.kind === "echo"
              ? 0.42
              : 0.33;
      const side = d.kind === "photon" || d.kind === "spark" ? 0 : 0.078;
      const depth = d.support ? 0.32 : 0.43;
      return origin
        .clone()
        .add(new V(0, 1.535 - this.drop, 0))
        .addScaledVector(right, T.MathUtils.lerp(0.189, side, this.aim))
        .addScaledVector(
          up,
          -sightHeight - 0.108 * (1 - this.aim) - 0.14 * dipped,
        )
        .addScaledVector(look, depth - 0.05 * this.kick);
    }
    const heavy=d.mass>4;
    const off = new V(
      d.support ? (heavy?.195:.148)-.04*raise : .215-.075*raise,
      (heavy?1.22:d.support?1.14:1.02) +
        raise * (heavy?.16:d.support?.17:.265) -
        this.drop -
        0.16 * dipped +
        0.008 * Math.sin(this.time * 4),
      0,
    );
    const reach = d.support ? (heavy ? 0.295 : 0.265) : 0.385;
    return off
      .applyQuaternion(frame)
      .add(origin)
      .addScaledVector(look, reach + 0.065 * raise - 0.052 * this.kick);
  }
  previous = new Set<string>();
  layer = new PoseLayer();
  models = new Map<number, ReturnType<typeof model>>();
  bolts: Bolt[] = [];
  fx: Effect[] = [];
  emp = new Map<Vehicle, number>();
  mist: { p: T.Vector3; end: number }[] = [];
  sphere = new T.IcosahedronGeometry(1, 1);
  ring = new T.TorusGeometry(1, 0.032, 6, 40);
  rod = new T.BoxGeometry(1, 1, 1);
  constructor(
    readonly world: T.Scene,
    readonly physics: PhysicsWorld,
    readonly fight: Fight,
    readonly cars: Vehicle[],
    readonly report: (p?: Resident) => void,
    readonly sound: (hz: number) => void,
  ) {}
  get item() {
    return catalogue[this.selected];
  }
  get tool() {
    return this.selected === 0
      ? "Swing"
      : this.selected === 1
        ? "Baton"
        : this.selected === 2
          ? "Pulse"
          : undefined;
  }
  get status() {
    return this.reload > 0
      ? "Recharging"
      : this.charge > 0
        ? "Charging"
        : this.ready < 0.98
          ? this.pending === this.selected
            ? "Drawing"
            : "Holstering"
          : this.kick > 0.35
            ? "Firing"
            : this.aim > 0.5
              ? "Aiming"
              : "Ready";
  }
  choose(slot: number) {
    this.pending = slot;
    this.charge = 0;
    this.shot = false;
  }
  tick(dt: number, keys: Set<string>, allowed: boolean, duck?: boolean) {
    this.time += dt;
    this.cooldown -= dt;
    this.kick *= Math.exp(-(this.item?.mass && this.item.mass>4 ? 6 : 10) * dt);
    if (this.reload > 0) {
      this.reload -= dt;
      if (this.reload <= 0) this.energy = 100;
    }
    const tap = (k: string) => keys.has(k) && !this.previous.has(k);
    this.secured = !allowed;
    if (allowed) {
      if (tap("KeyV")) this.choose(((this.pending + 2) % 11) - 1);
      for (let i = 0; i < 10; i++)
        if (tap("Digit" + ((i + 1) % 10))) this.choose(i);
      if (tap("KeyX")) this.choose(-1);
      if (tap("KeyN") && this.energy < 100 && this.reload <= 0)
        this.reload = 0.83;
    }
    if (this.selected !== this.pending) {
      this.ready = Math.max(0, this.ready - dt * 5);
      if (!this.ready) {
        this.selected = this.pending;
        this.cooldown = 0;
      }
    } else
      this.ready = Math.min(
        1,
        this.ready + dt * ((this.item?.mass ?? 0) > 4 ? 3.7 : 5),
      );
    const d = this.item;
    const active =
      allowed &&
      d &&
      !d.melee &&
      this.ready > 0.96 &&
      this.pending === this.selected;
    this.low = allowed && (duck ?? (keys.has("KeyC") && !d?.melee));
    this.crouch = T.MathUtils.damp(this.crouch, this.low ? 1 : 0, 13, dt);
    this.aim = T.MathUtils.damp(
      this.aim,
      active && keys.has("KeyZ") ? 1 : 0,
      14,
      dt,
    );
    if (
      active &&
      !this.shot &&
      keys.has("KeyJ") &&
      !keys.has("KeyI") &&
      !this.fight.combo.move &&
      this.cooldown <= 0 &&
      this.reload <= 0 &&
      this.energy >= d.energy
    ) {
      this.charge += dt;
      if (this.charge >= d.charge) {
        this.shot = true;
        this.charge = 0;
        this.energy -= d.energy;
        this.cooldown = d.cooldown;
      }
    } else this.charge = 0;
    if (!allowed) this.shot = false;
    if (keys.size || this.previous.size) this.previous = new Set(keys);
  }
  private ray(p: T.Vector3, v: T.Vector3, range: number) {
    return this.physics.world.castRay(
      new R.Ray(p, v),
      range,
      true,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      this.physics.primary.body,
    )?.timeOfImpact;
  }
  private target(eye: T.Vector3, look: T.Vector3, range: number) {
    let length = this.ray(eye, look, range) ?? range;
    // Residents have no rigid-body hitbox. Converge at their actual depth
    // when the crosshair intersects them, keeping a closer wall authoritative.
    const delta = new V(),
      point = new V();
    const ray = new T.Ray(eye, look);
    for (const a of this.fight.life.people) {
      if (
        !a.enabled ||
        a.aboard >= 0 ||
        Math.abs(a.x - eye.x) > length + 0.4 ||
        Math.abs(a.z - eye.z) > length + 0.4
      )
        continue;
      const base = this.fight.floor(a);
      point.set(a.x, base + 1.03, a.z);
      const t = delta.subVectors(point, eye).dot(look);
      if (t <= 0 || t >= length + 0.4) continue;
      point.y = T.MathUtils.clamp(eye.y + t * look.y, base + 0.58, base + 1.72);
      if (ray.distanceSqToPoint(point) < 0.39 ** 2)
        length = Math.min(
          length,
          Math.max(0, delta.subVectors(point, eye).dot(look)),
        );
    }
    return eye.clone().addScaledVector(look, length);
  }
  private effect(
    geo: T.BufferGeometry,
    color: number,
    p: T.Vector3,
    life: number,
    growth = 0,
    drift = 0,
  ) {
    if (this.fx.length >= 76) this.remove(this.fx.shift()!);
    const mesh = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: drift ? 0.42 : 0.92,
        depthWrite: false,
      }),
    );
    mesh.position.copy(p);
    this.world.add(mesh);
    this.fx.push({ mesh, age: 0, life, growth, drift });
    return mesh;
  }
  private remove(f: Effect) {
    f.mesh.removeFromParent();
    f.mesh.material.dispose();
  }
  private trail(a: T.Vector3, b: T.Vector3, d: Device) {
    const glow = this.effect(this.rod, d.tint, a.clone().lerp(b, 0.5), 0.14);
    glow.lookAt(b);
    const r = d.mass > 4 ? 0.085 : 0.042;
    glow.scale.set(r, r, a.distanceTo(b));
  }
  private burst(d: Device, p: T.Vector3, dir: T.Vector3) {
    const smoke = d.kind === "mist",
      emp = d.kind === "emp",
      wide = emp || d.kind === "echo" || d.kind === "gravity";
    if (emp)
      for (const car of this.cars)
        if (p.distanceTo(car.frame.position) < 8) this.emp.set(car, 4.5);
    if (smoke) {
      this.mist.push({ p: p.clone(), end: this.time + 3.45 });
      for (let i = 0; i < 15; i++) {
        const pt = new V(
          Math.sin(i * 4) * 1.48,
          (i % 5) * 0.3,
          Math.cos(i * 4) * 1.48,
        ).add(p);
        this.effect(
          this.sphere,
          i % 2 ? 0xdde2de : 0xa5ccd6,
          pt,
          3.8,
          2.4,
          0.5,
        ).scale.setScalar(0.19);
      }
      return;
    }
    for (let i = 0; i < (wide ? 4 : 1); i++) {
      const m = this.effect(
        this.ring,
        d.tint,
        p,
        0.48 + i * 0.146,
        wide ? 4 + i * 0.66 : 0.67,
      );
      m.quaternion.setFromUnitVectors(front, i === 1 ? new V(0, 1, 0) : dir);
      if (i > 1) m.rotateX(i * 0.41);
      m.scale.setScalar(0.1);
    }
    for (let i = 0; i < 7; i++) {
      const b = p
        .clone()
        .add(
          new V(Math.sin(i), Math.cos(i), Math.sin(i * 2)).multiplyScalar(0.31),
        );
      this.trail(p, b, d);
    }
  }
  update(dt: number) {
    for (const [v, t] of this.emp)
      if (t <= dt) this.emp.delete(v);
      else this.emp.set(v, t - dt);
    while (this.mist.length && this.mist[0]!.end < this.time) this.mist.shift();
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i]!;
      f.age += dt;
      const t = f.age / f.life;
      if (t >= 1) {
        this.remove(f);
        this.fx.splice(i, 1);
        continue;
      }
      f.mesh.material.opacity = (1 - t) * (f.drift ? 0.48 : 0.94);
      f.mesh.position.y += f.drift * dt;
      if (f.growth) f.mesh.scale.setScalar(0.1 + f.growth * Math.sqrt(t));
    }
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const { pos, dir, d, left } = this.bolts[i]!,
        life = this.fight.life;
      const span = Math.min(
        left,
        dt * (d.charge ? 23 : d.kind === "photon" ? 129 : 48),
      );
      const wall = this.ray(pos, dir, span);
      let end = pos.clone().addScaledVector(dir, wall ?? span),
        victim: Resident | undefined;
      for (const a of life.people) {
        if (
          !a.enabled ||
          a.aboard >= 0 ||
          Math.abs(a.x - pos.x) > span + 1 ||
          Math.abs(a.z - pos.z) > span + 1
        )
          continue;
        const target = new V(a.x, this.fight.floor(a), a.z);
        if (!connects(pos, end, target, 0.39)) continue;
        const h = target
          .clone()
          .add(new V(0, 1, 0))
          .sub(pos)
          .dot(dir);
        if (h > pos.distanceTo(end) && wall !== undefined) continue;
        end = pos
          .clone()
          .addScaledVector(dir, T.MathUtils.clamp(h, 0, pos.distanceTo(end)));
        victim = a;
      }
      this.trail(pos, end, d);
      pos.copy(end);
      this.bolts[i]!.left -= span;
      if (wall === undefined && span < left && !victim) continue;
      this.bolts.splice(i, 1);
      this.burst(d, end, dir);
      if (d.kind === "emp" || d.kind === "mist") continue;
      const radius = d.kind === "echo" ? 4.2 : d.kind === "gravity" ? 3.4 : 0;
      for (const a of life.people) {
        if (!a.enabled || a.aboard >= 0) continue;
        const x = a.x - end.x,
          z = a.z - end.z,
          dist = Math.hypot(x, z);
        if (
          a !== victim &&
          (!radius ||
            dist > radius ||
            this.physics.firstFixedHit(
              end.clone().addScaledVector(dir, -0.18),
              new V(x, 0.23, z).normalize(),
              dist,
            ) !== undefined)
        )
          continue;
        const n =
          radius && a !== victim && d.kind === "echo"
            ? new V(x, 0, z).normalize()
            : dir;
        life.crowd.strike(a.id, {
          x: n.x,
          z: n.z,
          shot: a === victim,
          strength: radius ? 4.22 - dist * 0.3 : d.kind === "arc" ? 5.12 : 3.72,
        });
        this.report(a);
      }
    }
  }
  draw(
    dt: number,
    g: T.Group,
    cam: T.PerspectiveCamera,
    allowed: boolean,
    speed: number,
    travel?: Travel,
    first = false,
    grounded = true,
  ) {
    for (const m of this.models.values()) m.g.visible = false;
    const d = this.item;
    if (
      allowed &&
      !this.secured &&
      grounded &&
      travel &&
      !d?.melee &&
      this.fight.combo.evade <= 0 &&
      !this.fight.combo.move
    ) {
      this.gaitPose(dt, g, speed, travel, !!d, s(this.ready, 0, 1));
    }
    if (!d) return;
    let art = this.models.get(this.selected);
    if (!art) {
      art = model(d);
      this.models.set(this.selected, art);
      this.world.add(art.g);
    }
    const obj = art.g;
    obj.visible = allowed && !this.secured;
    if (!obj.visible) return;
    const w = this.secured ? 0 : s(this.ready, 0, 1);
    const c = this.fight.combo,
      t = c.t;
    const stroke = s(t, 0.09, 0.5) * (1 - s(t, 0.52, 1));
    const aim = this.aim,
      raise = this.shot
        ? 1
        : Math.min(1, (first ? 0.6 : 0) + aim + this.kick + this.charge * 5);
    const charge = d.charge ? this.charge / d.charge : 0;
    art.glow.color
      .setHex(d.tint)
      .multiplyScalar(
        0.77 + 0.23 * Math.sin(this.time * 6) + charge * 2 + this.kick,
      );
    const stock = !d.melee && c.move === "Push";
    if (stock)
      this.layer.body.sample(
        g,
        this.low ? "StrikeLow" : "StrikeStock",
        t,
        s(t, 0, 0.16) * (1 - s(t, 0.74, 1)),
      );
    this.layer.arms(g);
    if (!d.melee && !stock)
      accent(
        g,
        this.layer.saved,
        "Aim",
        (this.time % 7.8) / 7.8,
        w * raise * 0.57,
      );
    if(!d.melee&&!stock){
      const brace=d.mass>4 ? .095 : d.support ? .048 : .012;
      const chest=g.getObjectByName("chest")!;
      chest.rotateX(w*(this.kick*brace-.065*charge-.42*brace));
      chest.rotateY(w*(1-aim)*brace);
    }
    const look = cam.getWorldDirection(new V());
    const worldQ = g.getWorldQuaternion(new Q());
    // Third-person orbit is independent of the character. Only acquire
    // the sight line as the body turns into the shot, never through its back.
    const forward=front.clone().applyQuaternion(worldQ);
    const iris=first ? 1 : raise*s(forward.dot(look),.03,.74);
    const carry=forward.clone().lerp(look,iris).normalize();
    const grip = this.grip(d, g.position, worldQ, carry, raise, first);
    const aimPoint=grip.clone().addScaledVector(carry,d.range);
    if(iris>0){
      const hit=this.target(cam.position,look,d.range);
      if(first || hit.clone().sub(grip).dot(forward)>.1)aimPoint.lerp(hit,iris);
    }
    if (d.melee)
      grip.copy(
        g.localToWorld(
          new V(
            0.31 - 0.22 * stroke,
            1.05 + 0.24 * stroke,
            -0.28 - (d.kind === "pulse" && c.move ? 0.43 : 0.25) * stroke,
          ),
        ),
      );
    if (stock) {
      grip.copy(g.getObjectByName("handR")!.getWorldPosition(new V()));
    }
    const offset = g.localToWorld(d.holster.clone()).lerp(grip, w);
    const back = worldQ
      .clone()
      .multiply(
        new Q().setFromEuler(
          new T.Euler(d.mass < 1.5 ? -1.46 : 1.06, 0.2, -0.35),
        ),
      );
    const hand = d.melee
      ? worldQ
          .clone()
          .multiply(
            new Q().setFromEuler(
              new T.Euler(
                d.kind === "pulse" ? 0 : 0.94 * (1 - stroke),
                c.move ? -0.89 + 1.78 * s(t, 0.17, 0.67) : -0.23,
                0,
                "YXZ",
              ),
            ),
          )
      : new Q().setFromRotationMatrix(
          new T.Matrix4().lookAt(offset, aimPoint, new V(0, 1, 0)),
        );
    if (!d.melee)
      hand.multiply(
        new Q().setFromAxisAngle(
          new V(1, 0, 0),
          this.kick * (d.kind==="mist"?.04:d.mass>4?.17:d.support?.082:.14) - (d.mass>4?.19:.32) * (1 - raise),
        ),
      );
    if (first && !d.melee && !stock && this.aim > 0.05) {
      const aligned = cam.getWorldQuaternion(new Q());
      aligned.multiply(
        new Q().setFromAxisAngle(new V(1, 0, 0), this.kick * 0.083),
      );
      hand.slerp(aligned, this.aim);
    }
    if (stock)
      hand.multiply(new Q().setFromAxisAngle(new V(0, 1, 0), 1.08 * stroke));
    obj.quaternion.copy(back).slerp(hand, w);
    obj.position.copy(offset);
    if (!w) return;
    if (d.support && !d.melee && w > 0.94) {
      // Find the intersection of both arm reaches before solving elbows.
      // Without this, long foregrips slide away from the left hand on turns.
      const support = d.support.clone().applyQuaternion(obj.quaternion);
      const r = g.getObjectByName("shoulderR")!.getWorldPosition(new V());
      const l = g
        .getObjectByName("shoulderL")!
        .getWorldPosition(new V())
        .sub(support);
      const span = (side: string) =>
        g.getObjectByName("elbow" + side)!.position.length() +
        g.getObjectByName("hand" + side)!.position.length() -
        0.009;
      const right = span("R"),
        left = span("L");
      for (let pass = 0; pass < 3; pass++) {
        obj.position.sub(l).clampLength(0, left).add(l);
        obj.position.sub(r).clampLength(0, right).add(r);
      }
    }
    reach(g, "R", obj.position, w);
    const palm = g.getObjectByName("handR")!.getWorldPosition(new V());
    obj.position.lerp(palm, w);
    if (d.support) reach(g, "L", obj.localToWorld(d.support.clone()), w);
    return obj.localToWorld(d.muzzle.clone());
  }

  // Use the simulation aim line and equipment sockets even without a camera draw.
  fire(
    origin: T.Vector3,
    yaw: number,
    pitch: number,
    speed: number,
    first = false,
    bodyYaw = yaw,
  ) {
    const d = this.item;
    // Keep one queued discharge until the arms can point down the sight
    // line. The player can still cancel by stowing or entering traversal.
    if (!first && !d?.melee && Math.cos(yaw-bodyYaw)<.94) return;
    if (!d || this.secured || this.ready < 0.95) return;
    const c = this.fight.combo;
    if (d.melee ? !c.active || this.cooldown > 0 : !this.shot) return;
    const aim = this.aim;
    const { eye, look, frame } = sight(
      origin,
      yaw,
      pitch,
      first,
      aim,
      this.drop,
      (a, b, d) => this.ray(a, b, d) !== undefined,
    );
    const aimPoint = this.target(eye, look, d.range);
    const grip = this.grip(d, origin, frame, look, 1, first);
    const q = new Q().setFromRotationMatrix(
      new T.Matrix4().lookAt(grip, aimPoint, new V(0, 1, 0)),
    );
    const muzzle = d.muzzle.clone().applyQuaternion(q).add(grip);
    if (d.melee) {
      if (c.active && this.cooldown <= 0) {
        this.cooldown = d.cooldown;
        this.sound(d.hz);
        if (d.energy && this.energy >= d.energy) {
          this.energy -= d.energy;
          this.burst(d, muzzle, look);
        }
      }
      return muzzle;
    }
    if (!this.shot) return;
    this.shot = false;
    this.kick = 1;
    this.sound(d.hz);
    this.report();
    const chest = origin.clone().add(new V(0, 1.32 - this.drop, 0)),
      delta = muzzle.clone().sub(chest),
      len = delta.length();
    const obstruct = this.ray(chest, delta.normalize(), len);
    if (obstruct !== undefined) {
      this.burst(d, chest.addScaledVector(delta, obstruct), look);
      return;
    }
    if (aimPoint.clone().sub(muzzle).dot(look) <= 0) {
      this.burst(d, aimPoint, look);
      return;
    }
    const dir = aimPoint.sub(muzzle).normalize();
    dir.x += Math.sin(this.time * 31) * speed * 0.003 * (1 - 0.85 * aim);
    dir.normalize();
    this.bolts.push({ pos: muzzle, dir, left: d.range, d });
    this.effect(this.sphere, d.tint, muzzle, 0.125, 0.16).scale.setScalar(
      0.135,
    );
  }
  reset() {
    this.layer.restore();
    this.low = false;
    this.crouch = this.moving = this.stride = 0;
    this.prior = this.gait = "";
    this.bolts.length = this.mist.length = 0;
    this.fx.forEach((f) => this.remove(f));
    this.fx.length = 0;
    this.emp.clear();
    this.previous.clear();
    this.time = 0;
    this.selected = this.pending = -1;
    this.charge =
      this.ready =
      this.aim =
      this.reload =
      this.kick =
      this.cooldown =
        0;
    this.energy = 100;
    this.shot = false;
  }
  dispose() {
    this.reset();
    this.sphere.dispose();
    this.ring.dispose();
    this.rod.dispose();
  }
}
