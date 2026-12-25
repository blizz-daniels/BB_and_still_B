import { elevation } from './roads';
import { blocksRoad, offset } from './blocks';
import * as campus from './campus';
import * as main from './trip';
import * as T from 'three';
import { createSkin, neighbourRecipe } from '../kalagun/cast/model';
import { neighbours } from '../kalagun/neighbours';
import { perform } from '../kalagun/cast/performance';
import { disposeMeshScene } from '../../engine/rendering/dispose-scene';
import { fleet } from './fleet';
import { vehicle, surface } from './motor';


const wrap=(x:number,n:number)=>x-n*Math.floor(x/n);
export function islandLife(scene:T.Scene){
  const group=new T.Group();
  scene.add(group);
  const cars=[80,7,35,48,61,55,90,12,39,84,69,41,3,94,73,27,10,57,88,65,17,50,24,81].map((id,i)=>{
    const model=vehicle(fleet[id]!);
    if(i===3||i===7)shuttle(model.root);
    group.add(model.root);
    return model;
  });
  const walkers=Array.from({length:30},(_,i)=>{
    const n=neighbours[(i*7+Math.floor(i/5))%neighbours.length]!;
    const {root,body}=createSkin(neighbourRecipe(n),n.name);
    const anim=perform(root,i*.12);anim.reset();
    group.add(root);body.castShadow=true;
    return {root,anim};
  });
  let last=0;
  return {update(s:number,t:number,upper=false){
    const {sample,total,inWater,crossings,marks,pose}=upper?campus:main;
    const {end,halt,traffic}=campus;
    const dt=t-last;
    if(dt<0)walkers.forEach(w=>w.anim.reset());
    last=t;
    const across=upper?campus.crossers(s,t):[];
    // Fixed headways in separate lanes. Recycle at the far end behind the fog.
    cars.forEach((car,i)=>{
      if(i<14){
        const {at,lane,reverse,visible}=upper?traffic(i,s,t):{
          at:i<9?s-42+wrap(74+i*29-t*8.4-s,261):s+20+(40-18*Math.max(0,1-Math.abs(s-marks[7]!)/270))*(i-9)+4*Math.sin(t*.34+i),
          lane:i<9?1.8:-1.8,reverse:i<9,visible:true
        };
        car.root.visible=visible&&at>0&&at<total;
        if(car.root.visible)car.place(at,lane,reverse,undefined,pose,crossings);
        return;
      }
      const j=i-14, reverse=j%2===1,lane=(reverse?1:-1)*5.04;
      const at=s-39+wrap(82+j*19-s,190);
      car.root.visible=at>32&&(upper?at<end-62&&sample(at).part.width>13.3:at<marks[2]!-15)&&!blocksRoad(...offset(at,lane,upper),4,true)&&!crossings.some(c=>Math.abs(c-at)<7);
      if(car.root.visible)car.place(at,lane,reverse,undefined,pose,crossings);
    });
    walkers.forEach(({root,anim},i)=>{
      if(i>=24){
        const who=across[i-24];root.visible=!!who;
        if(!who)return;
        const [x,z]=offset(who.at,who.lat,true);
        const p=sample(who.at);
        root.position.set(x,elevation(x,z)+surface(who.at,crossings),z);
        root.rotation.y=p.part.yaw+who.dir*Math.PI/2;
        anim.update(Math.min(.1,Math.max(.001,dt)),who.walking?1.66:0,true,who.walking?undefined:'Talk');
        return;
      }
      const side=(i%6===1||i%6===3)?(i%12===1||i%12===3?1:-1):i%2?1:-1;
      const talking=i%6===1||i%6===3;
      const direction=i%4<2?1:-1;
      const speed=talking?0:1.13+.1*(i%3);
      const start=talking?Math.floor(i/6)*27+(i%6===1?14:15.2):i*4.5;
      const at=s-29+wrap(start+29+direction*t*speed-s,108);
      root.visible=at>0&&at<(upper?total:marks[10]!)&&!inWater(at);
      if(!root.visible)return;
      const p=sample(at),a=p.part.yaw;
      const walkLane=side*(p.part.width/2+(talking?2.97:direction>0?2.21:1.75));
      const x=p.x+Math.cos(a)*walkLane,z=p.z-Math.sin(a)*walkLane;
      root.visible=!blocksRoad(x,z,.6,true)&&(!across.length||Math.abs(at-halt-8)>2);
      root.position.set(x,elevation(x,z)+(at<36?.037:.125),z);
      root.rotation.y=a+((talking?i%6===1:direction>0)?Math.PI:0);
      anim.update(Math.min(.12,Math.max(.001,dt)),speed,true,talking?'Talk':undefined);
    });
  },dispose(){
    walkers.forEach(w=>w.anim.dispose());
    scene.remove(group);disposeMeshScene(group);
  }};
}

