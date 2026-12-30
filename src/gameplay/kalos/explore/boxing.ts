import { MathUtils, Quaternion, Vector3 as V, type Group } from "three";
import { cycle, interval, once, seconds } from "../../kalagun/cast/source-time";
import type { RigFit } from "../../kalagun/cast/stance";
import { solve } from "./contact";
import { reach, type PoseLayer } from "./pose";

const { smoothstep: ease, lerp, clamp } = MathUtils;

// Key of maximum forward wrist travel, measured after fitting to the Creator.
// The cross starts on the return of the lead hand in the two-punch capture.
const punches = {
  Jab: ["LeadJab", 11, false],
  Cross: ["RearCross", 21, false],
  Hook: ["LeadHook", 15, false],
  Heavy: ["BodyBlow", 15, true],
  Rush: ["LongJab", 15, false],
  Counter: ["ReturnPunch", 12, true],
} as const;

export type Punch = keyof typeof punches;
export function isPunch(m?: string): m is Punch {
  return !!m && Object.hasOwn(punches,m);
}

// Both clocks share the impact cue. The attack window can be longer than
// the wind-up of the source. Wait in a moving guard until its first key.
export function punchSample(m: Punch, t: number, window: number, left = false) {
  const [name,key,mirror] = punches[m];
  const age = interval(name,0,key) + (t-.48)*window;
  const weight = ease(t,0,.18) * ease(age,0,.075) * (1-ease(t,.68,1));
  return { name, phase:once(name,age), weight, mirror:mirror && !(m==="Counter" && left) };
}

// Use the same cue for the sweep and the small reach correction. Apply
// the wrist correction only at extension. The capture owns the return.
export function punchPoint(m: Punch, t: number) {
  const side = m==="Jab" || m==="Hook" || m==="Rush" ? -1 : 1;
  const hit = ease(t,.24,.48) * (1-ease(t,.5,.78));
  const arc = m==="Hook" ? .47*(ease(t,.28,.60)-.59) : 0;
  const y = m==="Heavy" ? 1.07 : m==="Hook" ? 1.32 : 1.40;
  return new V(side*(.19-.15*hit)+arc, lerp(1.33,y,hit), -.32-.53*hit);
}

export function kickPoint(t: number) {
  // Lift the thigh, unfold the shin, then bring the heel back under the knee.
  const chamber = ease(t,.04,.34)*(1-ease(t,.66,.98));
  const extend = ease(t,.30,.48)*(1-ease(t,.53,.75));
  return new V(.115, .10+.45*chamber+.44*extend, .18-.45*chamber-.61*extend);
}

type Response = { name: "CoverHit" | "HeadRecoil"; start: number };
export class Boxing {
  private response?: Response;
  private step = 0;

