import type { ImpactCue } from "../../../engine/tyron/impact-sound";
import { Boxing, finishPunch, isPunch, kickPoint, punchPoint } from "./boxing";
import { mixamoActive } from "../../kalagun/cast/kalos-rig";
import { cycle, seconds } from "../../kalagun/cast/source-time";
import { localVelocity, type Travel } from "../../kalagun/cast/direction";
import { meleePose, playSlash, slash } from "./weapon-melee";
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
const batTake = slash("Swing"), batonTake = slash("Baton");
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
  Swing: [batTake ? batTake.span/30 : .76, 3.84],
  Baton: [batonTake ? batonTake.span/30 : .49, 2.12],
  Pulse: [0.5, 3.72],
} as const;
type Move = keyof typeof attacks;
const isTool = (move?: Move) => move === "Swing" || move === "Baton" || move === "Pulse";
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
  parry = 0;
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
    const take = slash(this.move);
    if (take) {
      const key = take.start + this.time * 30;
      return key >= take.first && key <= take.last;
    }
    if (mixamoActive && (isPunch(this.move) || this.move==="Kick"))
      return this.t >= .445 && this.t <= .59;
    return this.t >= 0.28 && this.t <= 0.76;
  }
  get strength() {
    return this.move ? attacks[this.move][1] + this.power * 1.65 : 0;
  }
  tick(dt: number, keys: Set<string>, speed: number, tool?: Move) {
    const edge = (k: string) => keys.has(k) && !this.last.has(k);
    this.parry -= dt;
    if (edge("KeyL") && this.evade <= 0 && (!this.move || this.t > 0.58)) {
      this.parry = 0.225;
      this.move = this.queued = undefined;
      this.charge = 0;
    }
    this.cool -= dt;
    this.buffer -= dt;
    this.evade -= dt;
    this.time += dt;
    // Restore an already held guard on the exact end tick.
    if (this.t >= 1) this.move = undefined;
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
      this.parry = 0;
    }
    let next: Move | undefined;
    if (edge("KeyJ")) next = tool ?? (speed > 4 ? "Rush" : "Jab");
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
    if (
      !this.queued ||
      this.buffer <= 0 ||
      this.evade > 0.14 ||
      (this.move && this.t < (slash(this.move) ? .98 : .78))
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
    this.parry = 0;
    return true;
  }
}
// Local contact targets use the same extension curve as the arm IK.
// Sample them in simulation space even when no skeleton is rendered.
const extension = (t: number) => s(t, 0.22, 0.465) * (1 - s(t, 0.55, 0.93));
const vertical = new V(0, 1, 0);
function contact(m: Move, t: number) {
  if (mixamoActive && isPunch(m)) return punchPoint(m,t);
  if (mixamoActive && m==="Kick") return kickPoint(t);
  const hit = extension(t);
  const tool = m === "Swing" ? 0 : m === "Baton" ? 1 : m === "Pulse" ? 2 : -1;
  if (tool >= 0) {
    const device = catalogue[tool]!;
    const { grip, rotation } = meleePose(device.kind, t);
    return device.muzzle.clone().applyQuaternion(rotation).add(grip);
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
  elapsed = 0,
  leftCounter = false,
  window = m ? attacks[m][0] as number : 0,
) {
  const hit = extension(t),
    wind = s(t, 0, 0.19) * (1 - s(t, 0.19, 0.4)) + load;
  const side =
      m === "Jab" || m === "Hook" || (m === "Counter" && leftCounter)
        ? "L"
        : "R",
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

  layer.body.sample(
    g,
    stance,
    cycle(stance,elapsed),
    guard * (1 - evade),
  );
  if (guard > 0.7) layer.body.sample(g, "Check", 0.56, s(guard, 0.7, 1) * 0.86);
  const take = slash(m);
  if (take) {
    playSlash(g, layer, take, t);
    return g.getObjectByName("handR")!.getWorldPosition(new V());
  }
  if (isTool(m)) {
    // Device grips own the arms. Wind the torso behind the swing without
    // layering a straight punch over the two-handed hold.
    layer.save(g, ["chest", "lowerSpine", "neck"]);
    const swing = s(t, 0, .19) * (1 - s(t, .68, 1));
    const twist = (.76 * s(t, .17, .62) - .33) * swing * (m === "Swing" ? 1 : .52);
    g.getObjectByName("lowerSpine")!.rotateY(twist * .4);
    g.getObjectByName("chest")!.rotateY(twist * .6);
    g.getObjectByName("neck")!.rotateY(-twist * .7);
    return g.getObjectByName("handR")!.getWorldPosition(new V());
  }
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
  // Cut a real-time window around contact, keeping input buffering,
  // impact simulation and enemy wind-up on their own gameplay clocks.
  const phase = strike ? peak + (t - 0.48) * window / seconds(strike) : 0;
  if (strike)
    layer.body.sample(
      g,
      strike,
      phase,
      s(t, 0, 0.16) * (1 - s(t, 0.69, 1)),
      side === "L" && strike === "Straight",
    );
  layer.arms(g);
  if (evade > 0) accent(g, layer.saved, "Dodge", 0.48, evade);
  const twist =
    (side === "R" ? 1 : -1) * (m === "Heavy" ? 0.82 : 0.48);
  const chest = g.getObjectByName("chest")!;
  chest.rotateY(twist * (hit - wind) * (strike ? 0.18 : 1));
  chest.rotateX(-0.13 * hit - 0.32 * evade);
  chest.rotateZ(-0.39 * evade);
  for (const k of ["L", "R"]) {
    const sign = k === "R" ? 1 : -1,
      drive = both || (k === side && m !== "Kick") ? hit : 0;
    const p = new V(
      sign * (0.22 - drive * 0.14),
      1.12 +
        0.34 * guard +
        drive * (0.23 - 0.34 * guard) +
        (side === k ? 0.065 * wind : 0),
      -0.31 - 0.6 * drive + 0.14 * wind,
    );
    if (m === "Hook" && drive) p.x += drive * (t - 0.33) * 1.6;
    if (m === "Grapple") p.z += s(t, 0.46, 0.72) * 0.23;
    reach(
      g,
      k,
      g.localToWorld(p),
      Math.max(s(guard, 0, 0.53) * 0.86, drive * 0.97, wind * 0.55),
    );
  }
  if (m === "Counter") {
    chest.rotateY(
      (leftCounter ? 0.32 : -0.32) *
        (1 - hit) *
        s(t, 0, 0.16) *
        (1 - s(t, 0.6, 1)),
    );
    chest.rotateZ((leftCounter ? 0.17 : -0.17) * wind);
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
type Rival = {
  actor: Resident;
  layer: PoseLayer;
  boxing: Boxing;
  wait: number;
  beat: number;
  deflected?: number;
  heavy: boolean;
  connected: boolean;
  round: number;
  unseen: number;
  facing: number;
  pace: Travel;
  guard: number;
};
export class Fight {
  combo = new Combination();
  private readonly boxing = new Boxing();
  private slip = 1;
  private armed = false;
  layer = new PoseLayer();
  readonly rivals = new Map<number, Rival>();
  private elapsed = 0;
  private impactLeft = 0;
  private struck?: number;
  get hitstop() { return this.impactLeft; }
  private impact(id: number, cue: ImpactCue) {
    // Simulate a yielding contact. Both poses advance slightly, while
    // movement input and the rest of the street keep their normal clock.
    const duration = cue === "guard" ? .017 : cue === "jab" ? .033 :
      cue === "cross" ? .043 : .058;
    this.impactLeft = duration;
    this.struck = id;
    this.sound?.(cue);
    return duration;
  }
  private pace = { x: 0, z: 0 };
  private target?: Resident;
  private last?: T.Vector3;
  private landed = false;
  private leftCounter = false;
  private cooldown = 0;
  private hurt = 0;
  private lull = 0;
  private yaw = 0;
  private directed = false;
  get strikeHeading() {
    return isTool(this.combo.move) || (!this.armed && isPunch(this.combo.move))
      ? this.yaw : undefined;
  }
  // Turn the entire rig along the short arc. Reach the hit heading before
  // contact, even for a reversal or a direction added during wind-up.
  turnStrike(current: number, dt: number) {
    if (this.strikeHeading === undefined) return current;
    const c = this.combo;
    const remaining = attacks[c.move!][0] * ((isTool(c.move) && !slash(c.move) ? .28 : .40) - c.t);
    const error = angle(this.yaw - current);
    if (remaining <= dt) return current + error;
    const ease = T.MathUtils.clamp(error * (1 - Math.exp(-dt * 20)), -18 * dt, 18 * dt);
    const minimum = error * dt / remaining;
    return current + (Math.abs(ease) > Math.abs(minimum) ? ease : minimum);
  }
  guard = 0;
  attention = 0;
  opponent?: Resident;
  feedback = "";
  duration = 0;
  warning = "";
  get engaged() {
    return this.rivals.size > 0;
  }
  get label() {
    return (
      this.warning ||
      (this.duration > 0
        ? this.feedback
        : (this.combo.move ??
          (this.combo.charge
            ? "Charging"
            : this.combo.evade > 0
              ? "Dodge"
              : this.combo.guard
                ? "Block"
                : this.engaged && this.lull > 0.8
                  ? "Watching"
                  : "")))
    );
  }
  constructor(
    readonly life: Life,
    readonly hit: (h: Strike) => void,
    readonly clear: (a: T.Vector3, b: T.Vector3) => boolean,
    readonly report: (p: Resident) => void,
    readonly floor: (a: Resident) => number = () => 0,
    private sound?: (cue: ImpactCue | "land" | "cloth") => void,
  ) {}
  restore() {
    this.layer.restore();
    for (const r of this.rivals.values()) r.layer.restore();
  }
  reset() {
    this.restore();
    this.rivals.clear();
    this.impactLeft = 0;
    this.struck = undefined;
    this.boxing.reset();
    this.target = this.opponent = undefined;
    this.combo = new Combination();
    this.last = undefined;
    this.guard =
      this.attention =
      this.lull =
      this.duration =
      this.cooldown =
      this.hurt =
        0;
    this.warning = "";
  }
  note(label: string) {
    this.feedback = label;
    this.duration = 0.32;
  }
  private base(a: Resident) {
    return new V(a.x, this.floor(a), a.z);
  }
  private available(a: Resident) {
    return (
      a.enabled &&
      a.aboard < 0 &&
      !this.life.crowd.states.get(a.id)?.fall?.active
    );
  }
  private join(a: Resident) {
    if (this.rivals.has(a.id)) return;
    this.rivals.set(a.id, {
      actor: a,
      layer: new PoseLayer(),
      boxing: new Boxing(),
      wait: 1.18 + 0.29 * this.rivals.size,
      beat: -1,
      heavy: false,
      connected: false,
      round: 0,
      unseen: 0,
      facing: a.yaw,
      pace: { x: 0, z: 0 },
      guard: 0,
    });
  }
  private react(a: Resident, p: T.Vector3) {
    // Witnesses may defend a companion. Nobody becomes an automatic
    // target just because they happened to walk past the camera.
    for (const b of this.life.people) {
      if (
        b === a ||
        !this.available(b) ||
        this.rivals.has(b.id) ||
        distance(b, a) > 5
      )
        continue;
      const ally =
        (b.role === "chat" && a.role === "chat") ||
        b.anger > 0 ||
        (b.role !== "wait" && b.temperament > 0.62);
      if (
        ally &&
        this.rivals.size < 4 &&
        distance(a, b) < 3.8 &&
        this.clear(p, this.base(b))
      ) {
        this.join(b);
      } else {
        b.attention = 1.45;
        b.notice = { x: a.x, z: a.z };
        b.alarm = Math.max(b.alarm, 0.6);
      }
    }
  }
  private pick(p: T.Vector3, heading: number, range: number, cone = 1.3) {
    let best: Resident | undefined,
      score = Infinity;
    for (const a of this.life.people) {
      if (!this.available(a) || (this.engaged && !this.rivals.has(a.id)))
        continue;
      const d = distance(a, p);
      if (d > range) continue;
      const turn = Math.abs(angle(facing(p, a) - heading));
      if (turn > cone || !this.clear(p, this.base(a))) continue;
      // Keep a combo on the same opponent through small sidesteps.
      // An explicit direction still selects the closest line of attack.
      const continuity = this.opponent === a && cone > .5 && turn < .85;
      const value = d * .64 + turn - (continuity ? .42 : 0);
      if (value < score) {
        best = a;
        score = value;
      }
    }
    return best;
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
    const contactTime = Math.min(dt, this.impactLeft);
    this.impactLeft -= contactTime;
    const motionDt = dt - .87 * contactTime;
    const affected = this.struck;
    this.elapsed += motionDt;
    this.armed = !!tool;
    this.duration -= dt;
    this.cooldown -= dt;
    this.attention = Math.max(0, this.attention - dt);
    this.lull += dt;
    this.hurt -= dt;
    this.warning = "";
    const sprint = keys.has("ShiftLeft") || keys.has("ShiftRight");
    const intent = Math.hypot(goal.x, goal.z);
    const heading = intent > 0.28 ? Math.atan2(-goal.x, -goal.z) : yaw;
    const start = c.tick(motionDt, keys, speed, tool);
    if (c.move && c.t > 0.76 && !this.landed && this.duration <= 0) {
      this.note("Miss");
      c.chain = 0;
    }
    // The last 11% of a fitted punch has already blended back to guard.
    // Let a sprint leave on that first free pose, including after hitstop.
    const recovered = !c.move || (isPunch(c.move) && this.landed && c.t >= .89);
    if (!start && sprint && intent > 0 && recovered && !c.guard && c.evade <= 0) {
      // Let the guard lower over the first running step without locking yaw.
      const release = this.guard * Math.exp(-dt * 17);
      if (this.engaged || this.attention > 0) this.reset();
      this.guard = release;
      return;
    }
    for (const [id, r] of this.rivals) {
      const a = r.actor;
      r.unseen = this.clear(p, this.base(a)) ? 0 : r.unseen + dt;
      if (!this.available(a) || distance(p, a) > 5.7 || r.unseen > 0.92) {
        r.layer.restore();
        this.rivals.delete(id);
        if (this.opponent === a) this.opponent = undefined;
        if (this.target === a) this.target = undefined;
      }
    }
    if (start) this.landed = false;
    const punching = !tool && isPunch(c.move);
    const swinging = isTool(c.move);
    const steer = (punching || swinging) && c.move !== "Counter" && intent > .28 &&
      (start || (c.t < .24 && (!this.directed || Math.abs(angle(heading - this.yaw)) > .015)));
    if (start || steer) {
      // The stick chooses the strike, even with a previous opponent nearby.
      // A released direction stays latched until the next strike.
      this.directed = steer;
      this.target = this.pick(p, heading, tool ? 2.25 : 1.73, steer ? .32 : 1.3);
      // Cap automatic turning. A target at the edge of the cone must
      // not pull a forward swing sideways through a crowd.
      this.yaw = !steer && this.target
        ? heading + T.MathUtils.clamp(angle(facing(p,this.target)-heading),-.78,.78)
        : heading;
      if (this.target) this.opponent = this.target;
      this.last = undefined;
    }
    if (!c.move) this.target = undefined;
    if (!this.opponent || (!c.move && !this.rivals.has(this.opponent.id)))
      this.opponent = this.rivals.values().next().value?.actor;
    if (start || c.guard || c.charge || c.evade > 0) {
      this.attention = 1.22;
      this.lull = 0;
    }
    if (this.engaged) this.attention = 0.74;
    if (punching || swinging) {
      // Use the input to aim, not to strafe under the planted boxing pose.
      // A short forward step is allowed. The target approach below handles range.
      const step = this.directed && !this.target
        ? Math.min(intent, 1.25) * (1 - s(c.t, .18, .44)) : 0;
      goal.x = -Math.sin(this.yaw) * step;
      goal.z = -Math.cos(this.yaw) * step;
    } else if (c.guard || c.move || c.charge) {
      goal.x *= 0.45;
      goal.z *= 0.45;
    }
    if (c.evade > 0) {
      const dodge = intent > 0.28 ? heading : yaw - Math.PI / 2;
      this.slip = Math.sin(yaw-dodge)>=0 ? 1 : -1;
      const k = 4.7 * Math.sin((Math.PI * c.evade) / 0.42);
      goal.x = -Math.sin(dodge) * k;
      goal.z = -Math.cos(dodge) * k;
    }
    this.boxing.move(dt,speed,!!c.move || c.evade>0);
    if (c.move && this.target && this.available(this.target)) {
      const a = this.target,
        d = distance(a, p);
      if (mixamoActive && !tool && isPunch(c.move)) {
        // Follow the recovering opponent with a short, collision-resolved
        // step. Stop driving before contact and allow a genuine escape.
        const front = facing(p,a);
        const delta = angle(front-this.yaw);
        if (!this.directed && c.t<.44 && Math.abs(delta)<.62)
          this.yaw += T.MathUtils.clamp(delta,-dt*6,dt*6);
        const gain = s(c.t,0,.12)*(1-s(c.t,.28,.46));
        // Leave room for a long lead hand. The hook closes the distance.
        const range=c.move==="Jab" ? 1.01 : c.move==="Cross" ? .875 : c.move==="Hook" ? .847 : .89;
        if (gain>0 && d>range && d<1.48 && Math.abs(delta)<.65 && this.clear(p,this.base(a))) {
          const k=Math.min(1.82,(d-range)*12)*gain;
          goal.x -= Math.sin(this.yaw) * k;
          goal.z -= Math.cos(this.yaw) * k;
        }
      } else if (c.t < 0.35 && d > 1.01 && this.clear(p, this.base(a))) {
        const k = Math.min(2.7, (d - 1) * 8);
        goal.x += ((a.x - p.x) / d) * k;
        goal.z += ((a.z - p.z) / d) * k;
      }
      this.resolve(p, a);
    }
    for (const r of this.rivals.values())
      this.updateRival(r, r.actor.id === affected ? motionDt : dt, p, yaw);
    const alert = this.warning || this.lull < 0.85;
    // Once a missed strike has recovered, jogging away should release
    // the guard. Keep an intentional block and an active duel intact.
    const departing = !this.engaged && !c.move && !c.guard && !c.charge &&
      c.evade <= 0 && intent > .28 && speed > 1.5;
    const pressure = departing ? 0 : c.guard
      ? 1
      : this.attention > 0
        ? alert
          ? 0.69
          : 0.47 + 0.053 * Math.sin(cycle("BoxIdle",this.elapsed) * 12)
        : 0;
    this.guard = T.MathUtils.damp(
      this.guard,
      this.hurt > 0 ? 0 : pressure,
      departing || pressure > this.guard ? 17 : 8,
      dt,
    );
    this.pace = { x: goal.x, z: goal.z };
  }
  private resolve(p: T.Vector3, a: Resident) {
    const c = this.combo,
      m = c.move!;
    const point = contact(m, c.t);
    if (m === "Counter" && this.leftCounter) point.x *= -1;
    if (this.directed && mixamoActive && isPunch(m)) {
      // Match the small lateral wrist adjustment in finishPunch. Never
      // extend the forward sweep or rotate back toward the old opponent.
      const lateral = (a.x - p.x) * Math.cos(this.yaw) - (a.z - p.z) * Math.sin(this.yaw);
      point.x += T.MathUtils.clamp(lateral - point.x, -.12, .12) * extension(c.t);
    }
    point.applyAxisAngle(vertical, this.yaw).add(p);
    const prev = this.last ?? point;
    this.last = point;
    const target = this.base(a);
    if (this.landed || !c.active || !this.clear(p, target)) return;
    // Test the moving barrel as well as its tip. At close range the tip
    // can already be beyond the opponent when the swing reaches the ribs.
    const cut = slash(m);
    const radius = cut ? .31 : mixamoActive && isPunch(m) ? .245 : isTool(m) ? .46 : .42;
    if (!connects(prev,point,target,radius)) {
      if (!cut) return;
      const {grip} = meleePose(m === "Swing" ? "swing" : "baton",c.t);
      grip.applyAxisAngle(vertical,this.yaw).add(p).lerp(point,.16);
      if (!connects(grip,point,target,radius)) return;
    }
    this.landed = true;
    const rival = this.rivals.get(a.id);
    const block =
      rival && rival.guard > 0.77 && m !== "Grapple" && m !== "Counter";
    const force = block
      ? c.strength * 0.18
      : m === "Hook" && c.chain >= 3
        ? Math.max(3.66, c.strength)
        : c.strength;
    const delay = cut ? this.impact(a.id, block ? "guard" : m === "Swing" ? "heavy" : "cross") :
      isPunch(m) ? this.impact(a.id, block ? "guard" :
      m === "Jab" ? "jab" : m === "Cross" ? "cross" : "heavy") : 0;
    if (!delay) this.sound?.(block ? "cloth" : "land");
    this.report(a);
    const v = target.sub(p).setY(0).normalize();
    this.life.crowd.strike(a.id, { x: v.x, z: v.z, strength: force }, delay);
    this.note(
      block ? "Deflected" : force >= 3.55 ? "Knockdown" : m + " · contact",
    );
    if (!rival) {
      if (a.role === "chat" || a.temperament > 0.4 || a.anger > 0) this.join(a);
      else a.alarm = 2.5;
      this.react(a, p);
    } else if (!block) {
      rival.deflected = undefined;
      rival.beat = -1;
      rival.wait = 0.82;
    }
    if (isPunch(m) && m!=="Heavy" && force<3.55)
      this.rivals.get(a.id)?.boxing?.impact(this.elapsed,!!block);
  }
  private updateRival(r: Rival, dt: number, p: T.Vector3, yaw: number) {
    const a = r.actor,
      c = this.combo,
      d = distance(p, a);
    if (r.unseen > 0 || this.life.crowd.states.get(a.id)?.lock) {
      r.beat = -1;
      r.wait = Math.max(0.46, r.wait);
      return;
    }
    a.alarm = a.talk = 0;
    a.pause = 0.26;
    this.life.crowd.held.add(a.id);
    r.wait -= dt;
    const toward = facing(a, p);
    if (r.beat < 0 && d < 1.55 && this.cooldown <= 0 && r.wait <= 0) {
      r.beat = 0;
      r.connected = false;
      r.heavy = (r.round++ + a.id) % 3 === 0;
      r.facing = toward;
      this.cooldown = (r.heavy ? 1.33 : 1.05) + 0.08 * (a.id % 3);
    }
    const winding = r.beat >= 0;
    a.yaw +=
      angle((winding ? r.facing : toward) - a.yaw) * Math.min(1, dt * 12);
    // Don't add an AI retreat on top of the crowd impact impulse.
    const recovering = mixamoActive && r.boxing?.responding(this.elapsed);
    const waitForOpening = !winding && (r.wait > 0.4 || this.cooldown > 0.23);
    const reach = waitForOpening ? 1.34 + 0.16 * (a.id % 3) : 0.93;
    const forward = T.MathUtils.clamp(
      (d - reach) * 4,
      -1.08,
      winding ? 1.45 : 2,
    );
    const side = waitForOpening && d < 2.65 ? (a.id % 2 ? 1 : -1) * 0.65 : 0;
    const v = new V(
      -Math.sin(a.yaw) * forward + Math.cos(a.yaw) * side,
      0,
      -Math.cos(a.yaw) * forward - Math.sin(a.yaw) * side,
    );
    for (const b of this.rivals.values())
      if (b !== r) {
        const gap = distance(a, b.actor);
        if (gap < 1.04 && gap > 0.001)
          v.addScaledVector(
            new V(a.x - b.actor.x, 0, a.z - b.actor.z),
            ((1.04 - gap) * 4) / gap,
          );
      }
    if (recovering || (winding && r.beat > 0.46)) v.setScalar(0);
    this.life.crowd.adjust(a, v, dt);
    r.pace = { x: v.x, z: v.z };
    r.boxing?.move(dt,v.length(),winding);
    r.guard = T.MathUtils.damp(
      r.guard,
      !winding && r.round % 3 === 1 && r.wait > 0.76 ? 0.95 : 0.63,
      12,
      dt,
    );
    if (!winding) return;
    const duration = r.heavy ? 1.46 : 1.08;
    r.beat += dt / duration;
    if (r.beat < 0.51 && !r.connected) {
      const ang = angle(facing(p, a) - yaw);
      const dir =
        Math.abs(ang) > 2.37
          ? "Behind"
          : Math.abs(ang) < 0.54
            ? "Front"
            : ang > 0
              ? "Left"
              : "Right";
      this.warning = dir + (r.heavy ? " · Dodge" : " · Counter");
      this.lull = 0;
      const free = !c.move || c.t > 0.58;
      if (
        !r.heavy &&
        free &&
        r.beat > 0.22 &&
        c.parry > 0 &&
        d < 1.44 &&
        Math.abs(angle(toward - r.facing)) < 0.79
      ) {
        c.parry = 0;
        c.queued = undefined;
        c.move = "Counter";
        c.time = c.power = 0;
        c.guard = false;
        this.directed = false;
        this.leftCounter = ang > 0;
        this.target = this.opponent = a;
        this.yaw = facing(p, a);
        this.landed = false;
        this.last = undefined;
        // The parry consumes the hit. Let the incoming fist finish its
        // arc into the cover until the return interrupts it.
        if (mixamoActive && !this.armed)
          r.deflected = this.elapsed - r.beat * duration;
        r.beat = -1;
        r.wait = 1.35;
        this.sound?.("cloth");
        this.note("Counter");
        this.warning = "";
        return;
      }
    }
    if (!r.connected && r.beat >= 0.49 && r.beat <= 0.64) {
      const base = this.base(a);
      const fist = contact(r.heavy ? "Heavy" : "Cross", r.beat)
        .applyAxisAngle(vertical, r.facing)
        .add(base);
      if (connects(fist, fist, p, c.guard ? 0.54 : 0.43)) {
        r.connected = true;
        if (c.evade > 0) this.note("Evaded");
        else if (c.guard && !r.heavy) {
          this.impact(a.id, "guard");
          this.boxing.impact(this.elapsed,true);
          this.note("Blocked");
        } else {
          const v = p.clone().sub(base).setY(0).normalize();
          this.impact(a.id, r.heavy ? "heavy" : "cross");
          this.hit({ x: v.x, z: v.z, strength: r.heavy ? 3.64 : 1.4 });
          if (!r.heavy && Math.abs(angle(facing(p,a)-yaw))<.84)
            this.boxing.impact(this.elapsed,false);
          this.hurt = 0.29;
          this.note("Hit");
          c.move = c.queued = undefined;
          c.charge = c.chain = 0;
        }
      }
    }
    if (r.beat >= 1) {
      r.wait = 1.1 + 0.31 * (a.id % 3);
      r.beat = -1;
    }
  }
  draw(g: T.Group, attach?: () => T.Vector3 | undefined) {
    const c = this.combo;
    const captured = mixamoActive && !this.armed && c.move!=="Grapple" &&
      (!c.move || isPunch(c.move) || c.move==="Kick" || c.move==="Push");
    const reacting = captured && this.boxing.responding(this.elapsed);
    if (this.guard < 0.002 && !c.move && !this.engaged && !reacting) return;
    if (captured && (this.hurt<=0 || reacting))
      this.boxing.draw(g,this.layer,this.elapsed,this.guard,c.move,c.t,
        c.move ? attacks[c.move][0] : 0,c.charge,c.evade,this.leftCounter,this.slip);
    else if (this.hurt <= 0)
      pose(
        g,
        this.layer,
        c.move,
        c.t,
        this.guard,
        c.evade > 0 ? Math.sin((Math.PI * c.evade) / 0.42) : 0,
        c.charge,
        this.pace,
        this.elapsed,
        this.leftCounter,
      );
    attach?.();
    for (const r of this.rivals.values()) {
      const enemy = this.life.actorFor(r.actor),
        state = this.life.crowd.states.get(r.actor.id);
      if (!enemy?.visible || state?.fall?.active || r.unseen > 0 ||
          (state?.lock && !(mixamoActive && r.boxing?.responding(this.elapsed))))
        continue;
      const strike = r.beat < 0 ? undefined : r.heavy ? "Heavy" : "Cross";
      if (mixamoActive && r.boxing) {
        const follow = r.deflected === undefined ? 1 : (this.elapsed-r.deflected)/1.08;
        const parried = !strike && follow<1;
        r.boxing.draw(enemy,r.layer,this.elapsed,r.guard,parried ? "Cross" : strike,
          parried ? follow : Math.max(0,r.beat),
          r.heavy ? 1.46 : 1.08,0,0,false,1);
        if (strike) finishPunch(enemy,strike,r.beat,false,g,c.guard && !r.heavy);
        if (parried && c.move==="Counter" && r.actor===this.target) {
          // Guide the incoming wrist along the outer edge of the cover.
          const side = this.leftCounter ? 1 : -1;
          const deflection = g.localToWorld(new V(side*.20,1.39,-.49));
          reach(enemy,"R",deflection,s(follow,.31,.42)*(1-s(follow,.54,.7)));
        }
        continue;
      }
      pose(
        enemy,
        r.layer,
        strike,
        Math.max(0, r.beat),
        r.guard,
        0,
        0,
        r.pace,
        this.elapsed + r.actor.id * 0.17,
        false,
        r.heavy ? 1.46 : 1.08,
      );
    }
    if (captured && isPunch(c.move)) {
      const target=this.target && this.life.actorFor?.(this.target);
      const cover=this.target && this.rivals.get(this.target.id)?.guard;
      finishPunch(g,c.move,c.t,this.leftCounter,target,c.move!=="Counter" && (cover??0)>.77);
    }
  }
}
