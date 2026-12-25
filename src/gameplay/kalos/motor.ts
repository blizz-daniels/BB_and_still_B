import { elevation } from './roads';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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
export function vehicle(spec:CarSpec,detail=false){
  const {width:w,height:h,length:l,span,radius:r,color,group,line,trim}=spec;
  const root=new T.Group(),body=new T.Group();
  root.name=spec.id+' '+spec.name;
  root.add(body);
  const black='#191f28',chrome='#cad3d3',belt=h*.59;
  const pieces:T.BufferGeometry[]=[];
  function part(g:T.BufferGeometry,x:number,y:number,z:number,tint:string,rx=0,rz=0){
    const b=g.index?g.toNonIndexed():g;
    b.rotateX(rx).rotateZ(rz).translate(x,y,z);
    b.deleteAttribute('uv');
    const c=new T.Color(tint),rgb=new Float32Array(b.attributes.position!.count*3);
    for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);
    b.setAttribute('color',new T.BufferAttribute(rgb,3));
    pieces.push(b);
  }
  function box(x:number,y:number,z:number,a:number,b:number,d:number,tint:string,round=0,rx=0){
    part(round?new RoundedBoxGeometry(a,b,d,1,round):new T.BoxGeometry(a,b,d),x,y,z,tint,rx);
  }
  function merge(parent:T.Group){
    const g=mergeGeometries(pieces);
    const mesh=new T.Mesh(g,new T.MeshPhongMaterial({vertexColors:true,shininess:45,specular:0x373737}));
    mesh.castShadow=true; mesh.receiveShadow=true;
    parent.add(mesh);
    pieces.forEach(p=>p.dispose());pieces.length=0;
    return mesh;
  }
  const nose=l/2,front=spec.seats[0]![2]+.79,back=group===4||group===2?-nose+.17:spec.seats[2]![2]-(group===3?.39:group===1?.69:.84);
  const rake=group===4?.18:.33+.04*line;
  const aft=group===1?.32:group===0?.18:.07;
  const roofFront=front-rake,roofBack=back+aft;
  if(detail){
    // A separate floor, end panels and doors leave the entire cabin hollow.
    const floor=spec.seats[0]![1]-.56;
    box(0,floor-.025,0,w-.4,.05,l-.22,black);
    for(const side of [-1,1]){
      const limit=side>0?front:-back;
      box(0,(belt+.23)/2,side*(nose+limit)/2,w-.31,belt-.23,nose-limit,color,.09);
      box(side*(w/2-.046),(belt+2*r)/2,0,.092,belt-2*r+.09,l,color,.04);
      box(side*(w/2-.046),r+.13,0,.092,r*2-.21,span-2*r-.09,color,.04);
      box(0,belt*.86,side*(nose-.12),w-.12,belt*.28,.23,color,.03);
    }
  }else{
  box(0,(belt+.23)/2,0,w-.31,belt-.23,l-.04,color,.15);
  box(0,(belt+r*2)/2,0,w,belt-r*2+.09,l,color,.135);
  box(0,r+.13,0,w,r*2-.21,span-2*r-.09,color,.091);
  }
  for(const side of [-1,1]){
    box(0,r+.13,side*(span/2+r+(l-span-2*r)/4),w-.04,2*r-.22,(l-span-2*r)/2,color,.091);
    box(side*(w/2-.018),.25,0,.065,.12,span-r*2,black);
    box(side*w/2,belt-.058,0,.025,.042,l-.29,chrome);
    box(side*w/2,belt-.18,.08,.036,.057,.23,chrome);
    box(side*(w/2+.055),belt+.105,front-.29,.245,.14,.21,color,.091);
    box(side*(w/2+.07),belt+.105,front-.401,.19,.094,.02,chrome);
    for(const [a,b] of [[front,roofFront],[back,roofBack],[front-.98,front-.98]] as [number,number][]){
      box(side*(w/2-.081),(h+belt)/2,(a+b)/2,.105,Math.hypot(h-belt,b-a),.094,black,0,Math.atan2(b-a,h-belt));
    }
    if(group===2||group===4)box(side*w*.36,h+.052,(roofFront+roofBack)/2,.067,.09,roofFront-roofBack-.25,black);
    if(group===4){
      for(const y of [.63,.74])box(side*w/2,y,0,.032,.081,l-.25,black);
      box(side*(w/2-.07),(h+belt)/2,-.97,.105,h-belt,.11,black);
      box(side*(w/2-.07),(h+belt)/2,-1.67,.105,h-belt,.11,black);
    }
    if(group===3)box(side*(w/2-.06),belt+.15,-nose+.66,.09,.12,1.34,chrome);
    if(group===2)box(side*(w/2-.07),(h+belt)/2,-1.06,.095,h-belt,.13,black);
    if(group===0||group===1)box(side*(w/2-.053),belt-.016,nose-.16,.09,.041,.19,'#ffd580');
  }
  box(0,h-.06,(roofFront+roofBack)/2,w-.095,.12,roofFront-roofBack+.18,color,.058);
  if(group===1){
    box(0,belt-.158,-nose-.009,w*.76,.112,.05,'#74181f');
    box(0,belt-.145,-nose-.044,w*.69,.027,.017,'#fc3924');
    box(0,belt+.018,-nose+.082,w-.16,.061,.19,color,.026);
  }
  if(group===3){
    box(0,belt,-nose+.56,w-.22,.09,1.05,black);
    for(const sign of [-1,1])box(sign*(w/2-.06),belt+.07,-nose+.58,.11,.16,1.12,color);
  }
  if(trim===2)box(0,h+.02,roofBack,w-.12,.055,.25,black);
  if(trim===3)box(0,h+.006,(roofFront+roofBack)*.5,w*.69,.02,.83,'#273748');
  for(const sign of [-1,1]){
    box(0,.36,sign*nose,w-.08,.19,.15,black,.052);
    box(0,.405,sign*(nose+.078),w-.24,.032,.014,chrome);
    box(0,.57,sign*(nose+.016),.45,.145,.045,'#fff2bd');
    for(let j=-3;j<=3;j++)box(.047*j,.572,sign*(nose+.04),.028,.065,.01,'#234c43');
    box(sign*w*.354,belt-.156,nose,.42,.126+trim*.009,.056,'#fff6ca',.025);
    box(sign*w*.37,belt-.174,-nose,.39,.18,.068,'#ae1720',.03);
    box(sign*w*.37,belt-.175,-nose-.036,.35,.043,.016,'#ff644b');
  }
  box(0,belt-.206,nose,w*.45,.29,.07,black,.032);
  for(let i=0;i<=line+2;i++)box(0,belt-.315+.22*i/(line+2),nose+.042,w*.42,.013,.018,chrome);
  box(0,belt-.19,nose+.06,.095,.095,.033,chrome);
  box(0,belt-.2,-nose-.032,.113,.06,.027,chrome);
  if(detail){
    for(const [x,y,z] of spec.seats){
      box(x,y-.11,z+.12,.68,.16,.55,'#533b32',.05);
      box(x,y+.19,z-.157,.61,.71,.13,'#543934',.05);
      box(x,y+.59,z-.146,.31,.2,.13,'#372927',.04);
    }
    box(0,belt-.05,front-.05,w-.22,.17,.24,black);
    part(new T.TorusGeometry(.17,.023,6,28),spec.seats[0]![0],belt,front-.4,black,-.32);
  }else{
    box(.44,belt+.105,front-.67,.4,.38,.29,black);
    part(new T.SphereGeometry(.153,8,6),.44,belt+.41,front-.64,'#583826');
  }
  merge(body);
  const glass=new T.MeshPhongMaterial({color:0x234359,transparent:true,opacity:detail?.31:.75,depthWrite:false,side:T.DoubleSide,shininess:85});
  function pane(x:number,z:number,width:number,depth:number,angle:number,turn=0){
    const window=new T.Mesh(new T.PlaneGeometry(width,depth),glass);
    window.rotation.set(angle,turn,0,'YXZ');window.position.set(x,(belt+h)/2,z);body.add(window);
  }
  pane(0,front-rake/2,w-.15,Math.hypot(h-belt,rake),-Math.atan2(rake,h-belt));
  pane(0,back+aft/2,w-.15,Math.hypot(h-belt,aft),Math.atan2(aft,h-belt));
  for(const side of [-1,1])pane(side*(w/2-.067),(front+back)/2,front-back-.18,h-belt,0,side*Math.PI/2);
  const brake=new T.MeshBasicMaterial({color:0xff4638});
  const wheels:{mount:T.Group;wheel:T.Mesh;end:number}[]=[];
  for(const side of [-1,1]){
    const lamp=new T.Mesh(new T.BoxGeometry(.34,.084,.022),brake);
    lamp.position.set(side*w*.37,belt-.137,-nose-.038); body.add(lamp);
    for(const end of [-1,1]){
      const mount=new T.Group();
      mount.position.set(side*(w/2-.101),r,end*span/2);root.add(mount);
      for(const [radius,x,tint] of [[r,0,'#19191e'],[r*.69,.116,chrome],[r*.55,.124,black]] as [number,number,string][]){
        part(new T.CylinderGeometry(radius,radius,x?.02:.24,20),side*x,0,0,tint,0,Math.PI/2);
      }
      for(let i=0;i<4+trim;i++)box(side*.144,0,0,.026,.044,r*1.22,chrome,0,i*Math.PI/(4+trim));
      const wheel=merge(mount);wheels.push({mount,wheel,end});
    }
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
