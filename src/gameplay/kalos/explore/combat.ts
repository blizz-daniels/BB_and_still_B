import { localVelocity, type Travel } from "../../kalagun/cast/direction";
import { catalogue } from "./equipment";
import { bindings } from "./bindings";
import * as T from "three";
import type { streets } from "./streets";
import type { Resident } from "./publicLife";
import type { Strike } from "../../physics/impact";
import { accent } from "../../kalagun/cast/layers";
import { PoseLayer, reach } from "./pose";
import { distance, facing } from "./patrol";
const V = T.Vector3,
  s = T.MathUtils.smoothstep;
type Life = ReturnType<typeof streets>;
export const attacks = {
  Jab: [0.43, 1.04],
  Cross: [0.48, 1.32],
  Hook: [0.56, 2.55],
  Heavy: [0.74, 3.7],
  Kick: [0.79, 3.38],
  Push: [0.55, 2.65],
  Grapple: [0.9, 3.7],
  Counter: [0.5, 2.48],
  Rush: [0.62, 3.64],
  Swing: [0.76, 3.84],
  Baton: [0.49, 2.12],
  Pulse: [0.5, 3.72],
} as const;
type Move = keyof typeof attacks;
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export function connects(
  a: T.Vector3,
  b: T.Vector3,
  target: T.Vector3,
  radius = 0.395,
) {
  const line = new T.Line3(a, b);
  // Sweep hand, sole or prop tip against a vertical capsule.
  for (let y = 0.58; y < 1.74; y += 0.19) {
    const p = target.clone();
    p.y += y;
    if (
      (a.equals(b)
        ? a
        : line.closestPointToPoint(p, true, new V())
      ).distanceToSquared(p) <
      radius * radius
    )
      return true;
  }
  return false;
}
export class Combination {
  move?: Move;
  time = 0;
  cool = 0;
  charge = 0;
  power = 0;
  chain = 0;
  counter = 0;
  energy = 1;
  evade = 0;
  guard = false;
  queued?: Move;
  buffer = 0;
  last = new Set<string>();
  get t() {
    return this.move ? this.time / attacks[this.move][0] : 0;
  }
  get active() {
    return this.t >= 0.28 && this.t <= 0.76;
  }
  get strength() {
    return this.move ? attacks[this.move][1] + this.power * 1.65 : 0;
  }
  tick(dt: number, keys: Set<string>, speed: number, tool?: Move) {
    const edge = (k: string) => keys.has(k) && !this.last.has(k);
    this.counter -= dt;
    this.cool -= dt;
    this.buffer -= dt;
    this.evade -= dt;
    this.time += dt;
    this.guard = keys.has("KeyL") && this.evade <= 0 && !this.move;
    this.energy = Math.min(1, this.energy + dt * (this.move ? 0.04 : 0.24));
    if (this.cool < 0) this.chain = 0;
    if (
      edge(bindings.dodge) &&
      this.energy > 0.16 &&
      this.evade < -0.12 &&
      (!this.move || this.t > 0.55)
    ) {
      this.energy -= 0.16;
      this.evade = 0.42;
      this.guard = false;
      this.move = this.queued = undefined;
      this.counter = 0.87;
    }
    let next: Move | undefined;
    if (edge("KeyJ"))
      next =
        tool ?? (this.counter > 0 ? "Counter" : speed > 4 ? "Rush" : "Jab");
    if (edge("KeyU")) next = "Kick";
    if (edge("KeyI")) next = "Push";
    if (edge("KeyH")) next = "Grapple";
    if (keys.has("KeyK")) this.charge = Math.min(1, this.charge + dt);
    if (this.charge && (!keys.has("KeyK") || this.charge >= 1))
      next = tool ?? "Heavy";
    if (this.last.size || keys.size) this.last = new Set(keys);
    if (next) {
      this.queued = next;
      this.buffer = 0.44;
    }
    if (this.t >= 1) this.move = undefined;
    if (
      !this.queued ||
      this.buffer <= 0 ||
      this.evade > 0.14 ||
      (this.move && this.t < 0.78)
    )
      return false;
    const cost =
      this.queued === "Heavy" || this.queued === "Grapple" ? 0.23 : 0.105;
    if (this.energy < cost) return false;
    this.energy -= cost;
    this.time = 0;
    this.guard = false;
    this.move =
      this.queued === "Jab"
        ? (["Jab", "Cross", "Hook"] as const)[this.chain++ % 3]
        : this.queued;
    this.power = this.charge;
    this.charge = 0;
    this.queued = undefined;
    this.cool = 1.03;
    this.counter = 0;
    return true;
  }
}
// Local contact targets use the same extension curve as the arm IK.
// Sample them in simulation space even when no skeleton is rendered.
const extension = (t: number) => s(t, 0.14, 0.48) * (1 - s(t, 0.56, 1));
const vertical = new V(0, 1, 0);
function contact(m: Move, t: number) {
  const hit = extension(t);
  const tool = m === "Swing" ? 0 : m === "Baton" ? 1 : m === "Pulse" ? 2 : -1;
  if (tool >= 0) {
    const stroke = s(t, 0.09, 0.5) * (1 - s(t, 0.52, 1));
    const tip = catalogue[tool]!.muzzle.clone();
    return tip
      .applyEuler(
        new T.Euler(
          m === "Pulse" ? 0 : 0.94 * (1 - stroke),
          -0.89 + 1.78 * s(t, 0.17, 0.67),
          0,
          "YXZ",
        ),
      )
      .add(
        new V(
          0.31 - 0.22 * stroke,
          1.05 + 0.24 * stroke,
          -0.28 - (m === "Pulse" ? 0.43 : 0.25) * stroke,
        ),
      );
  }
  if (m === "Kick") {
    const angle = 1.69 * s(t, 0, 0.31) * (1 - s(t, 0.57, 0.94));
    return new V(0.14, 0.94 - 0.88 * Math.cos(angle), -0.88 * Math.sin(angle));
  }
  const sign = m === "Jab" || m === "Hook" ? -1 : 1;
  const point = new V(sign * (0.23 - hit * 0.15), 1.35, -0.3 - 0.61 * hit);
  if (m === "Hook") point.x += hit * (t - 0.33) * 1.6;
  if (m === "Grapple") point.z += s(t, 0.46, 0.72) * 0.23;
  return point;
}

