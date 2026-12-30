import { Boxing } from "../src/gameplay/kalos/explore/boxing";
// A fixed-step training fixture. No review inputs, opponents or take IDs
// are shipped with the player. Each trial runs the real West Island Fight.
import { Vector3 as V } from "three";
import { createLead, boneNames } from "../src/gameplay/kalagun/cast/model";
import { perform } from "../src/gameplay/kalagun/cast/performance";
import { defaultWardrobe } from "../src/gameplay/characters/wardrobe-schema";
import { Fight } from "../src/gameplay/kalos/explore/combat";
import { PoseLayer } from "../src/gameplay/kalos/explore/pose";
import { seconds } from "../src/gameplay/kalagun/cast/source-time";

function actor(id) {
  const root = createLead(id,defaultWardrobe[id]).root;
  const anim = perform(root,0);
  const joints = ["sway",...boneNames].map(n=>root.getObjectByName(n));
  const point = name=>root.getObjectByName(name).getWorldPosition(new V());
  const snapshot = () => ({
    pose:joints.flatMap(b=>b.quaternion.toArray()),offset:joints[0].position.toArray(),
    orient:root.quaternion.toArray(),pos:root.position.toArray(),
    take:root.userData.motionTake,seconds:root.userData.takeSeconds,
    joints:Object.fromEntries(["head","pelvis","handL","handR","footL","footR","elbowL","elbowR"].map(n=>[n,point(n).toArray()])),
  });
  return {root,anim,snapshot,point};
}

export function inspect(name, n=20) {
  const a=actor("charles"), layer=new PoseLayer(), frames=[];
  for(let i=0;i<=n;i++) {
    layer.restore();
    layer.body.sample(a.root,name,i/n);
    frames.push(a.snapshot());
  }
  a.anim.dispose();
  return {duration:seconds(name),frames};
}

export function trial(id, action, frames) {
  const dt=1/60, lead=actor(id), other=actor(id==="charles"?"reggie":"charles");
  const p=lead.root.position, q=other.root.position;
  const target={id:11,x:0,z:-1.02,yaw:Math.PI,role:"chat",enabled:true,aboard:-1,temperament:1,anger:0};
  const events=[],trace=[];
  let i=0;
  const life={
    people:[target],actorFor:()=>other.root,
    crowd:{held:new Set(),states:new Map(),adjust(){},strike(_,h){
      events.push({i,type:"out",force:h.strength});
      if(h.strength>.45) other.anim.react("Flinch");
    }},
  };
  const fight=new Fight(life,h=>{events.push({i,type:"in",force:h.strength});lead.anim.react("Flinch");},
    ()=>true,()=>{},()=>0,cue=>events.push({i,type:cue}));
  // Set up a practice partner already watching. He keeps his mark so all
  // variations can be compared under identical spacing and facing.
  const partner={boxing:new Boxing(),actor:target,layer:new PoseLayer(),wait:99,beat:-1,heavy:false,
    connected:false,round:0,unseen:0,facing:Math.PI,pace:{x:0,z:0},guard:.64};
  const partnerTrial=["Block","Counter","Dodge","Reaction"].includes(action);
  if(partnerTrial) {
    fight.rivals.set(target.id,partner);
    partner.wait=0.55;
  }
  if(action==="Miss")target.z=-1.62;
  for(i=0;i<frames;i++) {
    fight.restore();
    const keys=new Set();
    const goal={x:0,z:0};
    const key=(k,a,b=a)=>{if(i>=a&&i<=b)keys.add("Key"+k);};
    if(!partnerTrial) key("L",10,32);
    switch(action){
      case "Combination":key("J",44);key("J",63);key("J",87);break;
      case "Jab":case "Rush":case "Miss":key("J",45);break;
      case "Heavy":key("K",40,73);break;
      case "Kick":key("U",44);break;
      case "Push":key("I",44);break;
      case "Block":key("L",10,101);break;
      case "Counter":key("L",52,66);break;
      case "Dodge":key("Q",54);break;
      case "Footwork":key("L",10,138); goal.x=i>=32&&i<74?1.45:i>=80&&i<122?-1.45:0;break;
    }
    const movingStep=action==="Footwork" ? .45*Math.abs(goal.x) : action==="Rush" && i===45 ? 4.5 : 0;
    fight.tick(dt,keys,p,0,movingStep,goal);
    const moving=action==="Footwork"||action==="Dodge";
    const vx=moving?goal.x:0;
    p.x+=dt*vx;
    q.set(target.x,0,target.z);
    other.root.rotation.y=target.yaw;
    lead.anim.update(dt,Math.abs(vx),true,undefined,undefined,false,{x:vx,z:0});
    other.anim.update(dt,0,true);
    fight.draw(lead.root);
    trace.push({i,move:fight.combo.move,t:fight.combo.t,guard:fight.guard,
      beat:partner.beat,feedback:fight.label,a:lead.snapshot(),b:other.snapshot()});
  }
  fight.restore(); lead.anim.dispose(); other.anim.dispose();
  return {id,action,events,trace};
}
