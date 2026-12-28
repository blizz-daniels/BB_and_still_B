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
  tick(dt: number, keys: Set<string>, allowed: boolean) {
    this.time += dt;
    this.cooldown -= dt;
    this.kick *= Math.exp(-8 * dt);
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
    this.low = !!active && keys.has("KeyC");
    this.aim = T.MathUtils.damp(
      this.aim,
      active && keys.has("KeyZ") ? 1 : 0,
      14,
      dt,
    );
    if (
      active &&
      keys.has("KeyJ") &&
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
          strength: radius ? 4.22 - dist * 0.3 : d.kind === "arc" ? 3.76 : 1.4,
        });
        this.report(a);
      }
    }
  }
  draw(
    _dt: number,
    g: T.Group,
    cam: T.PerspectiveCamera,
    allowed: boolean,
    _speed: number,
  ) {

    for (const m of this.models.values()) m.g.visible = false;
    const d = this.item;
    if (!d) return;
    let art = this.models.get(this.selected);
    if (!art) {
      art = model(d);
      this.models.set(this.selected, art);
      this.world.add(art.g);
    }
    const obj = art.g;
    obj.visible = allowed;
    if (!allowed) return;
    const w = this.secured ? 0 : s(this.ready, 0, 1);
    const c = this.fight.combo,
      t = c.t;
    const stroke = s(t, 0.09, 0.5) * (1 - s(t, 0.52, 1));
    const aim = this.aim,
      raise = this.shot ? 1 : Math.min(1, aim + this.kick + this.charge * 5);
    const charge = d.charge ? this.charge / d.charge : 0;
    art.glow.color
      .setHex(d.tint)
      .multiplyScalar(
        0.77 + 0.23 * Math.sin(this.time * 6) + charge * 2 + this.kick,
      );
    const grip = d.ready.clone();
    grip.y +=
      0.016 * Math.sin(this.time * 5) +
      raise * (d.mass > 4 ? 0.04 : 0.22) -
      0.18 * Math.sin((Math.PI * Math.max(0, this.reload)) / 0.83);
    grip.z -= 0.105 * raise - 0.084 * this.kick;
    if (d.melee) {
      grip.set(
        0.31 - 0.22 * stroke,
        1.05 + 0.24 * stroke,
        -0.28 - 0.25 * stroke,
      );
      if (d.kind === "pulse" && c.move) grip.z -= 0.18 * stroke;
    }
    const offset = g.localToWorld(d.holster.clone().lerp(grip, w));
    const look = cam.getWorldDirection(new V());
    const aimPoint = cam.position
      .clone()
      .addScaledVector(look, this.ray(cam.position, look, d.range) ?? d.range);
    const worldQ = g.getWorldQuaternion(new Q());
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
          this.kick * 0.11 - 0.34 * (1 - raise),
        ),
      );
    obj.quaternion.copy(back).slerp(hand, w);
    obj.position.copy(offset);
    if (!w) return;
    this.layer.arms(g);
    if (!d.melee) accent(g,this.layer.saved,this.low?"Crouch":"Aim",
      (this.time%7.8)/7.8, w * (.4+.6*raise));
    if (this.low) {
      g.position.y -= 0.19;
      obj.position.y -= 0.19;
      this.layer.save(g, ["hipL", "hipR", "kneeL", "kneeR"]);
      for (const side of ["R", "L"]) {
        g.getObjectByName("hip" + side)!.rotateX(0.62);
        g.getObjectByName("knee" + side)!.rotateX(-1.15);
      }
    }
    reach(g, "R", obj.position, w);
    const palm = g.getObjectByName("handR")!.getWorldPosition(new V());
    obj.position.lerp(palm, w);
    if (d.support) reach(g, "L", obj.localToWorld(d.support.clone()), w);
    return obj.localToWorld(d.muzzle.clone());
  }

  // Use the simulation aim line and equipment sockets even without a camera draw.
  fire(origin: T.Vector3, yaw: number, pitch: number, speed: number) {
    const d = this.item;
    if (!d || this.secured || this.ready < 0.95) return;
    const c = this.fight.combo;
    if (d.melee ? !c.active || this.cooldown > 0 : !this.shot) return;
    const aim = this.aim;
    const rotation = new Q().setFromAxisAngle(new V(0, 1, 0), yaw);
    const look = new V(0, -pitch - 0.12, -1).normalize().applyQuaternion(rotation);
    const eye = origin.clone().add(new V(0, 1.29, 0));
    const shoulder = new V(0.59, 0.24, 0).applyQuaternion(rotation).multiplyScalar(aim);
    if (aim > 0.01 && this.ray(eye, shoulder.clone().normalize(), shoulder.length()) === undefined)
      eye.add(shoulder);
    const aimPoint = eye.clone().addScaledVector(look, this.ray(eye, look, d.range) ?? d.range);
    const grip = d.ready.clone().applyQuaternion(rotation).add(origin);
    grip.y += (d.mass > 4 ? 0.04 : 0.22) - (this.low ? 0.19 : 0);
    const muzzle = grip.addScaledVector(look, d.length);
    muzzle.y += d.muzzle.y;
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
    const chest = origin.clone().add(new V(0, this.low ? 1.13 : 1.32, 0)),
      delta = muzzle.clone().sub(chest),
      len = delta.length();
    const obstruct = this.ray(chest, delta.normalize(), len);
    if (obstruct !== undefined) {
      this.burst(d, chest.addScaledVector(delta, obstruct), look);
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
