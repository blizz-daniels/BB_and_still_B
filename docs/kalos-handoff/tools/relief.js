import { streets as residential, path as estateDrive,total as estateLength } from '../../../src/gameplay/kalos/estates/route.ts'
import { lake,plots as homes,trees as estateTrees } from '../../../src/gameplay/kalos/estates/land.ts'
import {stationAt} from '../../../src/world/emergency.ts'
// Developer-only adaptation of the illustrated map renderer for the unified game sources.
// Render once per fresh page. Never use the illustrative footprints as colliders.
import { westShore, grounds, networks, links, elevation as E } from '../../../src/gameplay/kalos/roads.ts'
import { lots, blocksRoad, inReserve } from '../../../src/gameplay/kalos/blocks.ts'
import * as finance from '../../../src/gameplay/kalos/finance/route.ts'
import {plots as financialPlots,trees as financialTrees} from '../../../src/gameplay/kalos/finance/land.ts'
import * as civic from '../../../src/gameplay/kalos/civic/route.ts'
import {plots as civicPlots,trees as civicTrees} from '../../../src/gameplay/kalos/civic/land.ts'
import * as owu from '../../../src/gameplay/kalos/owu/route.ts'
import {trees as villageTrees,plots as villagePlots} from '../../../src/gameplay/kalos/owu/land.ts'
import * as port from '../../../src/gameplay/kalos/portside/route.ts'
import {plots,clear} from '../../../src/gameplay/kalos/portside/land.ts'
import kerbs from '../../../src/gameplay/kalos/portside/curbs.json'
import * as route from '../../../src/gameplay/kalos/trip.ts'
import * as ridge from '../../../src/gameplay/kalos/campus.ts'
const xz=({x,z})=>[x,z]
const routes=[route.points.slice(0,route.knots[9]+1).map(xz),ridge.points.slice(0,ridge.knots[32]+1).map(xz),port.path,owu.path,civic.path,finance.path,estateDrive]
const legs=[route.marks[9],ridge.end,port.total,owu.total,civic.total,finance.total,estateLength],gate=xz(ridge.sample(ridge.gate))
const site=i=>xz(ridge.sample(ridge.marks[i]))
const eastWall=route.points.slice(route.knots[9],route.knots[10]+1).map(xz)
const cvs=document.createElement('canvas'),ctx=cvs.getContext('2d',{alpha:false});
const C=ctx,T=Math.PI*2,pi=Math.PI,clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
let seed=147573;const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(R()*a.length)],S=0.125,cos=Math.cos,sin=Math.sin;
const A=0.8660254038*S, B=S*.5, H=S, X0=750,Y0=41;
function P([x,z],y=0){return [X0+A*(x-z),Y0+B*(x+z)-H*y]}
const alt=([x,z])=>E(x,z)*1.91;
const F=(p,above=0)=>P(p,alt(p)+above),xy=(p,x,y)=>[p[0]+x,p[1]+y]
const pp=a=>a.map(p=>F(p)),flat=a=>a.map(p=>P(p));
function path(v,closed=false){let p=new Path2D();p.moveTo(...v[0]);for(let i=1;i<v.length;i++)p.lineTo(...v[i]);if(closed)p.closePath();return p}
function stroke(p,col,w,dashes=null){C.lineWidth=w;C.strokeStyle=col;if(dashes)C.setLineDash(dashes);C.stroke(p);if(dashes)C.setLineDash([])}
function line(v,col,w,dashes=null){stroke(path(v),col,w,dashes)}
function fill(p,col){C.fillStyle=col;C.fill(p)}
function poly(v,col,edge=null,w=.27){let p=path(v,true);fill(p,col);if(edge)stroke(p,edge,w)}
function dot([x,y],rx,ry,c,a=0){C.beginPath();C.ellipse(x,y,rx,ry,a,0,T);C.fillStyle=c;C.fill()}
function rndColor(col,k){let c=parseInt(col.slice(1),16);return 'rgb('+[(c>>16),(c>>8)&255,c&255].map(v=>clamp(Math.round(v*k),0,255)).join(',')+')'}
function inside([x,z],v){let yes=false;for(let i=0,j=v.length-1;i<v.length;j=i++){
 let [a,b]=v[i],[c,d]=v[j];if((b>z)!=(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes;
}return yes}
function interp(v,n=22){let a=[];for(let i=1;i<v.length;i++){let [X,Z]=v[i-1],[x,z]=v[i],N=Math.ceil(Math.hypot(X-x,Z-z)/n);for(let j=0;j<N;j++)a.push([X+(x-X)*j/N,Z+(z-Z)*j/N])}return a.concat([v.at(-1)])}
const coast=interp([[1070,6560],[1110,6530],...port.coast.slice(2,-1).reverse(),[2275,570]]);
const clip=interp([[2275,570],[4115,570],[4820,950],[5370,1110],[5840,1010],[6110,809],[6710,790],[7060,888],[7460,1060],[7620,1510],[7650,2390],[7840,2650],[8190,2890],[8220,3510],[8510,4080],[8370,4450],[7580,4650],[6560,4810],[5710,4690],[4840,4550],[4440,4120],[4350,5010],[5050,5460],[5290,6200],[5100,6770],[4600,7030],[3930,7200],[3360,7240],[3160,7220],[2790,7180],[1830,6915],[1220,6690],[1070,6560]]);
const mainland=[...coast,...clip.slice(1)],westEdge=westShore;
const westP=path(pp(westEdge),true),eastP=path(pp(mainland),true),islands=new Path2D();islands.addPath(westP);islands.addPath(eastP);
const hills=path(pp(interp([...grounds,grounds[0]])),true);
const roads=[...residential.filter(r=>!r.existing).map(r=>({...r,district:"estates"})),...finance.streets.filter(r=>!r.existing||r.name==='Market Connector').map(r=>({...r,district:'finance'})),...civic.streets.filter(r=>!r.existing).map(r=>({...r,district:'civic'})),...owu.streets.slice(2).map(r=>({...r,district:'owu'})),...port.streets.map(r=>({...r,district:"port"})),...networks.filter(r=>!r.campusRoute),...links.slice(0,5).map((r,i)=>({...r,district:'ring',name:'Ring'+i})),
{name:'Grand Court',district:'west',w:14,v:routes[0].filter(p=>p[0]<=1680)}, {name:'Old Town Rise',district:'old',w:10.8,v:routes[0].filter(p=>p[0]>=2280)}, {name:'East Wall link',district:'old',w:10.8,v:eastWall},
{name:'University Road',district:'hill',w:13,v:routes[1].concat([[3707,1840]])}];
const bridge=routes[0].filter(p=>p[0]>=1668&&p[0]<=2290);
roads.forEach(r=>{r.p=path(pp(r.v));r.bold=r.w>=13||r.name==='Old Town Rise'||r.name==='Quayside';r.size=(r.w*S+.63)*(r.bold?1.12:1)});
const pins={club:[7152,1484],amara:[6320,1597],circle:[7030,1980],flats:[6997,2510],arcade:[6791,1947],exchange:[6440,3548],park:[7920,3944],silk:[5950,3490],skyline:[6380,3310],zenara:[6958,3626],interchange:[7470,4000],assembly:[4992,2474],court:[4538,2634],museum:[5060,1912],embassy:[5384,2076],terrace:[5450,1700],garden:[4877,2511],square:[4660,5990],school:[4428,6081],farms:[4490,6500],newOwu:[4170,6360],gateway:[3860,6000],fish:[2180,5480],crane:[2187,6042],dock:[2640,6490],customs:xz(port.sample(port.hold)),lookout:port.path.at(-1),freight:port.easternGate,south:[840,5660],hotel:[928,4088],bridge:[1850,4104],quay:[2288,4088],market:[2984,3976],bank:[3544,3136],gate,hostel:site(15),stadium:[2850,1510],senate:[3755,1840],palm:[880,3368],lagoon:[1440,4460],turn:[2295,3140]};
const knot=Object.fromEntries(Object.entries(pins).map(([k,p])=>[k,F(p)]));
const metadata={projection:{S,X0,Y0},routes:routes.map(v=>pp(v.filter((p,i)=>i%3==0||i===v.length-1)).map(a=>a.map(n=>+n.toFixed(3)))),legs,knot,roads:roads.filter(r=>(r.v.length>70||r.district==='port')&&!r.name.startsWith('Ring')).map(r=>({n:r.name,x:F(r.v[Math.floor(r.v.length/2)])[0],y:F(r.v[Math.floor(r.v.length/2)])[1]}))};
window.meta=metadata;
function sea(){
 let grad=C.createRadialGradient(715,473,0,794,487,970);
 for(const [p,c] of [[0,'#227f82'],[.36,'#17646d'],[.7,'#104351'],[1,'#082832']])grad.addColorStop(p,c);
 C.fillStyle=grad;C.fillRect(0,0,1600,1000);
 for(let i=0;i<26000;i++){
   let x=R()*1600,y=R()*1000,t=R();
   dot([x,y],(t*t)*3.7+.19,.08+.23*R(),pick(['#ace6ca1e','#002f3329','#45bdb623']));
 }
 for(let i=-26;i<=26;i++){
   for(const inv of [-1,1]){
     const p=i*85;
     line([[p-345,inv*-395+438],[p+1912,inv*908+438]],'#a6e8d910',.51);
   }
 }
 for(const v of [westEdge,coast]){
   const p=path(pp(v));
   for(const [w,c] of [[75,'#3fb6b013'],[49,'#77e4bb12'],[30,'#51d7b835'],[17,'#59d5bb63'],[11,'#92e4bf8c'],[6,'#e2f5cfcd']])stroke(p,c,w);
   stroke(p,'#e5ffdf5c',.6);
   C.save();C.translate(0,3);stroke(p,'#dafff69c',1.2,[6,4,1.4,2]);C.restore()
   C.save();C.translate(-3,-5);stroke(p,'#e1fff787',.61,[9,6,3,7,1,3]);C.restore()
 }
 for(const p of [westP,eastP]){
    C.save();C.translate(5,10);C.shadowBlur=21;C.shadowColor='#041a208f';fill(p,'#012c3244');C.restore();
 }
 for(const [v,is] of [[westEdge,true],[mainland,false]]){
   for(let i=1;i<v.length;i++){
     let a=F(v[i-1]),b=F(v[i]),d=P(v[i-1],-14),e=P(v[i],-14),cut=!is&&i>=coast.length;
     const col=cut?(b[0]>a[0]?'#134043':'#204f4b'):pick(['#bca779','#a48a5e','#af946e']);
     poly([a,b,e,d],col,col,.2);
     if(cut)for(let k of [.28,.39,.82]){line([xy(a,0,(d[1]-a[1])*k),xy(b,0,(e[1]-b[1])*k)],'#9ee8b346',.61)}
   }
 }
}
function parkland(){
 fill(eastP,'#8fba7c');fill(westP,'#8ab87a');
 C.save();C.clip(islands,'nonzero');
 let g=C.createLinearGradient(990,317,725,818);
 g.addColorStop(0,'#659e69');g.addColorStop(.27,'#8fb96f');g.addColorStop(.57,'#a1be70');g.addColorStop(.84,'#c1af74');g.addColorStop(1,'#aba869');
 C.fillStyle=g;C.fillRect(0,0,1600,1000);fill(westP,'#9fc17d');
 for(let i=0;i<22000;i++){
   const x=R()*1600,y=200+R()*736;
   const r=.42+R()**4*21;
   dot([x,y],r,r*.58,pick(['#2a785324','#fbe89a26','#faffcf14','#2d69491f','#4a9b4e1a']));
 }
 // Thin contour lines at actual 10 metre intervals
 for(let z=600;z<=5070;z+=22){
   for(let x=1750;x<4340;x+=22){
     const v=[[x,z],[x+22,z],[x+22,z+22],[x,z+22]],ys=v.map(p=>E(...p));
     let h=Math.ceil((Math.min(...ys)+.01)/10)*10;
     if(h>Math.max(...ys)||!h)continue;
     let hits=[];
     for(let n=0;n<4;n++){
       const j=(n+1)%4;
       if((ys[n]<h)!=(ys[j]<h)){
         let t=(h-ys[n])/(ys[j]-ys[n]);
         hits.push(P([v[n][0]+(v[j][0]-v[n][0])*t,v[n][1]+(v[j][1]-v[n][1])*t],h*1.91))
       }
     }
     if(hits.length>=2)line(hits,'#376d4c75',.54)
   }
 }
 for(const r of roads){
   if(r.name.startsWith('Ring'))continue;
   if(r.district==='owu')continue;
   const urban=r.district==='old',w=urban?14:r.district==='west'?19:21;
   stroke(r.p,urban?'#c6ad78b3':'#d7d18d6b',w)
 }
 for(const p of [path(pp(coast)),westP]){
   stroke(p,'#d8cc8d',5.8);stroke(p,'#fbedbd',2.6);
 }
 C.restore();
 stroke(path(pp(clip)),'#e7cc95',1.45);
 poly(flat(rect(2340,5982,350,400)),'#ab9d88');
 poly(flat(rect(2118,6238,148,68)),'#cfb58e');
}
function streets(){
 C.save();C.clip(islands);
 for(const [extra,c] of [[1.95,'#53513c8c'],[1.43,'#f3dfab'],[0,'#525456']])
  for(let r of roads){
     const earth=r.district==='owu'&&r.surface!=='tar'
     const col=r.surface==='laterite'?'#ac5e37':r.surface==='worn'?'#886551':'#dfb36f'
     stroke(r.p,earth?col:extra===0&&r.district==='old'?'#695c51':c,r.size+(earth?.27:extra))
   }
 for(const r of roads){
   if(!r.bold)continue;stroke(r.p,'#ecd694b0',.34,[2.36,2.1]);
 }
 for(const b of finance.bridges){
    const a=Array.from({length:62},(_,i)=>{let u=b.length*i/61;return F(finance.deckPosition(b,u),finance.level(b,u)*2)})
    line(a.map(p=>xy(p,1.1,2.4)),'#352d2b82',4.9);line(a,'#ffdf99',4.5);line(a,'#47475c',3.4);line(a,'#fff3be',.45,[2,2])
 }
 for(const v of kerbs.fills)poly(pp(v),'#525456')
 C.restore()
 const north=networks.find(r=>r.name==='North Causeway').v.filter(p=>p[1]<=2980);
 const south=networks.find(r=>r.name==='South Causeway').v.filter(p=>p[1]>4960);
 const ring=links[0].v.filter(p=>p[0]<1850)
 const deck=(v,w)=>{
   let p=path(pp(v));
   C.save();C.translate(2.8,3.35);stroke(p,'#002d3b94',w+1);C.restore();
   for(let j=4;j<v.length-1;j+=Math.round(61/Math.hypot(v[1][0]-v[0][0],v[1][1]-v[0][1]))){
      const a=F(v[j]),b=P(v[j],-6);line([a,b],'#594a39',2.4);dot(b,2.7,.72,'#d0eff6aa');
   }
   stroke(p,'#533f32',w+1.53);stroke(p,'#f5d5a2',w+1);stroke(p,'#465058',w);stroke(p,'#fcd479',.45,[3,2]);
 };
 deck(north.concat(ring.slice(1)),4.15);deck(south.concat(links[1].v.slice(1,27)),4);deck(bridge,5.3);
}
window.make=(k)=>{
 seed=147573;objects.length=0;
 cvs.width=k*1600;cvs.height=k*1000;C.scale(k,k);
 C.lineJoin='round';C.lineCap='round';sea();parkland();streets();
 if(window.scenery)window.scenery()
 return cvs.toDataURL('image/webp',.94);
}
const objects=[];
const queue=(x,z,fn,bias=0)=>objects.push({key:x+z+bias,fn})
const vadd=(p,q)=>[p[0]+q[0],p[1]+q[1]]
const local=(x,z,a)=>{let u=cos(a),v=sin(a);return (i,j)=>[x+i*u+j*v,z+j*u-i*v]}
const rect=(x,z,w,l,a=0)=>{let q=local(x,z,a);return [q(-w/2,-l/2),q(w/2,-l/2),q(w/2,l/2),q(-w/2,l/2)]}
const lift=(v,h)=>v.map(p=>xy(p,0,-h*H))
const interp2=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
const roofs=['#e68a50','#ce6945','#e99759','#b95b3e','#c45e37','#dfb274','#bd7855','#d5673e','#efab6a','#db7745','#c3774b','#a8b1a1','#73a19b'];
const campus=['#286a60','#457e6d','#388073','#cd6841','#e9b15b','#2d6968','#f4dba1'];
const ivory='#fbebc1';
function box(v,h,wall,top,style=0,cols=0){
 const roof=lift(v,h);
 const j=v.reduce((ix,p,i)=>p[1]>v[ix][1]?i:ix,0);
 for(let q of [-1,1]){
    const k=(j+4+q)%4;
    let a=v[j],b=v[k],u=roof[j],w=roof[k];
    let bright=b[0]<a[0],fillColor=typeof wall==='string'?rndColor(wall,bright?1.02:.737):wall[bright?0:1];
    poly([a,b,w,u],fillColor,'#24332991',.195);
    if(style===1||style===3){
      let floors=clamp(Math.round(h/(style===1?10:8)),1,11);
      let c=bright?'#408188':'#205165';
      for(let i=0;i<floors;i++){
        let from=(i+.19)/floors,to=(i+.71)/floors;
        let p=interp2(a,u,from),s=interp2(b,w,from),m=interp2(a,u,to),n=interp2(b,w,to);
        poly([interp2(p,s,.04),interp2(p,s,.96),interp2(m,n,.96),interp2(m,n,.04)],c);
      }
      let windows=cols||clamp(Math.floor(Math.abs(a[0]-b[0])/1.32),1,8);
      for(let i=1;i<windows;i++)line([interp2(a,b,i/windows),interp2(u,w,i/windows)],style===3?'#fff0c6d9':'#d4e4c17d',style===3?.38:.17);
    }else if(style===2&&Math.abs(b[0]-a[0])>1.4){
      for(let i of [.23,.71])line([interp2(a,b,i),interp2(u,w,i)],'#4d3e32ba',.37)
    }
 }
 if(top)poly(roof,top,'#37352686',.2);
 return roof
}
function hip(roof,col){
 let u=interp2(roof[0],roof[3],.5),v=interp2(roof[1],roof[2],.5);
 let a=xy(interp2(u,v,.16),0,-.81),b=xy(interp2(u,v,.84),0,-.81);
 for(let i=0;i<4;i++){
   let p=roof[i],q=roof[(i+1)%4],r=i===1?[b]:i===3?[a]:i===0?[b,a]:[a,b];
   poly([p,q,...r],rndColor(col,[1.06,.83,.92,1.18][i]),'#42271875',.13)
 }
 line([a,b],'#ffedb670',.22)
}
function arch(){
 const entries=lots;

 for(let {x,z,r,w,l,h,paint,id,at} of entries){
   if(serviceRoof(x,z))continue;
   if(!inside([x,z],x<1690?westEdge:mainland))continue;
   const isl=x<1690, uni=!isl&&z<2900;
   if((isl&&Math.hypot(x-928,z-4088)<75)||(!isl&&(Math.hypot(x-2984,z-3976)<67||inReserve(x,z,8)||Math.hypot(x-gate[0],z-gate[1])<43)))continue;
   const temp=R(),modern=isl&&(id>25||h>8);
   if(isl){w*=1.08;l*=1.26;h*=2.36+temp*.72}
   else if(uni){w*=1.18;l*=1.20;h*=1.53}
   else {w*=1.17;l*=1.28;h*=1.36}
   let y=alt([x,z]),q=local(x,z,r);
   const v=rect(x,z,w,l,r).map(p=>P(p,y));
   const yard=rect(x,z,w+6,l+7,r).map(p=>P(p,y-.2));
   poly(yard,uni?'#d4c995':isl?'#f4d7a0':'#d6975f','#6b744878',.27);
   let sh=v.map(p=>xy(p,h*.136,h*.05));
   poly(v.concat(sh.slice().reverse()),'#11372833');
   poly(sh,'#27312457')
   const tint=uni?pick(campus):isl?pick(['#f9f3d4','#f5db9b','#fcf0d2','#b2d5bf','#78aaa0','#fef1db']):pick(roofs);
   const wall=uni?pick(['#e5a267','#ffcc88','#fbe0ae','#f3c080','#cf7343']):isl?pick(['#fff1cd','#faf6e1','#edd7ad','#ffe8bb']):paint;
   queue(x,z,()=>{
      const roof=box(v,h,wall,tint,isl&&modern?1:uni?3:2);
      if(uni||!isl&&temp<.87)hip(roof,tint)
      else if(isl){
        const v2=rect(...q(0,-l*.1),w*.6,l*.47,r).map(p=>P(p,y+h+.08));
        if(temp<.36)poly(v2,pick(['#3a8b93','#57888a','#63bbbd']),'#efd997',.3)
        else box(v2,3.6,'#c8b88b',ivory)
        if(h>=42)line([P([x,z],y+h),P([x,z],y+h+10)],'#654532',.3)
      }
   });
   // A few tanks, yard walls and small outbuildings in the deeper Old Town lots.
   if(!isl&&!uni&&temp<.82){
     let [X,Z]=q(0,-l*.5-8.7);
     if(!blocksRoad(X,Z,7)&&!inReserve(X,Z,30)){
       let back=rect(X,Z,w*.71,9,r).map(p=>F(p));
       poly(back,'#d3925e');
       queue(X,Z,()=>{box(back,6.5,'#ceb288',tint);dot(F([X,Z],9),.51,.5,'#554b3e')})
     }
   }
 }
}
const greens=[['#2c6a49','#519345','#87b74f'],['#145945','#348359','#6fa853'],['#254f38','#658e3e','#aec558'],['#216447','#3b8857','#72b56f'],['#165143','#267454','#549b5f'],['#385d30','#769c3e','#bfcb52']];
function tree(x,z,size,palm=false,special=false){
   let p=F([x,z]),h=size*(palm?1.94:1.17),q=xy(p,0,-h);
   let tint=pick(greens);
   if(special)tint=pick([['#843c25','#d65831','#ff9b46'],['#703247','#ac5677','#e18e96'],['#6f456b','#a073aa','#cea3cc']])
   dot(xy(p,size*.57,.2),size*1.05,size*.57,'#1e462e69',.28)
   queue(x,z,()=>{
      line([p,q],palm?'#65472b':'#674a2b',.43);
      if(palm){
        for(let j=0;j<7;j++){
          let a=(j+.25)*T/7,dx=cos(a)*size*1.18,dy=sin(a)*size*.74;
          poly([q,xy(q,.48*dx+dy*.24,.52*dy-size*.28),xy(q,dx,dy+size*.23),xy(q,.52*dx-dy*.28,.52*dy-size*.04)],j%2?tint[0]:tint[1])
        }
        dot(q,.45,.42,tint[2])
      }else{
        let s=size,top=xy(q,-s*.22,-s*.22);
        dot(q,s,s*.96,tint[0]);dot(top,s*.85,s*.8,tint[1]);dot(xy(top,-s*.23,-s*.28),s*.55,s*.5,tint[2]);
        if(s>1.54)dot(xy(q,s*.51,-s*.4),s*.38,s*.37,tint[1]);
      }
   })
}
function grove(){
 const bins=new Map();
 const key=(x,z)=>Math.floor(x/40)*1024+Math.floor(z/40);
 for(const lot of lots){const k=key(lot.x,lot.z);if(!bins.has(k))bins.set(k,[]);bins.get(k).push(lot)}
 const near=(x,z)=>{let k=key(x,z);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(bins.get(k+1024*a+b)?.some(p=>(p.x-x)**2+(p.z-z)**2<(Math.max(p.w,p.l)*.54+4)**2))return true;return false}
 for(let j=0;j<4800;j++){
    let x=R()*4380,z=R()*4500+560,isl=x<1665,uni=!isl&&z<2900;
    if(!inside([x,z],isl?westEdge:mainland))continue;
    let shape=cos(x/160)+sin(z/149)+.8*cos(z/62+x/71);
    let max=4+R()*10;
    if(shape<-.35)max=1;
    if(shape>1.1)max+=7;
    for(let i=0;i<max;i++){
      let X=x+(R()-.5)*117,Z=z+(R()-.5)*118;
      if((X>4060&&Z<3580)||!(inside([X,Z],isl?westEdge:mainland)))continue;
      if((Z>4820&&!clear(X,Z,2))||blocksRoad(X,Z,6)||near(X,Z)||inReserve(X,Z,6)||Math.hypot(X-928,Z-4088)<60||Math.hypot(X-2984,Z-3976)<74)continue;
      tree(X,Z,.68+R()**.8*(uni?1.95:isl?1.54:1.56),isl&&R()<.21,uni&&R()<.027)
    }
 }
 for(const r of roads){
   if(r.district==='estates'||r.district==='finance'||r.district==='civic'||r.district==='owu'||r.name.startsWith('Ring')||r.name.includes('Causeway'))continue;
   let t=0;
   for(let i=2;i<r.v.length;i++){
     let [x,z]=r.v[i],dx=x-r.v[i-1][0],dz=z-r.v[i-1][1],l=Math.hypot(dx,dz);
     if(!l)continue;t+=l;if(t<34)continue;t=0;
     const isl=r.district==='west',uni=r.district==='hill';
     for(let d of [-1,1]){
       let X=x+d*dz/l*(r.w/2+5.5),Z=z-d*dx/l*(r.w/2+5.5);
       if(!inside([X,Z],isl?westEdge:mainland)||inReserve(X,Z,2))continue;
       if(Z>4930&&(!clear(X,Z,1.3)||(X<2540&&Z>5760&&Z<6300)))continue;
       if(R()<.65&&blocksRoad(X,Z,4)===false)tree(X,Z,1+R()*.66,isl,uni&&R()<.18)
     }
     if(R()<.27){
        const car=pick(['#f4c540','#d14e31','#fcf1dc','#2a9398','#c2d8cc']);
        const a=Math.atan2(dx,dz),u=R()>.5?1.85:-1.85;
        const v=rect(x+u*dz/l,z-u*dx/l,3.9,8.25,a).map(p=>F(p));
        if(inside([x,z],isl?westEdge:mainland))queue(x,z,()=>box(v,2.5,'#30454b',car))
     }
   }
 }
}
window.scenery=()=>{arch();grove();waterfront();village();heights();financial();residences();if(window.landmarks)window.landmarks();objects.sort((a,b)=>a.key-b.key);for(const b of objects)b.fn()}
const shape=(x,z,w,d,a=0,h=0)=>rect(x,z,w,d,a).map(p=>F(p,h))
function marina(){
 for(let i=0;i<6;i++){
   const x=828+i*43;
   box(flat(rect(x,5072,9,135)),4,'#875734','#c09060');
   box(flat(rect(x,5139,22,9)),5,'#a96d45','#d2aa79');
   for(const d of [-1,1])for(let j=0;j<3;j++){
     if(R()<.24)continue;
     const z=5076+j*23,q=local(x+d*11,z,.11),v=flat([q(-5,-9),q(5,-9),q(5,5),q(0,12),q(-5,5)]);
     poly(v,ivory,'#374747',.22);
     poly(flat(rect(...q(0,-1),6,9,.11)),pick(['#8e4432','#58a9b0','#2b5761']))
   }
 }
 for(let i=0;i<6;i++){
    const x=2050-i*9,z=4023+42*i;
    if(i===2||i===3)continue;
    box(flat(rect(x,z,115,9)),4,'#594b2e','#bf9866');
    for(let j=0;j<5;j++){
      const q=local(x-45+j*19,z+12,.07);
      poly(flat([q(-6,-5),q(6,-5),q(9,0),q(5,4),q(-6,4),q(-9,0)]),pick(['#efa85f','#c5824b','#fad488']),'#473727',.23);
    }
 }
 for(let [x,y,a,s] of [[655,259,.63,.83],[628,411,-.29,.93],[686,335,.49,.61],[346,598,.01,.7],[397,556,1.05,.83],[112,544,-.33,1.1],[93,382,-.46,.58],[740,195,-.53,.71],[281,584,-.22,.38],[528,591,.58,.41]]){
   C.save();C.translate(x,y);C.rotate(a);C.scale(s,s);
   for(let side of [-1,1]){
     line([[-62,side*12],[-37,side*7],[-9,side*3],[3,side*1.5]],'#a7e7c898',.64);
     for(let k=0;k<90;k++){
       let t=R();dot([-t*49-6,side*R()*t*9],R()*1.53,.13+R()*.36,'#c5ffed5c')
     }
   }
   dot([1.8,2.2],8,2.13,'#0b303d77');
   poly([[-7,-2.1],[3.6,-2],[9,.03],[3,2.2],[-7,2.1]],'#ffedbf','#223e3f',.64);
   poly([[-4,-1.9],[2.7,-1.67],[4,0],[2.7,1.55],[-4,1.5]],'#397981','#eec878',.53);
   C.restore()
 }
}
function hotel(){
 const [x,z]=pins.hotel;
 const slab=(x,z,w,d,h=0)=>shape(x,z,w,d,0,h);
 const m=F([x,z]);
 poly(slab(x,z,102,80),'#e7b877','#e8e3bb',.35);
 queue(x,z,()=>{
   poly([m,xy(m,18,-20),xy(m,29,-13),xy(m,13,5)],'#22322945');
   box(slab(x,z,91,49),19,'#f7d399','#fff0c2',3,7);
   box(slab(x,z,69,33,19),99,['#ffe4a1','#e9ae67'],'#ffeec9',1,8);
   for(let j=0;j<=3;j++)box(slab(x,z,75,36,20+j*31),4,'#f8d99b',ivory);
   box(slab(x,z,41,23,118),9,'#b87c49','#fff2c3');
   box(slab(x,z,31,18,127),3,'#955a37','#f0b338');
   for(const side of [-1,1])box(slab(x+side*36,z,6,37,19),107,'#fcdd97','#fff1d1');
   box(slab(x,z+30,26,17),9,'#6d4d28','#ed9448')
 },6);
 for(let k of [-1,1])for(let j=0;j<3;j++)tree(x+k*(23+j*11),z+37,2.26,true);
 const [a,b]=F(pins.palm);
 dot([a,b],5.56,3.14,'#e9ca84');dot([a,b],4.38,2.61,'#21777e');dot([a,b],3.83,2.35,'#51cfd0');
 line([[a,b],[a,b-6]],'#ffefa9',.89);dot([a,b-6],1.44,1.17,'#ffbe2d')
}
function market(){
 const [x,z]=pins.market;
 for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++){
    let [X,Z]=local(x,z,.18)(i*15,j*16);
    if(blocksRoad(X,Z,4))continue;
    const c=pick(['#d04924','#ec7738','#ffcd57','#2e9188','#efead7']);
    const v=shape(X,Z,13,13,.18);
    queue(X,Z,()=>{const r=box(v,9,'#955033',c);hip(r,c);for(let k of [.22,.52,.8])line([interp2(r[0],r[1],k),xy(interp2(r[2],r[3],1-k),0,-.25)],'#ffebb3',.35)})
 }
}
function arena(){
 const [x,z]=pins.stadium,h=alt([x,z]);
 const q=(a,b,k=0)=>P([x+a,z+b],h+k);
 const loop=(r,d)=>Array.from({length:82},(_,i)=>{
    let t=(i-(i>40?41:0))*pi/40+(i<=40?0:pi);
    return q((i<=40?d:-d)+sin(t)*r,cos(t)*r)
 });
 const r=(a,b,w,l,k=0)=>rect(a,b,w,l).map(p=>q(...p,k));
 poly(r(0,0,268,202),'#d8c7a2');
 poly(loop(83,49),'#216657',ivory,.81);
 for(let side of [-1,1])for(let i=0;i<4;i++){
    let front=r(0,side*(75+6*i),163,7,4+i*4);
    box(front,6,'#643c31',i%2?'#e9a74a':'#275858');
 }
 poly(loop(67,47),'#d35b36','#ffdc9d',.54);
 for(let i=0;i<4;i++)stroke(path(loop(56+i*2.74,47),true),'#ffe899b3',.27)
 poly(loop(52,47),'#418449',ivory,.36);
 for(let i=0;i<12;i++)poly(r(i*10-55,0,10,78),i%2?'#7fba44':'#98ca51');
 stroke(path(r(0,0,120,78),true),'#fff9da',.34);
 line([q(0,-39),q(0,39)],ivory,.33);
 stroke(path(loop(11,0),true),ivory,.34);
 for(let side of [-1,1]){
    stroke(path(r(51*side,0,18,42),true),ivory,.36);
    box(r(0,94*side,165,13),21,'#b65732','#ffc365');
    box(r(0,86*side,178,23,22),4,'#fbcd77',side===1?'#176060':'#ffedc5');
    for(let k of [-1,1]){
      const a=q(side*98,73*k),b=q(side*98,73*k,42);
      line([a,b],'#2b4545',.65);dot(b,1.7,.9,'#fff8d6');line([xy(b,-1.8,-.6),xy(b,2,.3)],'#5e5d50',.6)
    }
 }
}
function halls(){
 const [x,z]=pins.senate;
 const floor=(a,b,w,d,h=0)=>shape(x+a,z+b,w,d,0,h);
 queue(x,z,()=>{
   box(floor(-9,0,74,142),7,'#c39773','#f5df9d');
   box(floor(0,0,40,132,7),46,'#e4a070','#f9d9a0',3,12);
   box(floor(0,0,44,137,53),6,'#ffddaa','#1c5d5c');
   box(floor(0,0,26,25,58),57,'#d78545','#ffe6aa',0);
   for(let i of [60,78,111,117])box(floor(0,0,29,29,i),3,'#f4c088','#ffecc1');
   for(let d of [[0,13],[13,0]]){
     let p=F([x+d[0],z+d[1]],95);
     dot(p,1.39,1.93,ivory);line([xy(p,-.7,-.58),p,xy(p,.38,-1.29)],'#2a4649',.24)
   }
   for(let i=0;i<4;i++)box(floor(0,0,27-i*5,27-i*5,120+i*3),3.12,'#174746','#399384');
   line([F([x,z],131),F([x,z],149)],'#ffc247',.43);
   dot(F([x-53,z]),3.4,1.83,'#45c5bc');dot(F([x-53,z],3),.86,1.22,ivory)
 },94);
 for(const s of [-1,1])for(let i=0;i<5;i++)tree(x-39-7*i,z+s*27,1.34,true)
 const [X,Z]=gate;
 queue(X,Z,()=>{
   for(const s of [-1,1])box(shape(X+21*s,Z,10,12),30,'#c05d37',ivory);
   box(shape(X,Z,60,10,23),11,['#124f50','#de8c38'],ivory)
 },6)
}
window.landmarks=()=>{marina();hotel();market();arena();halls()}

// Match the world plots, yard stacks, cargo ship, pier stations and estate pitch.
function waterfront(){
 for(const {x,z,w,d,yaw,floors,industrial} of plots){
   if(serviceRoof(x,z))continue;
   if(!inside([x,z],mainland))continue;
   const h=industrial?14+R()*7:5.25*floors;
   const v=shape(x,z,w,d,yaw),top=industrial?pick(['#497780','#86a2a9','#ced6cd','#467981','#889ea2','#dd7246']):pick(roofs);
   poly(shape(x,z,w+6,d+7,yaw),industrial?'#b8aa8f':'#ceaa81','#74563866',.3);
   poly(v.map(p=>xy(p,h*.14,h*.08)),'#21342f55');
   queue(x,z,()=>{
     const r=box(v,h,industrial?'#f4e1ba':'#f6b979',top,industrial?2:1);
     hip(r,top);
     if(industrial) for(let k=1;k<=4;k++){
       const f=k/5;line([interp2(r[0],r[1],f),interp2(r[2],r[3],1-f)],'#fcf8e472',.24)
     }
   });
 }
 for(let i=0;i<6600;i++){
   const x=1060+3150*R(),z=4860+2320*R();
   if(!inside([x,z],mainland)||!clear(x,z,5)||blocksRoad(x,z,6))continue;
   if(x>3720||x<2540&&z>5740&&z<6450||x<2230&&z<5750||x>3900&&z<5050)continue;
   if(sin(x*.018)+cos(z*.026)<-.25)continue;
   tree(x,z,.82+R()*1.75,R()<.19);
 }
 const hues=['#cc482a','#ea8b31','#357e88','#145466','#f7c471','#a93626','#168382'];
 for(let i=0;i<7;i++)for(let j=0;j<16;j++){
   const x=2322+i*19,z=5856+j*19;
   if(j%5===4)continue;
   queue(x,z,()=>box(shape(x,z,16,11),5+R()*13,'#934938',pick(hues),2))
 }
 for(let i=0;i<6;i++){
   const x=2366+i*22,z=6157;
   queue(x,z,()=>{
     box(shape(x,z,16,16),35,'#c9c0ab',ivory);
     dot(F([x,z],35),2.1,1.26,'#fff3ce');
     dot(F([x,z],36),1,.46,'#a97651')
   })
 }
 const q=local(2138,6039,0);
 queue(2138,6039,()=>{
   const hull=[q(-20,-94),q(20,-94),q(20,82),q(0,115),q(-20,82)];
   const low=flat(hull),deck=lift(low,13);
   poly(low,'#192a34','#da5d37',1.55);
   for(let i=0;i<4;i++)poly([low[i],deck[i],deck[i+1],low[i+1]],'#1c3440');
   poly(deck,'#ac9a70',ivory,.5);
   box(shape(2138,5965,36,32,0,13),34,'#fff4d1','#eff7d9',1);
   line([F(q(0,-74),48),F(q(0,-74),73)],'#fcebc6',.68);
   for(let j=0;j<8;j++)for(let i=-1;i<=1;i++)box(shape(2138+i*11,5998+j*17,10,16,0,13),11,'#8d4839',pick(hues),2);
 });
 for(let k=0;k<4;k++){
   const z=5906+68*k,x=2187;
   queue(x,z,()=>{
     const p=(i,h,d=0)=>F([x+i,z+d],h);
     const beam=(a,b,w,col='#ffb135')=>{line([a,b],'#533535',w+.45);line([a,b],col,w)};
     for(const j of [-10,10]){
       for(const sign of [-1,1])beam(p(19*sign,0,j),p(-5,90,j),1.35,'#e35923');
       beam(p(-77,52,j),p(35,52,j),1.9);
       for(const i of [-75,-47,35])beam(p(i,52,j),p(-5,90,j),.38,'#ffe184');
     }
     beam(p(-5,90,-10),p(-5,90,10),1.44);
     beam(p(-59,52),p(-59,29),.51,'#263f38');
     box(shape(x-59,z,10,15,0,24),6,'#bc3622','#ffba40');
   },90)
 }
 for(let k=0;k<6;k++){
   const z=5494+k*46,x=2106+(z-5500)*.28;
   box(shape(x-21,z,69,7),4,'#865b48','#d9ac6a');
   for(let i=0;i<5;i++){
     const v=shape(x-10-i*11,z+(i%2?-12:12),7,18,.1*i);
     poly(v,pick(hues),ivory,.34);
   }
 }
 for(let i=0;i<16;i++){
   const x=2140+i*8,z=5470-1.9*i;
   queue(x,z,()=>box(shape(x,z,7,13),6,'#955632',pick(hues)))
 }
 box(shape(2110,5560,37,23),12,'#be9963','#097a72');
 poly(shape(2140,6362,100,65),'#ad693a');
 poly(shape(2140,6362,80,48),'#409657',ivory,.41);
 line([F([2140,6338]),F([2140,6386])],ivory,.36);
 for(let i=0;i<16;i++)tree(1990+i*12,6325+R()*6,2,true)
}

function village(){
 C.save();C.clip(eastP)
 for(let i=0;i<56;i++){
   let x=3950+R()*975,z=6595+R()*290
   let v=shape(x,z,72+R()*51,51+R()*53,R()*.42)
   poly(v,pick(['#b69a52','#8a9935','#bd7644','#92894a']),'#ead382',.33)
   for(let j=.1;j<1;j+=.16)line([interp2(v[0],v[3],j),interp2(v[1],v[2],j)],'#644f3566',.4)
 }
 for(const p of villageTrees)if(p.x>3800&&p.size>6&&inside([p.x,p.z],mainland))tree(p.x,p.z,p.size*.127,p.palm)
 for(const {x,z,w,d,yaw,k,kind} of villagePlots){
   if(serviceRoof(x,z))continue;
    const col=kind==='hall'||kind==='school'?'#24695b':roofs[k%roofs.length]
    const h=kind==='duplex'?14:kind==='hall'?16:8
    poly(shape(x,z,w+7,d+9,yaw),'#cd9756')
    queue(x,z,()=>hip(box(shape(x,z,w*1.28,d*1.3,yaw),h,'#eeb57a',col),col))
 }
 dot(F([4660,5990]),7,3.9,'#efb873')
 tree(4643,5990,3)
 queue(4660,5990,()=>{box(shape(4660,5990,13,13),12,'#bd673e',ivory);line([F([4660,5990],12),F([4660,5990],38)],'#75432d',1.5)})
 C.restore()
}

function heights(){
 C.save();C.clip(eastP)
 for(const {x,z,palm,size} of civicTrees)if(x>4090&&inside([x,z],mainland))tree(x,z,size,palm)
 for(const {x,z,w,d,floors,yaw,kind,k} of civicPlots){
   if(serviceRoof(x,z))continue;
   if(x<4040||!inside([x,z],mainland))continue
   const slab=shape(x,z,w,d,yaw),h=floors*5.6;
   poly(shape(x,z,w+11,d+11,yaw),'#d6c395')
   if(kind==='fountain'||kind==='memorial'){
    dot(F([x,z]),5,2.9,kind==='fountain'?'#2ecace':'#569042')
    queue(x,z,()=>line([F([x,z]),F([x,z],kind==='memorial'?43:13)],ivory,1.9))
   }else queue(x,z,()=>{
     const col=kind==='villa'?roofs[k%roofs.length]:kind==='ministry'?'#ffcf79':campus[k%campus.length]
     const roof=box(slab,h,'#f6e4c6',col,3);
     if(kind==='assembly'){
      box(shape(x,z,92,61,0,h),17,ivory,'#286368',3)
      for(let i=0;i<12;i++)dot(F([x,z],h+17+i*1.85),5.6*Math.sqrt(1-(i/12)**2),3,i===11?'#ffdb58':'#278678')
      line([F([x,z],h+36),F([x,z],h+54)],goldCivic,.85)
     }else if(kind==='villa'||kind==='residence')hip(roof,col)
     else box(shape(x,z,w*.52,d*.5,yaw,h),3,'#ceb797',ivory)
   })
 }
 C.restore()
}
const goldCivic='#ffce61'

function financial(){
 C.save();C.clip(eastP)
 for(const t of financialTrees)if(inside([t.x,t.z],mainland)&&(t.x>6230||t.z>3520))tree(t.x,t.z,t.size,t.palm)
 for(const {x,z,w,d,floors,yaw,kind,k} of financialPlots){
   if(serviceRoof(x,z))continue;
   if((x<6190&&z<3520)||!inside([x,z],mainland))continue
   const h=floors*3.6,slab=shape(x,z,w,d,yaw)
   poly(shape(x,z,w+6,d+8,yaw),'#d2ba94')
   queue(x,z,()=>{
     const roof=kind==='park'?'#e98043':kind==='spire'?'#efbd66':kind==='exchange'?'#198677':['#d0dcd2','#94b9bc','#7a9597','#e9d9b3'][k%4]
     box(slab,h,k%4?'#bed2d0':'#e4be92',roof,3)
     if(kind==='spire'){
        box(shape(x,z,w*.65,d*.65,yaw,h),35,ivory,'#ffd279',1)
        line([F([x,z],h+35),F([x,z],h+94)],'#fff1cd',.86)
     }else if(floors>10)box(shape(x,z,w*.58,d*.58,yaw,h),7,'#89a5b1',ivory)
   })
 }
 C.restore()
}

function serviceRoof(x,z){
 const p=stationAt(x,z);if(!p||p.property)return false
 const {w,d,yaw,kind,area}=p
 const colour={watch:'#eead3b',hospital:'#1f9a80',police:'#317bb3',fire:'#d24a32'}[kind]
 const h=area===5?8:kind==='hospital'?32:16
 queue(x,z,()=>{
   box(shape(x,z,w,d,yaw),h,'#f7ecd4',colour,3)
   const b=F([x,z],h+.9)
   line([xy(b,-.7,0),xy(b,.7,0)],'#fff2cf',.37)
   if(kind==='hospital')line([xy(b,0,-.62),xy(b,0,.62)],'#fff2cf',.38)
 })
 return true
}

function residences(){
 C.save();C.clip(eastP)
 poly(pp(lake),'#40abab','#e2cf98',1.2)
 for(let i=0;i<35;i++){
   let p=F([7184+250*(R()-.5),1262+159*(R()-.5)])
   line([p,xy(p,2,1)],'#a3e4d8',.35)
 }
 poly(shape(6510,1910,117,91,0),'#6c9945')
 poly(shape(6510,1910,80,42,0),'#55944e','#ffe5b6',.5)
 for(const t of estateTrees)if(inside([t.x,t.z],mainland))tree(t.x,t.z,t.size,t.palm)
 for(const {x,z,w,d,floors,yaw,kind,k} of homes){
  if(serviceRoof(x,z)||!inside([x,z],mainland))continue
  const h=4.6*floors,roof=kind==='flats'?'#ffe2b1':['#b65937','#385866','#964534','#e2af6a','#7c766b'][k%5];
  poly(shape(x,z,w+6,d+7,yaw),'#dbca9e')
  queue(x,z,()=>{
    const top=box(shape(x,z,w,d,yaw),h,k%2?'#ffedce':'#edd7af',roof,2);
    if(kind!=='flats')hip(top,roof)
    else box(shape(x,z,6,7,yaw,h),4,'#6f6b57','#fff6dc')
  })
 }
 const p=F([7030,1980]);dot(p,3.5,2,'#8bad50')
 queue(7030,1980,()=>line([p,xy(p,0,-5)],'#f7b943',1.9))
 C.restore()
}