// This minibus uses the vehicle's road tangent, wheel path and suspension.
export function shuttle(root:T.Group, destination='KALOS   •   CAMPUS'){

 // Preserve the original chassis group but replace its shell.
 const cabin=new T.Group();root.add(cabin);
 for(const c of root.children)if(c!==cabin&&!(c instanceof T.Mesh&&c.geometry.type==='PlaneGeometry'))c.visible=false;
 const box=new T.BoxGeometry(1,1,1),mats=new Map<string,T.MeshLambertMaterial>();
 function panel(x:number,y:number,z:number,w:number,h:number,d:number,tint:string){
   if(!mats.has(tint))mats.set(tint,new T.MeshLambertMaterial({color:tint}));
   const mesh=new T.Mesh(box,mats.get(tint));mesh.position.set(x,y,z);mesh.scale.set(w,h,d);
   mesh.castShadow=true;cabin.add(mesh);
 }
 const paint='#e9ad2e',trim='#114d45',dark='#23393e',cream='#fff3ce';
 panel(0,1.39,0,2.33,2.12,5.96,paint);
 panel(0,1.86,0,2.36,1.01,5.99,dark);
 panel(0,2.45,0,2.38,.23,6.03,cream);
 panel(0,.91,0,2.37,.41,6.02,trim);
 panel(0,.41,0,2.39,.21,6.08,'#343939');
 panel(0,.84,3.03,1.13,.45,.1,'#233331');
 for(let j=0;j<3;j++)panel(0,.7+j*.125,3.091,1.08,.038,.021,'#a5aea3');
 panel(0,.45,3.065,.46,.16,.04,cream);
 panel(0,1.67,3.018,.068,.89,.06,trim);
 for(const side of [-1,1]){
    panel(.563*side,1.72,3.015,1,.67,.023,'#355b61');
    panel(.55*side,1.53,3.037,.32,.29,.03,'#203539');
    panel(.55*side,1.79,3.037,.2,.23,.03,'#203539');
    panel(1.26*side,1.83,2.82,.22,.085,.1,dark);
    panel(1.35*side,1.82,2.86,.153,.33,.17,trim);
    panel(.72*side,.84,3.038,.19,.22,.12,cream);
 }
 for(let i=-3;i<=3;i++)panel(0,1.88,i*.981,2.4,1,.089,paint);
 for(let side of [-1,1]){
   panel(side*.84,.79,3.038,.4,.23,.11,cream);
   panel(side*.89,.87,-3.038,.26,.49,.11,'#bc3622');
   for(let k of [-1,1]){
     const wheel=new T.Mesh(new T.CylinderGeometry(.48,.48,.26,14),mats.get('#343939'));
     wheel.rotation.z=Math.PI/2;wheel.position.set(side*1.11,.48,k*1.96);cabin.add(wheel);
     const cap=new T.Mesh(new T.CylinderGeometry(.23,.23,.27,12),mats.get(cream));
     cap.rotation.z=Math.PI/2;cap.position.set(side*1.12,.48,k*1.96);cabin.add(cap);
   }
 }
 const sign=document.createElement('canvas');sign.width=384;sign.height=68;
 const ctx=sign.getContext('2d')!;ctx.fillStyle=trim;ctx.fillRect(0,0,384,68);ctx.fillStyle=cream;
 ctx.font='bold 44px sans-serif';ctx.fillText(destination,12,50,358);
 const texture=new T.CanvasTexture(sign);texture.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshBasicMaterial({map:texture});
 for(let side of [-1,1]){
   const m=new T.Mesh(new T.PlaneGeometry(2.18,.39),mat);
   m.position.set(0,2.31,side*3.032);m.rotation.y=side<0?Math.PI:0;cabin.add(m);
 }
}
