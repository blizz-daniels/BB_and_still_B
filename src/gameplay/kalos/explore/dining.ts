import { Group, type Object3D, MathUtils, Quaternion, Vector3 as V } from "three";
import { FullPose } from "../../kalagun/cast/full-pose";
import { mixamoActive } from "../../kalagun/cast/kalos-rig";
import { cycle, interval, once } from "../../kalagun/cast/source-time";
import { solve } from "./contact";
import { reach } from "./pose";
import { address, local, type Point, type Venue } from "./places";
import { servesMeal, setting, type Meal } from "./meal-setting";

const {smoothstep:ease,lerp}=MathUtils;
const wave=(t:number,a:number,b:number,c:number,d:number)=>ease(t,a,b)*(1-ease(t,c,d));
const yaw=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));

// Near-side chair at the last table on the left. The host never allocates
// this pair to ambient diners, including during the lunch and dinner rush.
export function tableOne(v:Venue) {
  return {x:-(v.w>=20 ? 3.53 : v.w*.28),z:-.43+v.l*.265+.92};
}
export function atTable(v:Venue,p:Point) {
  const a=local(v,p),b=tableOne(v);
  return servesMeal(v.kind) && a.x-b.x>.47 && a.x-b.x<1.55 &&
    a.z-b.z>-.16 && a.z-b.z<.68;
}

export function mealTimes(kind:Meal) {
  const cafe=kind==="Cafe",full=kind==="Restaurant";
  const bite=full ? 6.04 : 2.13;
  const drink=cafe ? 1 : full ? 8.72 : Infinity;
  const wipe=cafe ? 5.04 : full ? 13.65 : 4.86;
  const rise=wipe+1.23;
  return {bite,drink,wipe,rise,duration:rise+(cafe ? 1.02 : 2.15)};
}

