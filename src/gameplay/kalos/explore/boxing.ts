import { MathUtils, Quaternion, Vector3 as V, type Group } from "three";
import { cycle, interval, once, seconds } from "../../kalagun/cast/source-time";
import type { RigFit } from "../../kalagun/cast/stance";
import { RingStep } from "./ring-step";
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
  const weight = ease(t,0,.18) * ease(age,0,.075) * (1-ease(t,.61,.89));
  return { name, phase:once(name,age), weight, mirror:mirror && !(m==="Counter" && left) };
}

// Use the same cue for the sweep and the small reach correction. Apply
// the wrist correction only at extension. The capture owns the return.
export function punchPoint(m: Punch, t: number) {
  const side = m==="Jab" || m==="Hook" || m==="Rush" ? -1 : 1;
  const hit = ease(t,.24,.48) * (1-ease(t,.5,.78));
  const arc = m==="Hook" ? .47*(ease(t,.28,.60)-.59) : 0;
  const y = m==="Heavy" ? 1.07 : m==="Hook" ? 1.32 : 1.40;
  return new V(side*(.19-.15*hit)+arc, lerp(1.33,y,hit), -.32-.57*hit);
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
  private feet = new RingStep();
  private last = -1;
  private entered = -1;
  private angles = new Map<string,Quaternion>();
  private offset = new V();

  impact(elapsed: number, blocked: boolean) {
    this.response = { name:blocked ? "CoverHit" : "HeadRecoil", start:elapsed };
  }
  reset() {
    this.response = undefined;
    this.step = 0;
    this.feet.clear();
    this.last = -1;
  }
  responding(elapsed: number) {
    return !!this.response && elapsed-this.response.start < .68;
  }
  move(dt: number, speed: number, interrupt = false) {
    if (interrupt) this.response = undefined;
    this.step = MathUtils.damp(this.step,ease(speed,1.92,2.72),19,dt);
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
    if(this.last<0 || elapsed-this.last>.14) this.entered=elapsed;
    const onset=ease(elapsed-this.entered+.016,0,move ? .19 : .27);
    const pressure = Math.max(ease(guard,0,.58),reacting ? 1-ease(age,.34,.68) : 0)*onset;
    const planted = 1-this.step;
    if (pressure<=0) return;
    body.sample(g,"FightGuard",cycle("FightGuard",elapsed),pressure,false,planted);
    const cover = ease(guard,.68,.99)*onset*onset;
    const drive = isPunch(move) ? punchSample(move,t,window,leftCounter) : undefined;
    const strike = (drive?.weight ?? 0)*ease(elapsed-this.entered+.016,0,.145);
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
      body.sample(g,response.name,once(response.name,age),w*(block ? .38 : .64),false,planted);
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
    // Push from the rear leg, rotate through the hips, then unwind through
    // the ribs. The hook transfers weight back across the lead foot.
    const punch = isPunch(move);
    const leadHand = move==="Counter" ? leftCounter : move==="Jab" || move==="Hook" || move==="Rush";
    const turn = leadHand ? -1 : 1;
    const weight = (a:number,b:number,c:number,d:number) =>
      punch ? ease(t,a,b)*(1-ease(t,c,d)) : 0;
    const loadUp=weight(0,.17,.18,.36);
    const hips=weight(.11,.40,.49,.89);
    const driveOut=weight(.16,.46,.53,.92);
    const twist=move==="Hook" ? .28 : move==="Cross" || move==="Heavy" ? .21 : .13;
    const jab=move==="Jab", hook=move==="Hook", cross=move==="Cross";
    const lean=jab ? .129 : cross ? .24 : hook ? .30 : move==="Heavy" ? .22 : .14;
    const driveDistance=jab ? .108 : cross ? .188 : hook ? .219 : .15;
    const pelvis=bone("pelvis");
    pelvis.rotateY(turn*twist*(hips-.43*loadUp));
    chest.rotateY(turn*.11*(driveOut-.55*loadUp));
    chest.rotateX(-lean*driveOut);
    bone("neck").rotateX(lean*.52*driveOut);
    if(punch) bone(leadHand?"clavicleL":"clavicleR").rotateY(turn*(hook?.12:.18)*driveOut);
    bone("neck").rotateY(-turn*.16*driveOut);
    sway.position.z+=.033*loadUp-driveDistance*driveOut;
    sway.position.x+=turn*(.044*loadUp-(hook?.084:.055)*hips);
    sway.position.y+=.025*driveOut-.029*loadUp;
    // Keep the torso and arm chain continuous when the input buffer takes
    // the outgoing punch straight into the next wind-up.
    const dt=elapsed-this.last;
    const retain=this.last>=0 && dt>0 && dt<.12 ? Math.exp(-dt*22) : 0;
    this.last=elapsed;
    for(const n of ["pelvis","lowerSpine","spine","chest","neck","head",
      "clavicleL","clavicleR","shoulderL","shoulderR","elbowL","elbowR","handL","handR"]) {
      const q=bone(n).quaternion;
      const old=this.angles.get(n);
      if(old) old.copy(q.slerp(old,retain));
      else this.angles.set(n,q.clone());
    }
    this.offset.copy(sway.position.lerp(this.offset,Math.sqrt(retain)));
    const frame = g.getWorldQuaternion(new Quaternion());
    const entry=move==="Jab" || move==="Rush" ? .10*weight(.01,.25,.58,.95) : 0;
    const marks=this.feet.sample(g,elapsed,fit.ankle,entry,planted>.48 && pressure>.40);
    const head=bone("head").getWorldPosition(new V());
    const torso=chest.getWorldQuaternion(new Quaternion());
    for (const side of ["L","R"]) {
      const sign = side==="R" ? 1 : -1;
      const lead = side==="L";
      // Carry the guard with the ribcage and jaw. The non-striking arm
      // stays near the face while the punching shoulder moves through.
      const shield=lead!==leftCounter ? deflect : 0;
      const guardWeight=Math.max(cover*(1-strike),lead!==leadHand ? strike*.74 : 0);
      if (guardWeight>0) {
        const target=new V(.14*sign,.02,lead?-.235:-.19).applyQuaternion(torso).add(head);
        reach(g,side,target,.84*guardWeight);
      }
      if (shield>0) reach(g,side,g.localToWorld(new V(.082*sign,1.405,-.46)),shield);
      if (move==="Push") {
        const extension = ease(t,.21,.48)*(1-ease(t,.54,.84));
        reach(g,side,g.localToWorld(new V(.165*sign,1.32,-.78)),extension*.69);
      }
      // Pivot around the ball of the pressing foot as the heel rises.
      const foot = bone("foot"+side);
      const orientation = foot.getWorldQuaternion(new Quaternion());
      const ankle = local("foot"+side);
      const pos = marks[lead?0:1]!;
      const leg = Math.max(planted*pressure,lead ? 0 : kick);
      if (!lead && kick>0) pos.lerp(kickPoint(t),kick);
      const pivotWeight=hips*(lead ? (move==="Hook" ? 1 : 0) : (leadHand ? .38 : 1));
      const pivot = lead ? -.23-.40*kick+.42*pivotWeight : .34-.53*pivotWeight;
      const turn = new Quaternion().setFromAxisAngle(new V(0,1,0),pivot);
      if (pivotWeight>0) {
        const toe=new V(0,-fit.ankle,-.135);
        const start=toe.clone().applyAxisAngle(new V(0,1,0),lead?-.23:.34);
        turn.multiply(new Quaternion().setFromAxisAngle(new V(1,0,0),-.39*pivotWeight));
        pos.add(start.sub(toe.applyQuaternion(turn)));
      }
      if (!lead && kick>0) turn.multiply(new Quaternion().setFromAxisAngle(new V(1,0,0),.48*kick));
      const pole = new V(sign*.19,.15,-1).applyQuaternion(frame);
      solve(bone("hip"+side),bone("knee"+side),foot,
        g.localToWorld(ankle.lerp(pos,leg)),pole,leg);
      const shoe = orientation.slerp(frame.clone().multiply(turn),leg);
      foot.quaternion.copy(foot.parent!.getWorldQuaternion(new Quaternion()).invert().multiply(shoe));
    }
  }
}

