import { elevation } from './roads';
import * as T from 'three';
import {creatorRig} from './models/creator';
import type { CarSpec } from './fleet';
import { pose, crossings } from './trip';
export function surface(s:number,bumps=crossings){
  let y=.031;
  for(const centre of bumps){
    const t=Math.abs(s-centre);
    if(t<2.4)y+=.043*(1+Math.cos(t*Math.PI/2.4));
  }
  return y;
}
// Four contact points feed a damped sprung body. Tyres stay on the road.
export class Chassis {
  heave=0; pitch=0; roll=0; steer=0;
  vertical=0; angular=0; lateral=0; braking=false;
  constructor(public spec:CarSpec){}
  step(s:number,speed:number,acceleration:number,dt:number,position=pose,bumps=crossings){
    const {span}=this.spec;
    const front=surface(s+span/2,bumps), rear=surface(s-span/2,bumps);
    const angle=position(s+2).yaw-position(s-2).yaw;
    const curvature=Math.atan2(Math.sin(angle),Math.cos(angle))/4;
    this.steer=Math.atan(span*curvature);
    this.braking=acceleration<-.25;
    const bounce=(front+rear)*.5-.031;
    const tilt=(rear-front)/span-acceleration*.009;
    const lean=T.MathUtils.clamp(speed*speed*curvature*.012,-.075,.075);
    this.vertical+=((bounce-this.heave)*180-this.vertical*19)*dt;
    this.angular+=((tilt-this.pitch)*124-this.angular*15)*dt;
    this.lateral+=((lean-this.roll)*94-this.lateral*12)*dt;
    this.heave+=this.vertical*dt;
    this.pitch+=this.angular*dt;
    this.roll+=this.lateral*dt;
  }
}
export function vehicle(spec:CarSpec,detail=false,bus=false){
  const fit=bus?{width:2.1,height:2.48,length:5.31,span:2.92,radius:.375}:spec;
  const {width:w,height:h,length:l,span,radius:r}=fit;
  const {root,body,wheels,shell}=creatorRig(bus?8:Number(spec.platform.split('-')[1]),bus?'#eba920':spec.color,detail,fit);
  // The chauffeur seat is on +X. Mirror only the cabin in this mode.
  shell.scale.x*=-1;
  for(const {mount,wheel,end,radius} of wheels){
    mount.position.z=end*span/2;
    wheel.scale.y*=r/radius;wheel.scale.z*=r/radius;
  }
  const brake=new T.MeshBasicMaterial({color:0xe33325});
  for(const side of [-1,1]){
    const lamp=new T.Mesh(new T.BoxGeometry(.29,.073,.035),brake);
    lamp.position.set(side*w*.36,h*.45,-l*.5);body.add(lamp);
  }
  const shadow=new T.Mesh(new T.PlaneGeometry(w+.18,l+.15),new T.MeshBasicMaterial({color:0x120f1c,opacity:.39,transparent:true,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;root.add(shadow);
  return {root,body,place(s:number,lane:number,reverse=false,chassis?:Chassis,position=pose,bumps=crossings){
    const p=position(s),a=p.yaw;
    root.position.set(p.x+Math.cos(a)*(lane+1.8),.031,p.z-Math.sin(a)*(lane+1.8));
    const {x,z}=root.position,yaw=a+(reverse?Math.PI:0);
    const c=Math.cos(yaw),u=Math.sin(yaw);
    const rise=(elevation(x+u,z+c)-elevation(x-u,z-c))/2;
    const bank=(elevation(x+c,z-u)-elevation(x-c,z+u))/2;
    root.position.y+=elevation(x,z);
    root.rotation.set(-Math.atan(rise),yaw,Math.atan(bank),'YXZ');
    body.position.y=chassis?.heave??surface(s,bumps)-.031;
    body.rotation.set(chassis?.pitch??0,0,chassis?.roll??0);
    shadow.position.y=surface(s,bumps)-.031+.009;
    brake.color.set(chassis?.braking?0xffebaa:0xe33325);
    for(const {mount,wheel,end} of wheels){
      mount.position.y=r+surface(s+end*span/2*(reverse?-1:1),bumps)-.031;
      wheel.rotation.x=(reverse?-s:s)/r;
      mount.rotation.y=end===1?(chassis?.steer??0):0;
    }
  }};
}