function pose(
  g: T.Group,
  layer: PoseLayer,
  m: Move | undefined,
  t: number,
  guard: number,
  evade = 0,
  load = 0,
  pace?: Travel,
  idlePhase = 0,
) {
  const hit = extension(t),
    wind = s(t, 0, 0.19) * (1 - s(t, 0.19, 0.4)) + load;
  const side = m === "Jab" || m === "Hook" ? "L" : "R",
    both = m === "Grapple" || m === "Push";
  const local = pace && localVelocity(pace, g.rotation.y);
  const moving = local && Math.hypot(local.right, local.forward) > 0.32;
  const stance = !moving
    ? "BoxIdle"
    : Math.abs(local.right) > Math.abs(local.forward)
      ? local.right < 0
        ? "BoxLeft"
        : "BoxRight"
      : local.forward < 0
        ? "BoxBack"
        : "BoxForward";
  const stride = g.userData.stridePhase ?? 0;
  layer.body.sample(
    g,
    stance,
    moving ? stride % 1 : idlePhase,
    guard * (1 - evade),
  );
  if (guard > 0.7) layer.body.sample(g, "Check", 0.56, s(guard, 0.7, 1) * 0.86);
  const strike = both
    ? "Shove"
    : m === "Hook"
      ? "HookStrike"
      : m === "Heavy"
        ? "Finisher"
        : m && m !== "Kick"
          ? "Straight"
          : undefined;
  const peak =
    strike === "HookStrike"
      ? 0.18
      : strike === "Finisher"
        ? 0.5
        : both
          ? 0.32
          : 0.39;
  // Map the GLB hand's measured maximum extension to the swept contact frame.
  const phase =
    t < 0.48 ? (t * peak) / 0.48 : peak + ((t - 0.48) * (1 - peak)) / 0.52;
  if (strike)
    layer.body.sample(
      g,
      strike,
      phase,
      s(t, 0, 0.16) * (1 - s(t, 0.69, 1)),
      m === "Jab",
    );
  layer.arms(g);
  if (evade > 0) accent(g, layer.saved, "Dodge", 0.48, evade);
  const twist =
    (side === "R" ? 1 : -1) * (m === "Heavy" || m === "Swing" ? 0.82 : 0.48);
  const chest = g.getObjectByName("chest")!;
  chest.rotateY(twist * (hit - wind) * (strike ? 0.18 : 1));
  chest.rotateX(-0.13 * hit - 0.32 * evade);
  chest.rotateZ(-0.39 * evade);
  for (const k of ["L", "R"]) {
    const sign = k === "R" ? 1 : -1,
      drive = both || (k === side && m !== "Kick") ? hit : 0;
    const p = new V(
      sign * (0.23 - drive * 0.15),
      1.35 + 0.12 * guard,
      -0.3 - 0.61 * drive + 0.14 * wind,
    );
    if (m === "Hook" && drive) p.x += drive * (t - 0.33) * 1.6;
    if (m === "Grapple") p.z += s(t, 0.46, 0.72) * 0.23;
    reach(
      g,
      k,
      g.localToWorld(p),
      Math.max(guard * 0.37, drive * 0.84, wind * 0.32),
    );
  }
  if (m === "Kick") {
    layer.save(g, ["hipR", "kneeR"]);
    g.getObjectByName("hipR")!.quaternion.slerp(
      new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), 1.69),
      s(t, 0, 0.31) * (1 - s(t, 0.57, 0.94)),
    );
    g.getObjectByName("kneeR")!.quaternion.slerp(
      new T.Quaternion().setFromAxisAngle(new V(1, 0, 0), -1.6 * wind - 0.08),
      s(t, 0, 0.22) * (1 - s(t, 0.6, 1)),
    );
  }
  return g
    .getObjectByName(m === "Kick" ? "footR" : "hand" + side)!
    .getWorldPosition(new V());
}
export class Fight {
  combo = new Combination();
  layer = new PoseLayer();
  rival = new PoseLayer();
  private idlePhase = 0;
  private pace = { x: 0, z: 0 };
  opponent?: Resident;
  committed = false;
  guard = 0;
  attention = 0;
  enemy = 0.78;
  round = 0;
  returned = false;
  dodge = 1;
  feedback = "";
  duration = 0;
  last?: T.Vector3;
  constructor(
    readonly life: Life,
    readonly hit: (h: Strike) => void,
    readonly clear: (a: T.Vector3, b: T.Vector3) => boolean,
    readonly report: (p: Resident) => void,
    readonly floor: (a: Resident) => number = () => 0,
  ) {}
  reset() {
    this.layer.restore();
    this.rival.restore();
    this.opponent = undefined;
    this.combo = new Combination();
    this.guard = this.attention = this.duration = 0;
    this.last = undefined;
    this.returned = false;
  }
  get label() {
    const c = this.combo;
    return this.duration > 0
      ? this.feedback
      : (c.move ??
          (c.charge
            ? "Charging"
            : c.evade > 0
              ? "Dodge"
              : c.guard
                ? "Block"
                : ""));
  }
  note(m: string) {
    this.feedback = m;
    this.duration = 0.27;
  }
  tick(
    dt: number,
    keys: Set<string>,
    p: T.Vector3,
    yaw: number,
    speed: number,
    goal: { x: number; z: number },
    tool?: Move,
  ) {
    const c = this.combo;
    this.idlePhase = (this.idlePhase + dt / 5.966667) % 1;
    this.duration -= dt;
    this.attention -= dt;
    const start = c.tick(dt, keys, speed, tool);
    if (start) {
      this.committed = false;
      this.last = undefined;
      let score = tool ? 2.25 : 1.73;
      for (const a of this.life.people) {
        if (
          !a.enabled ||
          a.aboard >= 0 ||
          this.life.crowd.states.get(a.id)?.fall?.active
        )
          continue;
        const d = distance(a, p),
          turn = Math.abs(angle(facing(p, a) - yaw));
        if (d + turn * 0.35 > score || turn > 1.15) continue;
        score = d + turn * 0.35;
        if (this.opponent !== a) {
          this.opponent = a;
          this.enemy = 1.75;
          this.round = 0;
          this.returned = false;
        }
      }
    }
    if (start || c.guard || c.charge || c.evade > 0) this.attention = 3.35;
    this.guard = T.MathUtils.damp(
      this.guard,
      c.guard ? 1 : this.attention > 0 ? 0.68 : 0,
      14,
      dt,
    );
    if (c.guard || c.move || c.charge) {
      goal.x *= 0.45;
      goal.z *= 0.45;
    }
    if (c.evade > 0) {
      if (c.evade > 0.4) this.dodge = keys.has(bindings.left) ? -1 : 1;
      const k = this.dodge * 3.3 * Math.sin((Math.PI * c.evade) / 0.42);
      goal.x = Math.cos(yaw) * k;
      goal.z = -Math.sin(yaw) * k;
    }
    this.pace.x = goal.x;
    this.pace.z = goal.z;
    const a = this.opponent;
    if (!a) return;
    const d = distance(a, p),
      state = this.life.crowd.states.get(a.id);
    if (
      d > 3.65 ||
      this.attention < 0 ||
      state?.fall?.active ||
      !a.enabled ||
      a.aboard >= 0
    ) {
      this.opponent = undefined;
      return;
    }
    if (c.move && c.t < 0.37 && d > 1.01) {
      const boost = Math.min(2, (d - 1) * 7);
      goal.x += ((a.x - p.x) / d) * boost;
      goal.z += ((a.z - p.z) / d) * boost;
    }
    this.resolve(p, a, yaw, !!state?.lock);
    if (state?.lock) return;
    if (a.id % 4 === 0 && this.committed) {
      a.alarm = 2.5;
      this.opponent = undefined;
      return;
    }
    a.pause = 0.25;
    a.talk = 0;
    a.alarm = 0;
    a.yaw += angle(facing(a, p) - a.yaw) * Math.min(1, dt * 11);
    this.enemy -= dt;
    if (this.enemy < -0.58) {
      this.round++;
      this.returned = false;
      this.enemy = 0.82 + 0.16 * (a.id % 3);
    }
    const evade = this.round % 4 === 2 && this.enemy > 0.53;
    const retreat = this.round % 4 === 3 && this.enemy > 0.64;
    const pace = retreat ? -1.2 : T.MathUtils.clamp((d - 0.91) * 4, -1, 1.95);
    this.life.crowd.held.add(a.id);
    this.life.crowd.adjust(
      a,
      new V(
        -Math.sin(a.yaw) * pace + (evade ? 0.96 : 0),
        0,
        -Math.cos(a.yaw) * pace,
      ),
      dt,
    );
  }
  draw(g: T.Group, attach?: () => T.Vector3 | undefined) {
    const c = this.combo,
      a = this.opponent;
    if (this.guard < 0.002 && !c.move && !a) return;
    pose(
      g,
      this.layer,
      c.move,
      c.t,
      this.guard,
      c.evade > 0 ? Math.sin((Math.PI * c.evade) / 0.42) : 0,
      c.charge,
      this.pace,
      this.idlePhase,
    );
    attach?.();
    const enemy = a && this.life.actorFor(a);
    if (!a || !enemy || !enemy.visible) return;
    const blocked =
      this.round % 4 === 1 && this.enemy > 0.23 && c.move !== "Counter";
    const evade = this.round % 4 === 2 && this.enemy > 0.53;
    const t = T.MathUtils.clamp((0.34 - this.enemy) / 0.76, 0, 1);
    const state = this.life.crowd.states.get(a.id);
    const hurt = state?.lock || state?.fall?.active;
    const fist = hurt
      ? undefined
      : pose(enemy, this.rival, "Cross", t, blocked ? 1 : 0.64, evade ? 1 : 0);
    if (fist && t > 0.16 && t < 0.85) {
      const touch = g.localToWorld(new V(-0.1, 1.37, c.guard ? -0.28 : 0));
      reach(enemy, "R", touch, s(t, 0.16, 0.4) * (1 - s(t, 0.57, 0.85)));
      enemy.getObjectByName("handR")!.getWorldPosition(fist);
    }
  }