  impact(elapsed: number, blocked: boolean) {
    this.response = { name:blocked ? "CoverHit" : "HeadRecoil", start:elapsed };
  }
  reset() {
    this.response = undefined;
    this.step = 0;
  }
  responding(elapsed: number) {
    return !!this.response && elapsed-this.response.start < .68;
  }
  move(dt: number, speed: number, interrupt = false) {
    if (interrupt) this.response = undefined;
    this.step = MathUtils.damp(this.step,ease(speed,.12,.61),19,dt);
  }
  draw(g: Group, layer: PoseLayer, elapsed: number, guard: number,
      move: string | undefined, t: number, window: number, load: number,
      evade: number, leftCounter: boolean, slip: number) {
    const body = layer.body;
    const bone = (n:string)=>g.getObjectByName(n)!;
    const fit: RigFit = g.userData.fit;
    const local = (n:string)=>g.worldToLocal(bone(n).getWorldPosition(new V()));
    const response = this.response;
    const age = response ? elapsed-response.start : 0;
    const reacting = !!response && !move && evade<=0 && age<.68;
    const pressure = Math.max(ease(guard,0,.50),reacting ? 1-ease(age,.34,.68) : 0);
    const planted = 1-this.step;
    if (pressure<=0) return;
    body.sample(g,"FightGuard",cycle("FightGuard",elapsed),pressure,false,planted);
    const cover = ease(guard,.71,.97);
    const drive = isPunch(move) ? punchSample(move,t,window,leftCounter) : undefined;
    const strike = drive?.weight ?? 0;
    const chest = bone("chest");
    if (drive && strike>0) {
      body.sample(g,drive.name,drive.phase,strike,drive.mirror,planted);
    }
    if (move==="Push") {
      const age = .34*seconds("Shove") + (t-.48)*window;
      body.sample(g,"Shove",once("Shove",age),ease(t,0,.20)*(1-ease(t,.67,1)),false,planted);
    }
    if (reacting) {
      const block = response.name==="CoverHit";
      const w = ease(age,0,.07)*(1-ease(age,.34,.68));
      // The full block is a deep backward sway. Keep the guard between
      // the face and the incoming hand, and let the chest take the load.
      body.sample(g,response.name,once(response.name,age),w*(block ? .38 : .72),false,planted);
    }
    const kick = move==="Kick" ? ease(t,0,.28)*(1-ease(t,.69,1)) : 0;
    const dodge = Math.sin(Math.PI*clamp(evade/.42,0,1));
    const sway = bone("sway");
    const wind = load*(1-strike);
    const deflect = move==="Counter" ? ease(t,0,.1)*(1-ease(t,.32,.52)) : 0;
    chest.rotateY(.38*wind+(leftCounter?1:-1)*.32*deflect);
    chest.rotateX(.19*kick-.16*dodge-.10*wind);
    chest.rotateZ(-.32*slip*dodge+.10*kick);
    sway.position.y -= (.04*wind+.068*dodge)*pressure;
    sway.position.x += .045*slip*dodge-.105*kick;
    sway.position.z -= .15*kick;
    sway.position.y += .037*kick;
    const frame = g.getWorldQuaternion(new Quaternion());
    for (const side of ["L","R"]) {
      const sign = side==="R" ? 1 : -1;
      const lead = side==="L";
      const block = Math.max(cover*(1-strike),lead!==leftCounter ? deflect : 0);
      if (block>0)
        reach(g,side,g.localToWorld(new V((.148-.064*deflect)*sign,1.465,(lead?-.353:-.294)-.11*deflect)),block*.95);
      if (move==="Push") {
        const extension = ease(t,.21,.48)*(1-ease(t,.54,.84));
        reach(g,side,g.localToWorld(new V(.165*sign,1.32,-.78)),extension*.69);
      }
      if (isPunch(move)) {
        const active = move==="Counter" ? leftCounter : move==="Jab" || move==="Hook" || move==="Rush";
        if (active===lead) {
          const p=punchPoint(move,t);
          if (move==="Counter" && leftCounter) p.x *= -1;
          const contact = ease(t,.32,.47)*(1-ease(t,.51,.64));
          reach(g,side,g.localToWorld(p),contact*.62);
        }
      }
      // Keep the lead foot under the guard. While walking or slipping,
      // the live locomotion layer supplies the moving support instead.
      const foot = bone("foot"+side);
      const orientation = foot.getWorldQuaternion(new Quaternion());
      const ankle = local("foot"+side);
      const pos = new V(lead?-.15:.13,fit.ankle,lead?-.20:.24);
      const leg = Math.max(planted*pressure,lead ? 0 : kick);
      if (!lead && kick>0) pos.lerp(kickPoint(t),kick);
      const pivot = lead ? -.23-.40*kick : .34-.19*strike;
      const turn = new Quaternion().setFromAxisAngle(new V(0,1,0),pivot);
      if (!lead && kick>0) turn.multiply(new Quaternion().setFromAxisAngle(new V(1,0,0),.48*kick));
      const pole = new V(sign*.19,.15,-1).applyQuaternion(frame);
      solve(bone("hip"+side),bone("knee"+side),foot,
        g.localToWorld(ankle.lerp(pos,leg)),pole,leg);
      const shoe = orientation.slerp(frame.clone().multiply(turn),leg);
      foot.quaternion.copy(foot.parent!.getWorldQuaternion(new Quaternion()).invert().multiply(shoe));
    }
  }
}