// Prop and rig use one local space. Do not scale a skeleton to meet a prop.
export class Dining {
  readonly layer=new FullPose();
  readonly tray:ReturnType<typeof setting>;
  readonly times:ReturnType<typeof mealTimes>;
  readonly start:V;
  readonly heading:number;
  chair?:Object3D;
  chairShift=0;
  time=0;
  label="Approach";
  gripError=0;
  lipError=0;
  contact="";
  constructor(readonly kind:Meal, readonly anchor:Group, readonly entry:V, heading:number) {
    this.times=mealTimes(kind);
    this.tray=setting(kind);
    anchor.add(this.tray.group);
    this.start=anchor.worldToLocal(entry.clone());
    this.heading=heading;
  }
  get done(){return this.time>=this.times.duration;}
  restore(){this.layer.restore();}
  dispose(){if(this.chair)this.chair.position.z=0;this.restore();this.tray.dispose();this.anchor.removeFromParent();}
  pose(root:Group) {
    const t=this.time, {rise,bite,drink,wipe,duration}=this.times;
    const full=this.kind==="Restaurant",cafe=this.kind==="Cafe";
    const seated=cafe ? 0 : wave(t,1,2,rise,rise+1.05);
    const q=t-drink,b=t-bite;
    const sip=wave(q, .72,1.62,cafe?2.36:3.12,cafe?3.27:4.07);
    const feeding=cafe ? 0 : wave(b,.53,1.24,1.63,2.36);
    const spoonful=full ? wave(t,3.66,4.45,4.85,5.65) : 0;
    const wipeFace=wave(t,wipe,wipe+.4,wipe+.7,wipe+1.12);
    const moving=wave(t,0,.26,.72,1)+wave(t,duration-1,duration-.74,duration-.28,duration);
    const progress=wave(t,0,1,duration-1,duration);
    this.chairShift=cafe ? 0 : .41*(wave(t,.07,.59,1.65,2.28)+wave(t,rise-.3,rise+.2,duration-.63,duration-.12));
    if(this.chair)this.chair.position.z=this.chairShift;
    const local=new V(cafe ? .54 : 0,.018,0);
    const at=this.start.clone().lerp(local,progress);
    root.position.copy(this.anchor.localToWorld(at));
    root.rotation.set(0,this.heading+yaw(this.anchor.rotation.y-this.heading)*progress,0);
    const layer=this.layer;
    const sample=(n:string,phase:number,w=1)=>layer.sample(root,n,phase,w);
    sample("Idle",cycle("Idle",t));
    const side=t<1 ? "StepL" : "StepR";
    if(moving>0) sample(side,cycle(side,t<1?t:t-duration+1),moving*(cafe ? .32 : .54));
    const stance=root.getObjectByName("hipR")!.getWorldPosition(new V()).y-this.anchor.position.y;
    if(seated>0) {
      sample("Sit",cycle("Sit",t),seated);
      if(mixamoActive && t<2.48) {
        const start=interval("DineSeated",0,98);
        sample("DineSeated",once("DineSeated",start+t-1),wave(t,1,1.57,1.94,2.48)*.46);
      }
    }
    const shot=cafe?"DineStanding":"DineSeated";
    if(mixamoActive && q>0 && q<(cafe?4:4.86)){
      const start=interval(shot,0,cafe?62:211);
      sample(shot,once(shot,start+q),wave(q,0,.48,cafe?3.48:4.33,cafe?4:4.86));
    }
    const bone=(n:string)=>root.getObjectByName(n)!;
    const pos=(n:string)=>this.anchor.worldToLocal(bone(n).getWorldPosition(new V()));
    const world=(v:V)=>this.anchor.localToWorld(v.clone());
    const sway=bone("sway"),chest=bone("chest");
    const bend=cafe ? 0 : wave(t,.93,1.42,1.63,2.15)+wave(t,rise-.06,rise+.36,rise+.53,rise+1);
    const handToPlate=wave(b,0,.49,.64,1.14)+(full?wave(t,2.14,2.82,3.74,4.49)+wave(t,4.96,5.6,5.78,6.11):0);
    const cupReach=wave(q,0,.55,.79,1.64)+wave(q,cafe?2.55:3.28,cafe?3.22:4.04,cafe?3.36:4.26,cafe?3.84:4.79);
    const returning=full?wave(b,1.6,2.29,2.39,2.72):0;
    const lean=.18*seated+.22*bend+.25*handToPlate+.24*cupReach+.105*(feeding+spoonful)+.17*returning-.14*sip;
    bone("lowerSpine").rotateX(-lean*.58);
    chest.rotateX(-lean*.42);
    const chew=wave(b,1.48,1.73,2.33,2.64)+(full ? wave(t,4.66,4.9,5.42,5.8):0);
    bone("neck").rotateX(-.13*handToPlate-.08*feeding+.04*chew*Math.sin(t*17));
    if(seated>0) {
      const hip=pos("hipR").lerp(pos("hipL"),.5);
      sway.position.y+=lerp(stance,.623,seated)-hip.y;
      sway.position.z+=lerp(.009,this.chairShift-.045-.064*bend,seated)-hip.z;
      sway.position.x-=hip.x*seated;
    }
    // Two short side steps. Reverse the order of the supports on exit.
    // The capsule stays in the clear aisle, so the pose has to supply the
    // feet during the scripted approach, seat transfer and return.
    const crossing=t<1 || t>duration-1;
    for(const sign of [-1,1]){
      const s=sign<0?"L":"R",foot=bone("foot"+s);
      const height=.018+root.userData.fit.ankle;
      const ankle=new V((cafe ? .54 : 0)+sign*.157,height,lerp(-.036,
        (sign<0?-.405:-.338)+this.chairShift*.67,seated));
      if(crossing){
        const u=t<1?t:duration-t;
        const start=this.start.clone().add(new V(sign*.157,0,-.036).applyAxisAngle(new V(0,1,0),this.heading-this.anchor.rotation.y));
        const lag=sign<0?0:.21;
        const first=ease(u,lag,lag+.29);
        const second=ease(u,.47+lag,.79+lag);
        ankle.lerp(start,1-(first+second)/2);
        ankle.y=height+.065*Math.sin(Math.PI*(first+second))**2;
      }
      const visible=wave(t,0,.12,duration-.12,duration);
      solve(bone("hip"+s),bone("knee"+s),foot,world(ankle),
        new V(sign*.16,.37,-1).applyQuaternion(root.quaternion),visible);
      const flat=foot.parent!.getWorldQuaternion(new Quaternion()).invert().multiply(root.quaternion);
      foot.quaternion.slerp(flat,visible);
    }
    const mouth=this.anchor.worldToLocal(bone("head").localToWorld(
      (root.userData.lips??new V(0,.055,-.12)).clone()));
    const lip=mouth.clone().add(new V(0,0,-.008));
    const tray=this.tray;
    const restR=new V(.245,cafe? .86:.743,-.244);
    const restL=new V(-.245,.743,-.244);
    const gestures=cafe?wave(t,.83,1.35,rise-.08,rise+.1):seated;
    this.label=t<1?"Approach":t>=duration-1?"Step away":t>=rise?"Stand up":cafe?"Pick up zobo":t<2?"Sit down":"Settle";
    this.contact="";
    this.gripError=this.lipError=0;
    let right=restR,left=restL,grip:V|undefined,hand="R";
    // Compute every prop from the current time, even if a dropped frame
    // jumps past a release or an animation inspection seeks backwards.
    tray.spoon.position.copy(tray.homes.spoon);
    tray.spoon.rotation.set(0,full && t>=2 ? -.76 : 0,0);
    tray.rice.visible=false;
    if(full)tray.main.scale.y=1-.18*ease(t,3.65,4);
    tray.bite.position.copy(tray.homes.bite);
    tray.bite.rotation.y=0;
    tray.cup.position.copy(tray.homes.cup);
    tray.cup.rotation.x=0;
    tray.liquid.visible=q<2.65;
    if(cafe && t>=wipe)this.label=t>=rise?"Step away":"Wipe mouth";
    if(full && t>=2 && t<6.1) {
      const scoop=wave(t,2.84,3.67,3.72,4.44);
      const taken=wave(t,2.82,3.11,5.43,5.78);
      const point=tray.homes.spoon.clone().lerp(new V(-.037,.967,-.535),scoop);
      point.y+=.094*taken*(1-scoop);
      point.lerp(lip,spoonful);
      point.y+=.044*Math.sin(Math.PI*spoonful);
      tray.spoon.position.copy(point);
      tray.spoon.rotation.set(0,-.76+1.62*spoonful,-.11*taken-.18*spoonful);
      tray.rice.position.copy(point);tray.rice.visible=t>3.62&&t<4.64;
      const handle=new V(.118,0,0).applyQuaternion(tray.spoon.quaternion).add(point);
      const hold=wave(t,2.12,2.81,5.8,6.1);
      right=restR.clone().lerp(handle,hold);
      if(hold>.999)grip=handle;
      if(spoonful>.999){this.contact="Spoon";this.lipError=point.distanceTo(mouth);}
      this.label=t<2.85?"Pick up spoon":t<3.8?"Scoop jollof":t<4.9?"Eat jollof":"Return spoon";
    }
    if(!cafe && b>=0 && b<2.7) {
      const soup=this.kind==="Buka" ? wave(b,.48,.69,.74,1.04) : 0;
      const p=tray.homes.bite.clone().lerp(lip,feeding);
      if(soup>0) p.lerp(new V(.114,.951,-.594),soup);
      p.y+=.048*Math.sin(feeding*Math.PI);
      tray.bite.position.copy(p);
      tray.bite.rotation.y=.58*feeding;
      const hold=wave(b,.02,.52,full?2.36:1.66,full?2.67:2.46);
      const g=p.clone().add(new V(full ? .088:.032,0,full ? .022:.008).applyQuaternion(tray.bite.quaternion));
      right=restR.clone().lerp(g,hold);
      if(hold>.999)grip=g;
      if(feeding>.999){this.contact="Bite";this.lipError=p.distanceTo(mouth);}
      this.label=full?"Chicken by hand":this.kind==="Buka"?"Amala and ewedu":this.kind==="Bakery"?"Coconut bread":"Suya";
    }
    tray.meat.visible=b<1.51;
    tray.bite.visible=!cafe && (full || b<1.51);
    if(q>=0 && t<wipe) {
      const hold=wave(q,.04,.68,cafe?3.39:4.32,cafe?3.98:4.84);
      const raise=wave(q,.68,1.23,cafe?2.89:3.65,cafe?3.36:4.31);
      tray.cup.rotation.x=.95*sip;
      const rim=new V(0,.155,.05).applyQuaternion(tray.cup.quaternion);
      const base=tray.homes.cup.clone();
      base.y+=.10*raise;
      base.lerp(lip.clone().sub(rim),sip);
      tray.cup.position.copy(base);
      const g=new V(cafe ? -.055:.055,.083,0).applyQuaternion(tray.cup.quaternion).add(base);
      if(cafe){hand="L";left=new V(.29,.87,-.158).lerp(g,hold);}
      else right=restR.clone().lerp(g,hold);
      if(hold>.999)grip=g;
      if(sip>.999){this.contact="Rim";this.lipError=base.clone().add(rim).distanceTo(mouth);}
      this.label=q<1.62?"Lift zobo":sip>.95?"Sip zobo":"Return cup";
    }
    if(wipeFace>0) {
      this.label="Wipe mouth";
      const target=lip.clone().add(new V(.117-.192*ease(t,wipe+.25,wipe+.8),-.025,-.021));
      right=(cafe?new V(.8,.88,-.12):restR).clone().lerp(target,wipeFace);
    }
    // Aim the palm at the grip using each character's own forearm dimensions.
    for (const s of ["R","L"]) {
      if(cafe && (s==="R" ? wipeFace<=0 : q<0 || t>=wipe)) continue;
      const goal=s==="R"?right:left;
      const wrist=bone("hand"+s);
      const shoulder=pos("shoulder"+s);
      const axis=goal.clone().sub(shoulder).normalize();
      const nearFace=s==="R"?Math.max(spoonful,feeding,wipeFace,cafe?0:sip):cafe?sip:0;
      const inward=new V(s==="R"?-.7:.7,.43,.57).normalize();
      axis.lerp(inward,nearFace).normalize();
      const offset=wrist.position.clone().setZ(0).normalize().multiplyScalar(.09);
      const w=cafe ? s==="R" ? wipeFace : wave(q,0,.42,3.43,4.03) : gestures;
      reach(root,s,world(goal.clone().addScaledVector(axis,-.09)),w);
      const desired=world(goal).sub(wrist.getWorldPosition(new V())).normalize();
      const parent=wrist.parent!.getWorldQuaternion(new Quaternion());
      const localAim=desired.applyQuaternion(parent.invert());
      wrist.quaternion.slerp(new Quaternion().setFromUnitVectors(offset.clone().normalize(),localAim),w);
      if(grip && s===hand) this.gripError=this.anchor.worldToLocal(wrist.localToWorld(offset)).distanceTo(grip);
    }
    if(bend>0 && t>rise-.06) this.label="Stand up";
  }
}

export function takeSeat(v:Venue,p:V,heading:number,basket:string[]) {
  if(!v.sale || !servesMeal(v.kind) || !atTable(v,p))return;
  const index=basket.indexOf(v.sale[0]);
  if(index<0)return;
  const seat=tableOne(v), a=address(v,seat.x,seat.z);
  const anchor=new Group();
  anchor.position.set(a.x,v.floor,a.z);
  anchor.rotation.y=v.r;
  const meal=new Dining(v.kind,anchor,p,heading);
  basket.splice(index,1);
  return meal;
}
