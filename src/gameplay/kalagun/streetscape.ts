import * as T from "three";
import {SeededRandom} from "../../engine/tyron/random";
import {elevation,seed,roadSurface,sites,inYard,distance} from "../../world/kalagun";
import {neighbours} from "./neighbours";
import {inStore,inGarage} from "./journey";
import {sign} from "./geometry";
import type {GraphicsPresetName} from "../../engine/rendering/graphics-presets";

export const richness={Potato:0,Low:1,Medium:2,High:3,Ultra:4} as const;
type Batch={p:number[],c:number[],n:number[],k:number[],indices:number[]};
type V=[number,number,number];
const ochre=0xdf922c,cream=0xffe5b4,black=0x202932,leaf=0x336746,red=0xc53b25,blue=0x167c99,wood=0x88502c,steel=0x536367;
const tones=[0x299278,0xe6a031,0xae462f,0x377f91,0xb4536b,0x4b8764];
export const pitches=[
 [217,404.7,red],[224,405,0xf29c22],[235,401,0x147c6e],[250,403,red],[258,403.8,blue],
 [272,381.2,red],[278,384,0x317456],[247,430,0xe79925],[324.6,354.3,0xe18814],[330,363,red],
 [256,374.5,leaf],[232,361,0xc33725],[287,399,blue],[220,423,0x347044],
] as const;
const greens=[0x376638,0x829b34,0x4b7f33,0x225c3d,0x719536,0x95a746];
export const streetLamps=Array.from({length:9},(_,i)=>new T.Vector3(218+i*13,5.75,393.96-i*1.38));
// All shapes use world metres. Combine equal-distance pieces by 24 m cell and share the shader.
// k.x = bend weight, k.y = material response (0 matte, 1 metal, 2 pane, 3 light, 4 water).
export function dressDistrict(scene:T.Scene,preset:GraphicsPresetName,terraces:readonly (readonly [number,number,number])[],palms:readonly (readonly number[])[]){
 const tier=richness[preset];
 const rnd=new SeededRandom(seed+102),roll=(a:number,b:number)=>rnd.range(a,b);
 const batches=new Map<string,Batch>();
 const primitives={box:new T.BoxGeometry(),tube:new T.CylinderGeometry(.5,.5,1,10),bowl:new T.CylinderGeometry(.52,.36,1,9),
 cone:new T.ConeGeometry(.5,1,10),orb:new T.IcosahedronGeometry(.5),ring:new T.TorusGeometry(.36,.138,5,14)};
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.83,side:T.DoubleSide});
 mat.name="Kalagun street materials";
 const tmp=new T.Object3D(),normal=new T.Matrix3(),v=new T.Vector3(),tint=new T.Color();
 let close=false;
 function bin(x:number,z:number){
   const key=Math.floor(x/24)+","+Math.floor(z/24)+","+Number(close);
   if(!batches.has(key))batches.set(key,{p:[],n:[],c:[],k:[],indices:[]});
   return batches.get(key)!;
 }
 function place(type:keyof typeof primitives,col:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,pitch=0,bank=0,bend=0,finish=0){
   const b=bin(x,z),g=primitives[type],a=g.getAttribute("position"),n=g.getAttribute("normal"),off=b.p.length/3;
   tmp.position.set(x,y,z);tmp.rotation.set(pitch,yaw,bank,"YXZ");tmp.scale.set(w,h,d);tmp.updateMatrix();
   normal.getNormalMatrix(tmp.matrix);tint.setHex(col);
   for(let i=0;i<a.count;i++){
    v.fromBufferAttribute(a,i).applyMatrix4(tmp.matrix);b.p.push(v.x,v.y,v.z);
    v.fromBufferAttribute(n,i).applyMatrix3(normal).normalize();b.n.push(v.x,v.y,v.z);
    const shade=.9+.16*a.getY(i);
    b.c.push(tint.r*shade,tint.g*shade,tint.b*shade); b.k.push(bend*(.65+a.getY(i)*.69),finish);
   }
   const idx=g.getIndex();
   for(let i=0;i<(idx?idx.count:a.count);i++)b.indices.push(off+(idx?idx.getX(i):i));
 }
 const block=(col:number,x:number,y:number,z:number,w:number,h:number,d:number,ry=0,rx=0,rz=0,bend=0,finish=0)=>place("box",col,x,y,z,w,h,d,ry,rx,rz,bend,finish);
 const metal=(col:number,x:number,y:number,z:number,w:number,h:number,d:number,ry=0)=>block(col,x,y,z,w,h,d,ry,0,0,0,1);
 function ribbon(col:number,a:V,b:V,w:number,u:number,vz:number,bend:number){
   const s=bin(a[0],a[2]),off=s.p.length/3;
   tint.setHex(col);
   for(const [p,t] of [[a,-1],[a,1],[b,1],[b,-1]] as const){
     const f=p===a?1:w;
     s.p.push(p[0]+t*u*f,p[1],p[2]+t*vz*f);
     s.c.push(tint.r,tint.g,tint.b);s.n.push(-vz,.95,u);s.k.push(bend*(p===a?.24:1),0);
   }
   s.indices.push(off,off+1,off+2,off,off+2,off+3);
 }
 function palm(x:number,z:number,h:number){
   const y=elevation(x,z);
   place("tube",0x855437,x,y+h*.49,z,.32,h,.32,0,0,.023);
   for(let j=1;j<13;j++)place("tube",0x67452f,x+(h*.5-j*h/13)*.023,y+j*h/13,z,.343,.072,.343);
   for(let j=0;j<13;j++){
    const a=j*2.4,dx=Math.sin(a),dz=Math.cos(a),l=roll(2.1,3.6),peak=roll(.45,1.56),drop=roll(.64,2.65);
    const shade=greens[j%greens.length]!;
    const curve=(t:number):V=>[x-.09+dx*l*t,y+h+peak*Math.sin(t*2.1)-drop*t*t,z+dz*l*t];
    const count=6+tier;
    for(let i=0;i<count;i++){
     const t=i/count,start=curve(t),end=curve(t+1/count);
     ribbon(shade,start,end,.85,dz*.075,-dx*.075,.13*t);
     for(const side of [-1,1]){
      const span=(Math.sin(t*Math.PI)*.42+.125)*side;
      const target:V=[end[0]+dz*span+dx*.22,end[1]-.21-Math.abs(span)*.55,end[2]-dx*span+dz*.22];
      ribbon(i%3?shade:greens[(j+1)%greens.length]!,start,target,.08,dx*.21,dz*.21,.11+.23*t);
     }
    }
   }
   for(let i=0;i<5;i++)place("orb",0x787532,x+roll(-.24,.15),h+y-.18,z+roll(-.21,.21),.28,.35,.29);
 }
 for(const [i,p] of palms.entries())palm(p[0]!,p[1]!,5.8+Math.sin(i*72)*1.5);
 for(const [x,z] of [[216,407],[234,412],[245,403],[261,399],[252,376],[326,362],[316,367],[282,395],[272,427],[312,349],[239,359],[218,389],[222,428],[294,408]] as const)palm(x,z,roll(5.4,9));
 function tree(x:number,z:number,h:number){
   const y=elevation(x,z);
   place("tube",0x624120,x,y+h*.38,z,.46,h*.79,.48);
   for(let i=0;i<7;i++){
    const a=2.4*i;
    place("tube",0x5a4226,x+Math.sin(a)*.65,y+h*.64,z+Math.cos(a)*.65,.19,h*.46,.19,a,.73);
    const X=x+Math.sin(a)*1.69,Z=z+Math.cos(a)*1.69,H=y+h*.85+roll(-.45,1.05);
    place("orb",greens[i%6]!,X,H,Z,4,2.64,3.7,a,0,.24,.21);
    for(let k=0;k<tier+2;k++)place("orb",greens[(i+k)%6]!,X+roll(-1.6,1.6),H+roll(-.88,1),Z+roll(-1.4,1.4),2.21,1.62,2.1,a,0,.2,.26);
   }
 }
 for(const [x,z] of [[221.7,389.8],[238.5,405.5],[248.7,387.6],[261.2,385],[273,403],[290,381],[310.6,368],[259,419],[231,421],[249,359],[216,360],[265,365],[304,359],[329,395],[284,415],[227,443],[321,435],[239,427],[308,382],[218,417]] as const)tree(x,z,roll(4.1,6.5));
 function plants(x:number,z:number,size:number,species:number){
   const y=elevation(x,z);
   for(let i=0;i<6;i++){
     const a=i*2.4;
     if(species%2===0){
       const r=size*roll(.44,.92);
       ribbon(greens[(species+i)%6]!,[x,y,z],[x+Math.sin(a)*r,y+r*1.48,z+Math.cos(a)*r],.075,Math.cos(a)*size*.24,-Math.sin(a)*size*.24,.13);
     } else place("orb",greens[(i+species)%6]!,x+Math.sin(a)*size*.52,y+size*roll(.33,.76),z+Math.cos(a)*size*.52,size*.94,size*1.12,size,0,0,.3,.114);
   }
 }
 const keepClear=(x:number,z:number)=>{
   const p={x,z};
   return roadSurface(p)||inYard(p)||inStore(p)||inGarage(p)||Object.values(sites).some(o=>distance(p,o)<2.6)||
    (x>303&&x<333&&z<366)|| (x>241&&x<247&&z<411)||(x>226&&x<232&&z>396&&z<417)||
    (z>=379&&z<=385.65&&x>243&&x<283)||(x>253&&x<263&&z>420)||
    terraces.some(([a,b])=>Math.abs(x-a)<5.15&&Math.abs(z-b)<3.8)||
    neighbours.some(n=>x>=Math.min(n.x,n.tx)-.65&&x<=Math.max(n.x,n.tx)+.65&&z>=Math.min(n.z,n.tz)-.65&&z<=Math.max(n.z,n.tz)+.65);
 };
 const pasture=new SeededRandom(977);
 for(let i=0;i<380+tier*340;i++){
   const x=pasture.range(212,334),z=pasture.range(345,447);
   if(keepClear(x,z))continue;
   const y=elevation(x,z);
   if(i%6===0)plants(x,z,roll(.39,.98),i%5);
   close=true;
   for(let k=0;k<7+tier*2;k++){
     const a=k*2.4,X=x+roll(-.58,.58),Z=z+roll(-.51,.51);
     const h=roll(.075,z>404?.42:.26);
     ribbon([0x778644,0x8c962f,0xb59d4b,0x789135][k%4]!,[X,y,Z],[X+.24*h,y+h,Z+Math.sin(a)*.1],.07,.039*Math.cos(a),.041*Math.sin(a),h*.32);
   }
   if(i%4===1)place("orb",0x9d7c58,x,y+.046,z,.26,.16,.22);
   if(i%8===3)place("tube",wood,x,y+.04,z,.04,.62,.04,i,1.5);
   close=false;
 }
 // Shutter fascias, ribbed roofs, upstairs galleries, fabric and independent shop identities.
 const shops=["NNEKA FABRICS","FAVOUR STORES","KALA PRINTS","NEW HAVEN PHARMACY","TUNDE & SONS","PEACE CLINIC","MAMA'S KITCHEN","ADA BEAUTY","K17 SPARES","GOOD NEWS","OSCAR METALS","SUNNY TYRES","PARK BAKERY","STYLE HOUSE"];
 for(const [i,[x,z,s]] of terraces.entries()){
   const y=elevation(x,z),h=i%3===1?6.4:3.45,F=z+s*3.79,col=tones[i%tones.length]!,rot=s<0?Math.PI:0;
   sign(scene,shops[i]!,"KALAGUN     •     "+(i%3?"OPEN DAILY":"WHOLESALE"),x,y+3.31,F+s*.58,4.35,rot,["#9f3922","#105954","#2e4760","#9a5c16"][i%4]!);
   for(let j=-5;j<=5;j++)block(j%2?col:cream,x+j*.92,y+2.76,F+s*1.12,.94,.32,.08,0,0,0,.055);
   for(const j of [-4.62,-1.52,1.52,4.62])block(cream,x+j,y+1.39,F,.23,2.79,.32);
   for(const j of [-4.8,4.8])metal(steel,x+j,y+1.45,F+s*.97,.086,2.88,.086);
   for(let j=-16;j<=16;j++)for(const k of [-1,1])block(0x914934,x+j*.32,y+h+.36,z+k*1.96,.043,.053,4.06,0,k*.21,0,0,1);
   for(const k of [-1,1]){
    const end=x+k*5.045;
    for(const offset of [-2.1,1.1]){
     block(0x204456,end,y+1.88,z+offset,.095,1.24,1.35,0,0,0,0,2);
     block(cream,end,y+1.21,z+offset,.26,.14,1.63);
     for(let u=-2;u<=2;u++)metal(steel,end+k*.064,y+1.88,z+offset+u*.26,.032,1.29,.034);
    }
    for(let m=0;m<9;m++)place("orb",greens[m%6]!,end,y+roll(.26,1.18),z-2.9+m*.06,.43,.84,.52,0,0,0,.065);
   }
   if(h>5){
     block(cream,x,y+3.89,F+s*.49,10.3,.17,1.48);
     for(let j=-15;j<=15;j++)metal(steel,x+j*.32,y+4.4,F+s*1.12,.05,.92,.056);
     metal(0x202e35,x,y+4.86,F+s*1.12,10,.08,.092);
     block(black,x,y+5.54,F+s*.74,8.2,.029,.03);
     for(let j=-4;j<=4;j++)block(tones[(j+5+i)%6]!,x+j*.79,y+5.19,F+s*.74,.58,.71,.037,0,.07*j,0,.165);
   }
   for(const off of [-3,0,3]){
    block(i%2?0xedc676:0xf0a562,x+off,y+2.47,F+.08*s,.89,.086,.14,0,0,0,0,3);
    if(h>5)block(0x87adc0,x+off,y+4.93,F-.093*s,1.49,1.32,.052,0,0,0,0,2);
   }
 }
 function produce(x:number,z:number,col:number){
   const y=elevation(x,z);
   place("tube",steel,x,y+1.32,z,.067,2.69,.067);
   const sectors=12;
   for(let j=0;j<sectors;j++){
    const a=Math.PI*2*j/sectors,dx=Math.sin(a),dz=Math.cos(a);
    const tone=j%2?cream:col;
    ribbon(tone,[x+dx*1.48,y+2.12,z+dz*1.48],[x,y+2.73,z],0,dz*.405,-dx*.405,.023);
    block(tone,x+dx*1.47,y+2.05,z+dz*1.47,.82,.19,.045,a,0,0,.062);
   }
   block(wood,x,y+.81,z,2.34,.13,1.15);
   for(const q of [-1,1])for(const r of [-1,1])block(wood,x+q*.94,y+.42,z+r*.4,.1,.81,.11);
   for(let j=0;j<3;j++){
     const X=x+(j-1)*.72;
     place("bowl",0xb68144,X,y+.95,z,.7,.19,.71);
     for(let t=0;t<11;t++)place("orb",[0xf34519,0xfead14,0x92bd32][j]!,X+Math.cos(t*2.4)*.22,y+1.096+(t%3)*.051,z+Math.sin(t*2.4)*.207,.171,.174,.18);
   }
   place("bowl",col,x+.55,y+.226,z,.47,.45,.48);
 }
 for(const [x,z,c] of pitches)produce(x,z,c);
 function chair(x:number,z:number,c:number){
   const y=elevation(x,z);
   block(c,x,y+.44,z,.49,.084,.48);
   for(const s of [-1,1])for(const k of [-1,1])block(c,x+s*.216,y+.23,z+k*.216,.048,.47,.048,0,k*.13,-s*.11);
   for(const s of [-1,0,1])block(c,x+s*.19,y+.69,z-.24,.067,.51,.056,.02,-.12);
   block(c,x,y+.94,z-.272,.49,.126,.08);
 }
 for(const [i,[x,z]] of pitches.entries())chair(x-1.56,z+.18,i%2?red:blue);
 // Unfinished block, rebar, sand, cement stock and scaffolding.
 for(const [x,z] of [[283,411],[302,422],[269,363]] as const){
   const y=elevation(x,z);
   block(0xa5977e,x,y+.21,z,7.25,.44,5.4);
   for(const dx of [-3.2,0,3.2])for(const dz of [-2.37,2.37]){
    block(0xb8a387,x+dx,y+2.14,z+dz,.41,4.29,.41);
    for(const u of [-.13,.13])metal(0x753423,x+dx+u,y+4.62,z+dz,.031,1.43,.031);
   }
   block(0xac9c85,x,y+3.39,z,7,.32,5.21);
   for(let i=0;i<5;i++)block(i%2?0xab9980:0x9a907a,x-1.5,y+.58+i*.26,z-2.35,2.9,.235,.29);
   for(let j=0;j<26;j++)block(0xb2a18a,x-3+j%5*.48,y+.114+Math.floor(j/5)*.235,z+3.4,.458,.218,.24);
   place("cone",0xe3aa55,x+2,y+.54,z+3.6,3.24,1.13,2.79);
   for(let j=0;j<14;j++)plants(x-3+roll(-1,1),z+roll(-3,3),roll(.4,1.12),j%2);
 }
 function salvage(x:number,z:number){
   const y=elevation(x,z);
   for(let i=0;i<4;i++)place("ring",0x2b2826,x,y+.12+i*.218,z,.84,.84,.84,0,1.57);
   for(let j=0;j<7;j++)block(wood,x+1.3,y+.16,z-.5+j*.16,1.42,.13,.128);
   for(let j=0;j<3;j++)block(0xb8773c,x+.95+j*.36,y+.44+(j%2)*.4,z,.58,.47,.47,j*.42);
   place("ring",steel,x+.11,y+1,z+.17,.72,.72,.68,.48,.63);
   metal(0x723722,x-1.23,y+.38,z,1.35,.91,.09,0);
 }
 for(const [x,z] of [[252,432.5],[265,432],[271,419],[238,426],[315,399],[277,402],[269,374],[302,407]] as const)salvage(x,z);
 function generator(x:number,z:number){
   const y=elevation(x,z);
   block(black,x,y+.34,z,.9,.56,.49);
   metal(red,x,y+.57,z,.91,.21,.54);
   for(const s of [-1,1])metal(steel,x+s*.48,y+.35,z,.041,.69,.56);
   place("tube",steel,x,y+.28,z+.264,.39,.089,.39,0,1.57);
 }
 generator(232,415);generator(265,437);generator(258,402);
 // Road 8 gutters and utility hardware. Preserve all crossing and gate openings.
 for(let i=0;i<76;i++){
   const x=214+i,center=399-(x-210)*9/82;
   for(const s of [-1,1]){
     const z=center+s*3.08,y=elevation(x,z);
     if(Math.abs(x-244)<2||Math.abs(x-228)<2||Math.abs(x-254)<1.5)continue;
     block(0x493d34,x,y+.032,z,1.02,.067,.46,.109);
     for(const q of [-1,1])block(0xbdab91,x,y+.064,z+q*.22,1,.13,.086,.109);
     if(i%5!==0)block(i%7?0xa6a195:0x857e6a,x,y+.118,z,.94,.055,.41,.109);
     else for(let j=-2;j<=2;j++)metal(steel,x+j*.18,y+.098,z,.046,.047,.44,.109);
     if(i%4===1)plants(x,z+.45*s,.22,2);
   }
 }
 for(const [i,v] of streetLamps.entries()){
   const {x,z}=v;
   metal(steel,x,5.97,z-.63,.087,.094,1.56);
   metal(black,x,5.92,z,.45,.16,.74);
   block(0xffdf8e,x,5.805,z,.413,.07,.61,0,0,0,0,3);
   for(const m of [-1,1])place("tube",cream,x,6.45,z-1.16+m*.78,.14,.33,.14);
   if(i===4||i===7){
     metal(0x506563,x,4.43,z-1.41,1.12,1.31,.88);
     for(let j=-3;j<=3;j++)metal(steel,x+j*.14,4.4,z-.975,.064,1.14,.27);
   }
   if(i%2)sign(scene,"ROOM TO LET","ASK INSIDE",x,1.75,z-1.034,1.35,.05,"#8e3e27");
 }
 for(const [x,z] of [[233,401],[267,402],[330,358],[239,422],[270,431],[286,377]] as const){
   const y=elevation(x,z);
   place("tube",0x165443,x,y+.53,z,.76,1.06,.76);
   place("tube",0x19352e,x,y+1.062,z,.82,.097,.82);
   for(let k=0;k<4;k++)place("orb",k%2?0x332e28:0x595548,x+.33+k*.27,y+.18,z+roll(-.31,.31),.48,.45,.45);
 }
 // A few hand-painted local businesses along the principal pedestrian route.
 for(const [x,z,text,line] of [[219,402,"BOLI & NUTS","ROASTED HERE"],[254,403,"FRESH FRUIT","PINEAPPLE   /   PAWPAW"],[274,383,"MAMA K'S","RICE & STEW"],[322,352,"PARK TEA","BREAD   •   EGG"],[231,364,"KALA TOP UP","AIRTIME   /   DATA"]] as const){
   for(const s of [-1,1])sign(scene,text,line,x,2.12,z+s*1.23,3.22,s<0?Math.PI:0,s<0?"#9c3926":"#11614c");
   for(let j=0;j<8;j++)block(j%2?ochre:cream,x-1.44+.41*j,2.42,z,.42,.073,2.51,0,-.12,0,.032);
 }
 close=true;
 for(let i=0;i<125+tier*145;i++){
   const x=roll(214,330),z=i%3?399-(x-210)*9/82+(i%2?-1:1)*roll(3.43,5.17):roll(400,442);
   if(inYard({x,z})||inStore({x,z})||inGarage({x,z}))continue;
   const y=elevation(x,z);
   if(i%6===0)place("tube",i%2?0x6d998f:0x9ababa,x,y+.052,z,.088,.252,.081,i,1.45);
   else block([0xf3e7c9,0x477a45,0xa05e2a,0xbb9759,0xbbd4cc][i%5]!,x,y+.026,z,roll(.055,.195),.012,.078,i,.12);
 }
 // A layered silhouette beyond the district walls, with illuminated windows at dusk.
 close=false;
 for(let i=0;i<56;i++){
   const x=i%2?roll(156,390):i%4?roll(349,394):roll(146,195);
   const z=i%2?i%4===1?roll(464,497):roll(292,326):roll(302,495);
   const h=roll(7,15)+(i%7===0?15:0),w=roll(6,12);
   block([0x978378,0x968a7d,0xbfc1b6,0x778790,0xb58062][i%5]!,x,h*.5,z,w,h,8);
   block(steel,x,h+.18,z,w+.46,.43,8.4);
   for(let j=3;j<h;j+=2.9)for(const s of [-1,1]){
    block(0x435461,x,j,z+s*4.02,w*.8,1.28,.12,0,0,0,0,2);
    block(0x516370,x+s*(w/2+.02),j,z,.12,1.28,6.8,0,0,0,0,2);
   }
 }
 const parts:Array<{mesh:T.Mesh,near:boolean,x:number,z:number}>=[];
 for(const [key,b] of batches){
    const [x,z,n]=key.split(",").map(Number);
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(b.n,3));
    g.setAttribute("color",new T.Float32BufferAttribute(b.c,3));g.setAttribute("response",new T.Float32BufferAttribute(b.k,2));
    g.setIndex(b.indices);g.computeBoundingSphere();
    const mesh=new T.Mesh(g,mat);mesh.name="Street "+key;
    mesh.castShadow=!n;mesh.receiveShadow=true;scene.add(mesh);
    parts.push({mesh,near:!!n,x:x!*24+12,z:z!*24+12});
 }
 for(const shape of Object.values(primitives))shape.dispose();
 return {mat,update(p:{x:number;z:number},range:number){
   for(const part of parts)part.mesh.visible=distance(p,part)<(part.near?18+tier*6:range)+19;
 }};
}
