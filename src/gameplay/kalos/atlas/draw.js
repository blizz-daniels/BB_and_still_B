function shape(pts, color, border, width = 1) {
  ctx.beginPath();
  pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
  ctx.closePath();
  if (color) {
    ctx.fillStyle = color;
    ctx.fill();
  }
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
function line(pts, color, width = 1, dash = []) {
  ctx.beginPath();
  pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}
function dot(x, y, r, color, edge, w = 1) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = w;
    ctx.stroke();
  }
}
function text(t, x, y, font, col = paper, align = "left") {
  ctx.fillStyle = col;
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(t, x, y);
}
function rect(x, y, w, h, r, col, border) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = col;
  ctx.fill();
  if (border) {
    ctx.lineWidth = 1;
    ctx.strokeStyle = border;
    ctx.stroke();
  }
}
function shade(hex, n) {
  const k = parseInt(hex.slice(1), 16);
  return "rgb(" + [16, 8, 0].map((d) => clamp(Math.round(((k >> d) & 255) * n), 0, 255)).join(",") + ")";
}
function corners(x, z, w, l, r = 0) {
  const a = cos(r),
    b = sin(r);
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([i, j]) => [x + (i * w * a - j * l * b) / 2, z + (i * w * b + j * l * a) / 2]);
}
function floor(x, z, w, l, col, r = 0, border) {
  const pts = corners(x, z, w, l, r).map(([a, b]) => project(a, b));
  shape(pts, col, border, 0.62);
  return pts;
}
const $=id=>document.getElementById(id),canvas=$('base'),map=$('map'),ctx=canvas.getContext('2d');
const {cos,sin,PI,abs,min,max,sqrt}=Math,rad=PI/180,clamp=(x,a,b)=>min(max(x,a),b);
const gold='#ffcb69',paper='#fff8de',ink='#0a302f',height=()=>0;
let W,L,u,mx,mz,c,s,turn=0,zoom=1,pan=[0,0],flat=false,showLabels=true,showRoute=true,showPlots=false,active=0,hit=[],mode='full';
const island=data.outline,roads=data.roads,route=data.ride;
route[4]=route[4].map((v,i)=>route[3][i]+.32*(v-route[3][i]));
const spots=[
  ['Kalos Grand Hotel','Hotel and pickup point',928,4088,28.35,0,-1],
  ['Grand Court','Island drive • 747 m',1320,4136,0,1,-1],
  ['Lagoon Bridge','Eastbound to Old Town',1672,4088,0,1,1],
  ['Avenue 6','Eastern waterfront',1540,3612,0,1,-1],
  ['Capital Ring 1','Northern causeway',880,3368,0,-1,-1],
  ['Street 5','Western connector',502,3910,0,-1,1],
  ['Capital Ring 4','Southern causeway',560,4808,0,-1,-1],
  ['Avenue 9','South island junction',944,4578,0,1,1]
].map(([name,sub,x,z,h,dx,dy],i)=>({name,sub,x,z,h,dx,dy,id:'ABCDEFGH'[i]}));
for(const [i,b] of data.all.entries()){
  if(b.label)continue;
  const code='W'+String(i+1).padStart(3,'0');
  spots.push({x:b.x,z:b.z,h:b.h,name:b.k?.use||'Plot '+code,sub:b.k?b.k.family+'  ·  '+b.k.floors+' floors  ·  '+code:'Building footprint  ·  '+b.w+' × '+b.l+' m',id:code,dx:1,dy:-1});
}
for(const road of roads.slice(5)){
  const name=road.name.split(' • ')[1];if(spots.find(o=>o.name===name))continue;
  const [a,b]=road.v;spots.push({name,sub:'West Island street network',x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,h:0,dx:1,dy:-1,id:name[0]+name.split(' ')[1]});
}
let seed=290;
function rng(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
function axis(x,z){return [(x-935)*c-(z-3968)*s,((x-935)*s+(z-3968)*c)*(flat?1:.577350269)]}
function project(x,z,y=0){
 const [a,b]=axis(x,z);return [mx+a*u,mz+(b-(flat?0:y*.81649658))*u];
}
function metric(){
 const theta=(flat?0:W<580?10:45)*rad+turn*PI/2;c=cos(theta);s=sin(theta);
 let p=island.map(([x,z])=>axis(x,z)),xs=p.map(v=>v[0]),ys=p.map(v=>v[1]);
 const small=W<610;
 u=zoom*min((W-(small?32:115))/(max(...xs)-min(...xs)),max(40,L-min(L*.28,small?145:115))/(max(...ys)-min(...ys)));
 mx=W/2+pan[0]-(min(...xs)+max(...xs))*u/2;
 mz=L/2+pan[1]-(min(...ys)+max(...ys))*u/2;
 // Project the nearest shoreline point if a drag passes the edge.
 // Rectangular bounds alone still allow empty water at high zoom.
 const [wx,wz]=worldCentre();
 if(!inside(wx,wz)){
   let distance=Infinity,offset=[0,0];
   for(let i=0;i<p.length;i++){
     const [a,b]=p[i],[j,k]=p[(i+1)%p.length];
     const dx=(j-a)*u,dy=(k-b)*u,x=mx+a*u-W/2,y=mz+b*u-L/2;
     const t=clamp(-(x*dx+y*dy)/(dx*dx+dy*dy),0,1);
     const point=[x+t*dx,y+t*dy],d=Math.hypot(...point);
     if(d<distance){distance=d;offset=point}
   }
   const slack=.13*min(W,L);
   if(distance>slack){
     const scale=1-slack/distance;
     mx-=offset[0]*scale;mz-=offset[1]*scale;
     pan[0]-=offset[0]*scale;pan[1]-=offset[1]*scale;
   }
 }
}
function islandPath(y=0){return island.map(([x,z])=>project(x,z,y))}
function sea(){
  const grad=ctx.createRadialGradient(W*.48,L*.49,10,W*.49,L*.45,max(W,L)*.67);
  grad.addColorStop(0,'#357c77');grad.addColorStop(.68,'#144e50');grad.addColorStop(1,'#0a3036');
  ctx.fillStyle=grad;ctx.fillRect(0,0,W,L);
  for(let x=12;x<W;x+=24)for(let y=12;y<L;y+=24)dot(x,y,.7,'#b6dfc333');
  for(let j=0;j<650;j++){
    const x=rng()*W,y=rng()*L;line([[x,y],[x+2+rng()*11,y]],'#a3e1ce18',.7);
  }
  let path=islandPath(-18);
  ctx.lineJoin='round';
  for(const [width,tint] of [[145,'#74dcc00a'],[95,'#77dbbe0e'],[52,'#6acdbb16'],[25,'#89eed92a'],[10,'#d7fde454']])shape(path,null,tint,width*u);
  for(const scale of [1.055,1.108,1.205])shape(island.map(([x,z])=>project(930+(x-930)*scale,3960+(z-3960)*scale,-16)),null,'#a4e1c624',.85);
  ctx.save();ctx.shadowColor='#001923d6';ctx.shadowOffsetY=u*12;ctx.shadowOffsetX=-3;ctx.shadowBlur=20*u;shape(path,'#775e43');ctx.restore();
  for(const [v,color] of [[-14,'#856647'],[-9,'#b78e5f'],[-4,'#daba82'],[0,'#bfd391']])shape(islandPath(v),color,'#e9dcb3',.8);
}
function inside(x,z){
  let on=false;
  for(let i=0,j=island.length-1;i<island.length;j=i++){
    const [x1,z1]=island[i],[x2,z2]=island[j];
    if((z1>z)!=(z2>z)&&x<(x2-x1)*(z-z1)/(z2-z1)+x1)on=!on;
  }return on
}
const links=roads.concat([{v:route,w:14}]).flatMap(r=>r.v.slice(1).map(([x,z],i)=>[...r.v[i],x-r.v[i][0],z-r.v[i][1],r.w]));
function roadDist(x,z){
 let best=Infinity;
 for(const [a,b,v,w,width] of links){
   const t=clamp(((x-a)*v+(z-b)*w)/(v*v+w*w),0,1);
   best=min(best,Math.hypot(x-a-v*t,z-b-w*t)-width/2);
 }return best;
}
const plots=data.all;
const trees=data.green.map(([x,z,h,p])=>({x,z,h:h*8,p}));
const foliage=['#608c45','#628842','#377b52','#8ca53f','#457f46','#589357','#8eab56'];
for(let i=0;i<350;i++){
 const x0=180+1520*rng(),z0=2900+rng()*2160;
 for(let j=0;j<10;j++){
  const x=x0+rng()*134-67,z=z0+rng()*128-64;
  if(!inside(x,z)||roadDist(x,z)<18||plots.some(b=>abs(x-b.x)<b.w/2+18&&abs(z-b.z)<b.l/2+17))continue;
  trees.push({x,z,h:8+9*rng(),p:false,decor:true});
 }
}
function ground(){
 ctx.save();shape(islandPath(),null);ctx.clip();
 const green=['#adcb85','#b7ce8d','#c9d59a','#afc77d','#b2c784','#c2cf90','#c9d38e'];
 for(let x=155;x<1750;x+=73)for(let z=2820;z<5100;z+=87){
   floor(x,z,77,91,green[Math.floor(rng()*green.length)],.03)
 }
 for(let i=0;i<2800;i++){
  const x=200+rng()*1500,z=2900+rng()*2140;
  const [a,b]=project(x,z);
  ctx.fillStyle=rng()>.4?'#3f7b3621':'#fff9b956';
  ctx.fillRect(a,b,1.2*u+rng()*2*u,max(.65,u));
 }
 for(const b of plots){
  const margin=b.k?6:21;
  floor(b.x,b.z,b.w+margin*2,b.l+margin*2,b.k?'#e3c597':'#dad4a6',b.r,'#8e9d65');
  if(!b.k)floor(b.x,b.z,b.w+37,b.l+37,'#dcd5aa',b.r,'#f4e0b3');
 }
 shape(islandPath(),null,'#dac586',20*u);shape(islandPath(),null,'#ffedbd',6*u);
 ctx.restore();
}
function highways(){
 const paths=roads.map((r,i)=>({...r,i})).concat([{w:14,v:route.slice(0,3),i:16},{w:21,v:route.slice(2),i:17}]);
 paths[0].v=paths[0].v.slice(0,2);
 paths[1].v=paths[1].v.slice(-3);
 if(W<580)paths[1].v[0]=paths[1].v[0].map((v,i)=>paths[1].v[1][i]+(v-paths[1].v[1][i])*.42);
 const trace=(v)=>v.map(p=>project(...p));
 for(const [delta,col] of [[10,'#838767'],[8,'#e1d1a5'],[3,'#f6e7c8'],[1,'#606863'],[0,'#515e5e']]){
   for(const {v,w} of paths)line(trace(v),col,(w+delta)*u);
 }
 for(const {v,w,i} of paths){
   line(trace(v),i<5?'#ffce73':'#efe5ca',max(.47,.88*u),[6*u,6*u]);
   if(w>16){
     for(let j=1;j<v.length;j++){
       const [x,z]=v[j-1],[a,b]=v[j],r=Math.atan2(b-z,a-x);
       for(const side of [-1,1]){
        const offset=side*(w/2-1),dx=-sin(r)*offset,dz=cos(r)*offset;
        line([project(x+dx,z+dz),project(a+dx,b+dz)],'#f0e4c0',max(.5,u*.68));
       }
     }
   }
 }
 for(const [x,z] of data.crossing)for(let i=-4;i<=4;i++)floor(x,z+i*1.65,4,.98,'#fcf4d5');
 for(const [x,z,side] of data.shops)floor(x,z,5,3.3,side>0?'#cf5c2d':'#238982');
 for(let i=0;i<links.length;i++){
   const [x,z,dx,dz,w]=links[i],l=Math.hypot(dx,dz),a=Math.atan2(dz,dx);
   const cars=['#ffb62f','#faf6db','#fff9d3','#cc5a43','#263d43','#51808e'];
   for(let d=14+rng()*50;d<l-10;d+=45+rng()*65){
     const off=(rng()<.5?-1:1)*w*.23;
     const X=x+dx*d/l-sin(a)*off,Z=z+dz*d/l+cos(a)*off;
     if(!inside(X,Z)) continue;
     floor(X,Z,6.8,3.7,'#233b39',a);
     floor(X,Z,6.3,3.1,cars[Math.floor(rng()*cars.length)],a);
     floor(X,Z,2.5,2.6,'#436065',a);
   }
 }
}
const roofs=['#bd5b3f','#e0a65f','#c5744e','#c98452','#e1ca9c','#739d98','#d6ba79','#e6d8ad','#ad563c'];
function shadow(b){
  const [x,z]=[b.x,b.z],d=b.h*.62;
  const verts=corners(x,z,b.w,b.l,b.r).map(([a,b])=>project(a,b));
  const shade=corners(x-d,z+d*.17,b.w,b.l,b.r).map(([a,b])=>project(a,b));
  shape([...verts,...shade].sort((a,b)=>Math.atan2(a[1]-project(x-d/2,z)[1],a[0]-project(x-d/2,z)[0])-Math.atan2(b[1]-project(x-d/2,z)[1],b[0]-project(x-d/2,z)[0])),'#18352952');
}
function house(b){
 const {x,z,w,l,h,r}=b,roof=b.trim||roofs[(b.i*11+Math.floor(h))%roofs.length],paint=b.k?b.paint:'#f5d8ad';
 if(showPlots)floor(x,z,w+7,l+7,'#fbc36b',r,'#975433');
 if(!flat){
   const p=corners(x,z,w,l,r);
   for(let i=0;i<4;i++){
    const [a,b]=p[i],[e,f]=p[(i+1)%4],dx=e-a,dz=f-b;
    if(dx*c-dz*s>=0)continue;
    const left=dx*s+dz*c>0,pt=(t,y)=>project(a+t*dx,b+t*dz,y);
    const panel=(u,v,y,h,color)=>shape([pt(u,y),pt(v,y),pt(v,y+h),pt(u,y+h)],color);
    panel(0,1,0,h,shade(paint,left?.68:.96));
    const n=max(1,Math.round(h/3.4)),step=h/n;
    for(let j=0;j<n;j++){
      const y=step*j;
      if(u<1.25){panel(.05,.95,y+step*.24,step*.54,left?'#314c50':'#527374');continue}
      const cols=max(3,Math.round(Math.hypot(dx,dz)/3.66));
      for(let k=0;k<cols;k++){
        panel((k+.1)/cols,(k+.88)/cols,y+step*.26,step*.57,left?'#294b4d':'#466869');
      }
      panel(0,1,y+step*.9,step*.09,'#fff1c1');
    }
   }
 }
 function top(dx,dz,width,length,y,tint,stroke){
  const ox=x+cos(r)*dx-sin(r)*dz,oz=z+sin(r)*dx+cos(r)*dz;
  shape(corners(ox,oz,width,length,r).map(([a,b])=>project(a,b,y)),tint,stroke,.6);
 }
 top(0,0,w+.8,l+.8,h,roof,'#684c3a');
 top(0,0,w-2,l-2,h+.2,shade(roof,1.1),'#fff4cc');
 if(b.i%3!==1||b.k){
  top(-w*.18,l*.14,w*.36,l*.41,h+.35,'#62534377');
  top(-w*.15,l*.13,w*.31,l*.32,h+1,'#e9d4ae','#a29175');
  top(w*.22,-l*.22,w*.21,l*.19,h+.75,'#587578','#ffedc6');
 }else{
  line([project(x-w*.39,z,h+.5),project(x+w*.39,z,h+.5)],'#8a4b2ba6',max(.6,u));
 }
}
function tree(b){
 const [x,y]=project(b.x,b.z,b.h*.78),r=b.h*u*.49;
 if(b.p&&u>1.7){
  line([project(b.x,b.z),[x,y]],'#775c39',1.4*u);
  for(let j=0;j<8;j++){
    const a=j*.785;
    shape([[x,y],[x+r*cos(a+.2),y+.6*r*sin(a+.2)],[x+1.55*r*cos(a),y+r*sin(a)+.28*r],[x+r*cos(a-.2),y+.6*r*sin(a-.2)]],j%2?'#236344':'#659339');
  }
 }else{
  dot(x,y,r,'#2c633c');
  dot(x+r*.12,y-r*.19,r*.9,foliage[b.k]);
  dot(x+r*.25,y-r*.49,r*.49,'#cbe15c55');
 }
}
const drawList=plots.map((b,i)=>({...b,i,house:true})).concat(trees.map(b=>({...b,k:Math.floor(rng()*foliage.length)})));
function scenery(){
 const visible=[];
 for(const b of drawList){
   const [x,y]=project(b.x,b.z);if(x< -90*u||x>W+90*u||y< -90*u||y>L+90*u)continue;
   if(b.house)shadow(b);else dot(x-b.h*u*.32,y,b.h*u*.47,'#194d3944');
   visible.push(b);
 }
 visible.sort((a,b)=>(a.x-b.x)*s+(a.z-b.z)*c);
 for(const b of visible)b.house?house(b):tree(b);
}
function path(){
 const v=route.map(([a,b])=>project(a,b,1));
 if(showRoute){
   ctx.lineCap='round';ctx.lineJoin='round';
   line(v,'#0b3436',max(9,9*u));line(v,'#ffd676',max(5,6*u));
   for(let j=1;j<v.length;j++){
     const [x,y]=v[j-1],[a,b]=v[j],ang=Math.atan2(b-y,a-x);
     const l=Math.hypot(b-y,a-x);
     for(let t=42;t<l-15;t+=58){
       ctx.save();ctx.translate(x+t*cos(ang),y+t*sin(ang));ctx.rotate(ang);
       line([[-3,-3],[0,0],[-3,3]],ink,1.65);ctx.restore();
     }
   }
   dot(...v[0],8,ink,gold,2);dot(...v[0],3,gold);
   dot(...v[2],5,ink,gold,2);
   const [tx,ty]=v[4],[bx,by]=v[3],ang=Math.atan2(ty-by,tx-bx);
   ctx.save();ctx.translate(tx,ty);ctx.rotate(ang);
   shape([[-13,-13],[16,0],[-14,14],[-10,0]],gold,ink,2);ctx.restore();
   if(mode==='full'&&W>1050&&!turn&&!flat){
     text('TO OLD TOWN',tx+9,ty-23,'bold 12px system-ui',gold,'center');
   }
 }
}
function callout(i,used){
 const b=spots[i],point=project(b.x,b.z,b.h),[x,y]=point;
 const selected=i===active,tiny=W<600;
 if(x<0||y<0||x>W||y>L)return;
 ctx.font=(tiny?'bold 11px':'bold 13px')+' system-ui';
 const name=b.name,tw=ctx.measureText(name).width,w=tw+(tiny?38:46),h=tiny?25:31;
 let bounds,dx=b.dx,dy=b.dy;
 const off=selected?36:26;
 const options=[[dx,dy],[-dx,dy],[dx,-dy],[-dx,-dy],[0,dy],[0,-dy],[dx,dy*2.5],[-dx,dy*2.5]];
 for(const [hx,hy] of options){
   const px=clamp(x+hx*(off*.6+w/2)-w/2,8,W-w-8);
   const py=clamp(y+hy*off-h/2,8,L-h-8);
   if(used.some(([a,b,c,d])=>a<px+w+5&&a+c+5>px&&b<py+h+4&&b+d+4>py))continue;
   bounds=[px,py,w,h];break;
 }
 if(!bounds)return;
 const [px,py]=bounds;used.push(bounds);hit.push({i,bounds});
 const to=[clamp(x,px+14,px+w-14),py+h/2];
 const color=selected?gold:'#0b302ff5';
 line([point,to],ink,3);line([point,to],selected?gold:'#e9e4c0',1.4);
 dot(x,y,selected?5.8:3.9,selected?gold:paper,ink,1.8);
 ctx.save();ctx.shadowColor='#031b1ec2';ctx.shadowBlur=9;ctx.shadowOffsetY=3;
 rect(px,py,w,h,h/2,color,selected?'#ffe9a7':'#64847b');
 ctx.restore();
 const n=px+h*.5;
 dot(n,py+h*.5,h*.36,selected?ink:'#20645a');
 text(b.id.length>2?'•':b.id,n,py+h*.5,'bold '+(tiny?10:12)+'px system-ui',selected?gold:paper,'center');
 text(name,px+h+1,py+h*.5,(tiny?'bold 11px':'bold 13px')+' system-ui',selected?ink:paper);
}
function placeType(name,x,z){
 const [a,b]=project(x,z);ctx.save();ctx.translate(a,b);ctx.rotate(-.235);
 text(name,0,0,'italic 21px Georgia','#afdad2bb','center');ctx.restore()
}
function draw(){
  clearTimeout(idle); canvas.style.transform='none'; preview=null;
  seed=271;metric();hit=[];
  sea();ground();highways();scenery();path();
  if(showLabels){
    if(mode==='full'&&W>600&&zoom<1.25&&!turn&&!flat){
      placeType('West Lagoon',0,3720);

    }
    const used=[[0,0,246,68],[W-94,0,94,100],[W-190,L-70,190,70],[0,L-62,155,62]];
    if(data.here){
      const [a,b]=project(data.here.x,data.here.z);
      used.push([a-13,b-13,26,26]);
    }
    callout(active,used);
    for(const i of [2,1,0,4,6,3,5,7])if(active!==i&&(W>580||[0,2,4,6].includes(i)||zoom>=1.6))callout(i,used);
    if(zoom>=2.35)for(let i=8;i<spots.length;i++)if(active!==i&&!spots[i].name.startsWith('Plot '))callout(i,used);
  }
  if(data.here){
    const {x,z,yaw}=data.here;
    const [a,b]=project(x,z),[dx,dz]=project(x+sin(yaw),z+cos(yaw));
    ctx.save();ctx.translate(a,b);ctx.rotate(Math.atan2(dz-b,dx-a));
    dot(0,0,12,ink,paper,1.5);
    shape([[9,0],[-6,7],[-3,0],[-6,-7]],'#74e5eb');
    ctx.restore();
  }
  ctx.save();const r=W<600?18:27,ax=W-r-28,ay=r+31;
  const a=Math.atan2(s,c*(flat?1:.57735));
  ctx.translate(ax,ay);dot(0,0,r,'#092e30ec','#a2b29b',1);
  ctx.rotate(a);for(let j=0;j<32;j++){ctx.rotate(PI/16);line([[0,-r+2],[0,-r+(j%8===7?6:3.5)]],'#d8dabf',1)}
  shape([[-.19*r,0],[0,-r*.78],[.19*r,0]],gold);shape([[-.19*r,0],[0,r*.78],[.19*r,0]],paper);dot(0,0,2,ink);ctx.restore();
  text('N',ax+sin(a)*(r+11),ay-cos(a)*(r+11),'bold 12px system-ui',gold,'center');
  if(W<=580&&mode==='full'&&L>610){
    text('WEST ISLAND',24,100,'bold 13px system-ui',gold);
    text('Kalos Capital   /   01',24,123,'14px system-ui',paper);
    rect(8,L-125,290,61,9,'#082929ed');
    text('Kalos Grand Hotel   →   Lagoon Bridge',20,L-104,'bold 14px system-ui',paper);
    text('747 m   ·   Grand Court',20,L-82,'13px system-ui',gold);
  }
  if(W>610&&window.innerWidth>950){
    rect(15,L-66,184,52,9,'#082929dc');
    text('WEST ISLAND    /    01',28,L-49,'bold 11px system-ui',gold);
    text('Kalos Capital   ·   Kala State',28,L-30,'12px system-ui',paper);
  }
}
function worldCentre(){
 const a=(W/2-mx)/u,b=(L/2-mz)/u/(flat?1:.577350269);
 return [935+a*c+b*s,3968-a*s+b*c];
}
function size(){
 const before=mode!=='full'&&u?worldCentre():null;
 W=map.clientWidth;L=map.clientHeight;
 if(!W||!L)return;
 const dpr=min(window.devicePixelRatio||1,2,sqrt(3200000/(W*L)));
 canvas.width=W*dpr;canvas.height=L*dpr;
 ctx.setTransform(dpr,0,0,dpr,0,0);
 fingers.clear();
 if(before)center(...before,zoom);else fit();
}
function fit(){
 mode='full';zoom=1;pan=[0,0];draw();
}
function center(x,z,k){
 pan=[0,0];zoom=k;metric();const [a,b]=project(x,z);
 pan=[W/2-a,L/2-b];mode='focus';draw()
}
function magnify(f,x=W/2,y=L/2,shiftX=0,shiftY=0){
 const next=clamp(zoom*f,.6,14);
 const gain=next/zoom;pan=[(pan[0]-x+W/2)*gain+x-W/2,(pan[1]-y+L/2)*gain+y-L/2];
 pan[0]+=shiftX;pan[1]+=shiftY;zoom=next;mode='focus';
}
function locate(i){
 active=i;const b=spots[i];directory(false);
 $('find').blur();showLabels=true;$('labels').setAttribute('aria-pressed','true');
 center(b.x,b.z,i===1?1.96:i<8?2.85:5.5);list();
}
function list(){
 const input=$('find').value.trim().toLowerCase();
 const box=$('list');box.replaceChildren();
 let count=0;
 for(let i=0;i<spots.length;i++){
   const b=spots[i];if(![b.name,b.id,b.sub].join(' ').toLowerCase().includes(input))continue;
   count++;const row=document.createElement('button');
   row.className=i===active?'selected':'';
   row.innerHTML='<span class="num"></span><span><b></b><em></em></span>';
   const num=row.querySelector('.num');num.textContent=b.id;num.style.fontSize=b.id.length>2?'10px':'13px';
   row.querySelector('b').textContent=b.name;row.querySelector('em').textContent=b.sub;
   row.onclick=()=>locate(i);box.append(row);
 }
 if(!count)box.innerHTML='<p style="padding:6px 10px">No matching places.</p>';
 $('count').textContent=input?count+' matches':plots.length+' buildings';
}
$('find').oninput=list;
function directory(visible){
 $('directory').classList.toggle('show',visible);
 $('menu').setAttribute('aria-expanded',String(visible));
}
$('menu').onclick=()=>directory(!$('directory').classList.contains('show'));
$('trace').onclick=()=>{
 showRoute=true;$('routes').setAttribute('aria-pressed','true');
 active=0;list();directory(false);
 metric();
 const routePoints=route.slice(0,3).map(([x,z])=>axis(x,z));
 const span=i=>max(...routePoints.map(p=>p[i]))-min(...routePoints.map(p=>p[i]));
 const k=zoom*min((W-68)/max(1,u*span(0)),max(40,L-126)/max(1,u*span(1)));
 center(1300,4116,clamp(k,1,4));
};
function switchView(p){
 flat=p;turn=0;
 $('flat').setAttribute('aria-pressed',flat);$('iso').setAttribute('aria-pressed',!flat);
 fit();
}
$('iso').onclick=()=>switchView(false);$('flat').onclick=()=>switchView(true);
$('labels').onclick=e=>{showLabels=!showLabels;e.target.setAttribute('aria-pressed',showLabels);draw()};
$('routes').onclick=e=>{showRoute=!showRoute;e.target.setAttribute('aria-pressed',showRoute);draw()};
$('plots').onclick=e=>{showPlots=!showPlots;e.target.setAttribute('aria-pressed',showPlots);draw()};
$('turn').onclick=()=>{turn=(turn+1)%4;fit()};
$('reset').onclick=fit;$('more').onclick=()=>step(1.4);$('less').onclick=()=>step(1/1.4);
const closeAtlas=()=>parent.postMessage({type:'west-island-close'},'*');
$('back').onclick=closeAtlas;
if(data.here){
  $('car').onclick=()=>center(data.here.x,data.here.z,3);
}else{
  $('car').hidden=true;
  $('legend').textContent='Car beyond West Island • '+data.district;
}

// During a gesture the compositor moves the last frame. Only redraw the detailed
// street plan once the gesture ends or input pauses.
let preview=null, idle=0, drag=0;
const fingers=new Map();
function move(f,x,y,dx=0,dy=0){
  if(!preview)preview={mx,mz,u};
  magnify(f,x,y,dx,dy);
  metric();
  const gain=u/preview.u;
  canvas.style.transform='translate3d('+(mx-preview.mx*gain)+'px,'+(mz-preview.mz*gain)+'px,0) scale('+gain+')';
  clearTimeout(idle);
  idle=setTimeout(draw,145);
}
function step(f){magnify(f);draw()}
map.onwheel=e=>{
  e.preventDefault();
  const rect=map.getBoundingClientRect();
  move(Math.exp(-clamp(e.deltaY,-180,180)*.002),e.clientX-rect.left,e.clientY-rect.top);
};
function pair(){
  const [a,b]=Array.from(fingers.values());
  return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,d:Math.hypot(b[0]-a[0],b[1]-a[1])};
}
function local(e){
  const rect=map.getBoundingClientRect();
  return [e.clientX-rect.left,e.clientY-rect.top];
}
map.onpointerdown=e=>{
  if(e.target.closest('button,#layers,#zoom')||fingers.size>=2)return;
  directory(false);
  map.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId,local(e));
  drag=fingers.size===1?0:100;
};
map.onpointermove=e=>{
  const old=fingers.get(e.pointerId);
  if(!old)return;
  const prev=fingers.size===2?pair():null;
  const [x,y]=local(e);
  fingers.set(e.pointerId,[x,y]);
  if(prev){
    const next=pair();
    move(next.d/max(1,prev.d),prev.x,prev.y,next.x-prev.x,next.y-prev.y);
  }else{
    drag+=Math.hypot(x-old[0],y-old[1]);
    if(drag>5)move(1,x,y,x-old[0],y-old[1]);
  }
};
map.onpointercancel=map.onlostpointercapture=e=>{
  if(fingers.delete(e.pointerId)&&!fingers.size&&preview)draw();
};
map.onpointerup=e=>{
  if(!fingers.delete(e.pointerId)||fingers.size)return;
  if(preview)draw();
  if(drag>5)return;
  const [x,y]=local(e);
  for(const {i,bounds:[a,b,w,h]} of hit)if(x>=a&&x<a+w&&y>=b&&y<b+h){locate(i);return}
  let best=20,which=-1;
  spots.forEach((pt,i)=>{
    const [j,k]=project(pt.x,pt.z,pt.h*.55),d=Math.hypot(j-x,k-y);
    if(d<best){best=d;which=i}
  });
  if(which!==-1)locate(which);
};
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    e.preventDefault();
    if($('directory').classList.contains('show'))directory(false);
    else closeAtlas();
    return;
  }
  if(e.target.tagName==='INPUT'||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key.toLowerCase()==='m'&&!e.repeat)closeAtlas();
  if(e.key==='+'||e.key==='=')step(1.25);
  if(e.key==='-')step(.8);
  const keys={ArrowUp:[0,40],ArrowDown:[0,-40],ArrowLeft:[40,0],ArrowRight:[-40,0]};
  if(e.key in keys&&e.target===map){
    e.preventDefault();move(1,W/2,L/2,...keys[e.key]);
  }
});
let resizeFrame;
window.onresize=()=>{
  cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(size);
};
list();size();