// Both rigs have finished posing here. Aim at the visible chin or ribs,
// including the target's recoil and height, with a two-link reach limit.
export function finishPunch(g: Group, m: Punch, t: number, left: boolean, target?: Group, covered=false) {
  const w=ease(t,.21,.44)*(1-ease(t,.51,.74));
  if(w<=0) return;
  const lead=m==="Counter" ? left : m==="Jab" || m==="Hook" || m==="Rush";
  const side=lead ? "L" : "R";
  const bone=(n:string)=>g.getObjectByName(n+side)!;
  const shoulder=bone("shoulder").getWorldPosition(new V());
  const mark=target?.getObjectByName(covered ? (lead?"handR":"handL") : m==="Heavy"?"chest":"head");
  const goal=punchPoint(m,t);
  if (m==="Counter" && left) goal.x*=-1;
  g.localToWorld(goal);
  let impact: V | undefined;
  if(mark && target?.visible) {
    const point=mark.getWorldPosition(new V());
    // Off-centre, height-relative marks. Only the charged body shot
    // aims below the jaw. A guarded hit still meets the defending hand.
    if(!covered) point.add(new V(m==="Hook"?-.073:m==="Cross"?.035:-.019,
      m==="Heavy"?-.03:m==="Hook"?-.018:m==="Cross"?-.044:-.031,0)
      .applyQuaternion(g.getWorldQuaternion(new Quaternion())));
    const aim=g.worldToLocal(point.clone());
    if(aim.z<-.25 && Math.abs(aim.x)<.53 && aim.z> -1.37) {
      const direction=point.clone().sub(shoulder).normalize();
      const arc=m==="Hook" ? clamp((t-.46)*1.56,-.25,.19) : 0;
      impact=point.clone();
      // Longer arms can carry the fist a little deeper into the jaw line.
      const palm=.078-clamp((bone("hand").position.length()-.257)*2.15,0,.032);
      point.addScaledVector(direction,-(palm+(covered ? .05 : m==="Hook"?.052:.073)));
      point.add(new V(arc,0,0).applyQuaternion(g.getWorldQuaternion(new Quaternion())));
      goal.lerp(point,ease(t,.26,.43)*(1-ease(t,.54,.70)));
    }
  }
  const arm=bone("elbow"), wrist=bone("hand");
  const elbow=arm.getWorldPosition(new V());
  const length=shoulder.distanceTo(elbow)+elbow.distanceTo(wrist.getWorldPosition(new V()));
  // A straight keeps a soft elbow. The hook wraps from outside the guard.
  const radius=length*(m==="Hook"?.944:m==="Jab"?.977:.989);
  goal.sub(shoulder).clampLength(0,radius).add(shoulder);
  const pole=new V((lead?-1:1)*(m==="Hook"?1.35:.45),m==="Hook"?-.36:-1,.28)
    .applyQuaternion(g.getWorldQuaternion(new Quaternion()));
  solve(bone("shoulder"),arm,wrist,goal,pole,w);
  // The Creator palm runs down the forearm in bind space.
  const hand=bone("hand");
  const axis=hand.position.clone().setZ(0).normalize().applyQuaternion(hand.getWorldQuaternion(new Quaternion()));
  const forward=hand.getWorldPosition(new V()).sub(bone("elbow").getWorldPosition(new V())).normalize();
  if(impact) {
    const aim=impact.sub(hand.getWorldPosition(new V())).normalize();
    forward.lerp(aim,ease(t,.32,.44)*(1-ease(t,.51,.65))).normalize();
  }
  const frame=hand.parent!.getWorldQuaternion(new Quaternion());
  const align=new Quaternion().setFromUnitVectors(axis,forward);
  const correction=new Quaternion().slerp(align,w);
  hand.quaternion.premultiply(frame.clone().invert().multiply(correction).multiply(frame));
}
