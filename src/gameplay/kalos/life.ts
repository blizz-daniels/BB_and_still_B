import { elevation } from './roads';
import { blocksRoad, offset } from './blocks';
import { crossings, marks } from './trip';
import * as T from 'three';
import { createSkin, neighbourRecipe } from '../kalagun/cast/model';
import { neighbours } from '../kalagun/neighbours';
import { perform } from '../kalagun/cast/performance';
import { disposeMeshScene } from '../../engine/rendering/dispose-scene';
import { fleet } from './fleet';
import { vehicle } from './motor';
import { sample, total, inWater } from './trip';

const wrap=(x:number,n:number)=>x-n*Math.floor(x/n);
export function islandLife(scene:T.Scene){
  const group=new T.Group();
  scene.add(group);
  const cars=[80,7,35,48,61,55,90,12,39,84,69,41,3,94,73,27,10,57,88,65,17,50,24,81].map(id=>{
    const model=vehicle(fleet[id]!);
    group.add(model.root);
    return model;
  });
  const walkers=Array.from({length:24},(_,i)=>{
    const n=neighbours[(i*7+Math.floor(i/5))%neighbours.length]!;
    const {root,body}=createSkin(neighbourRecipe(n),n.name);
    const anim=perform(root,i*.12);anim.reset();
    group.add(root);body.castShadow=true;
    return {root,anim};
  });
  let last=0;
  return {update(s:number,t:number){
    const dt=t-last;
    if(dt<0)walkers.forEach(w=>w.anim.reset());
    last=t;
    // Fixed headways in separate lanes. Recycle at the far end behind the fog.
    cars.forEach((car,i)=>{
      const oncoming=i<9, parked=i>=14;
      let at=oncoming?s-42+wrap(74+i*29-t*8.4-s,261):
        s+20+(40-18*Math.max(0,1-Math.abs(s-marks[7]!)/270))*(i-9)+4*Math.sin(t*.34+i);
      let reverse=oncoming, lane=reverse?1.8:-1.8;
      if(parked){
        const j=i-14;
        reverse=j%2===1;
        at=s-39+wrap(82+j*19-s,190);
        lane=(reverse?1:-1)*5.04;
      }
      car.root.visible=at>(parked?32:0)&&at<total&&(!parked||(at<marks[2]!-15&&!blocksRoad(...offset(at,lane),4,true)&&!crossings.some(c=>Math.abs(c-at)<7)));
      if(car.root.visible)car.place(at,lane,reverse);
    });
    walkers.forEach(({root,anim},i)=>{
      const side=(i%6===1||i%6===3)?(i%12===1||i%12===3?1:-1):i%2?1:-1;
      const talking=i%6===1||i%6===3;
      const direction=i%4<2?1:-1;
      const speed=talking?0:1.13+.1*(i%3);
      const start=talking?Math.floor(i/6)*27+(i%6===1?14:15.2):i*4.5;
      const at=s-29+wrap(start+29+direction*t*speed-s,108);
      root.visible=at>0&&at<marks[10]!&&!inWater(at);
      if(!root.visible)return;
      const p=sample(at),a=p.part.yaw;
      const offset=side*(p.part.width/2+(talking?2.97:direction>0?2.21:1.75));
      const x=p.x+Math.cos(a)*offset,z=p.z-Math.sin(a)*offset;
      root.visible=!blocksRoad(x,z,.6,true);
      root.position.set(x,elevation(x,z)+(at<36?.037:.125),z);
      root.rotation.y=a+((talking?i%6===1:direction>0)?Math.PI:0);
      anim.update(Math.min(.12,Math.max(.001,dt)),speed,true,talking?'Talk':undefined);
    });
  },dispose(){
    walkers.forEach(w=>w.anim.dispose());
    scene.remove(group);disposeMeshScene(group);
  }};
}