  private resolve(p: T.Vector3, a: Resident, yaw: number, hurt: boolean) {
    const c = this.combo;
    const target = new V(a.x, this.floor(a), a.z);
    const v = target.clone().sub(p);
    v.y = 0;
    v.normalize();
    const blocked =
      this.round % 4 === 1 && this.enemy > 0.23 && c.move !== "Counter";
    const evade = this.round % 4 === 2 && this.enemy > 0.53;
    const t = T.MathUtils.clamp((0.34 - this.enemy) / 0.76, 0, 1);
    const tip = c.move === "Swing" || c.move === "Pulse" || c.move === "Baton";
    const point = c.move
      ? contact(c.move, c.t).applyAxisAngle(vertical, yaw).add(p)
      : undefined;
    const start = this.last ?? point;
    this.last = point;
    const fist =
      !hurt && t > 0.32 && t < 0.75 && !this.returned
        ? contact("Cross", t).applyAxisAngle(vertical, a.yaw).add(target)
        : undefined;
    if (!fist && (!c.active || this.committed || evade)) return;
    const open = this.clear(p, target);
    if (
      c.active &&
      !this.committed &&
      open &&
      !evade &&
      start &&
      point &&
      connects(start, point, target, tip ? 0.46 : 0.42)
    ) {
      this.committed = true;
      this.report(a);
      const strength =
        blocked && c.move !== "Grapple"
          ? c.strength * 0.21
          : c.move === "Hook" && c.chain >= 3
            ? Math.max(3.66, c.strength)
            : c.strength;
      this.life.crowd.strike(a.id, { x: v.x, z: v.z, strength });
      this.note(
        blocked && c.move !== "Grapple"
          ? "Deflected"
          : strength >= 3.55
            ? "Knockdown"
            : c.move + " · contact",
      );
      if (!blocked) this.enemy = Math.max(this.enemy, 0.56);
      for (const b of this.life.people)
        if (b !== a && b.aboard < 0 && distance(b, a) < 5) {
          b.attention = 1.45;
          b.notice = { x: a.x, z: a.z };
          b.alarm = Math.max(b.alarm, 0.44);
        }
    } else if (
      fist &&
      open &&
      t > 0.32 &&
      t < 0.75 &&
      !this.returned &&
      connects(fist, fist, p, c.guard ? 0.63 : 0.46)
    ) {
      this.returned = true;
      if (c.evade > 0) this.note("Evaded");
      else if (c.guard) {
        this.note("Blocked");
        c.counter = 0.74;
      } else {
        this.note("Hit");
        this.hit({
          x: -v.x,
          z: -v.z,
          strength: this.round % 3 === 2 ? 3.62 : 1.23,
        });
        c.move = undefined;
        c.charge = 0;
      }
    }
  }
}
