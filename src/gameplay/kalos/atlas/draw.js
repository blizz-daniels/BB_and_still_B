function boot(data,plan=false){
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
  if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);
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
const $=id=>document.getElementById(id),canvas=$('base'),map=$('map'),ctx=canvas.getContext('2d',{willReadFrequently:true});
const {cos,sin,PI,abs,min,max,sqrt}=Math,rad=PI/180,clamp=(x,a,b)=>min(max(x,a),b);
const gold='#ffcb69',paper='#fff8de',ink='#0a302f',old=data.old;
const name=old?'Old Town':'West Island';
const title=old?'Lagoon Bridge':'Kalos Grand Hotel',end=old?'Civic Heights approach':'Lagoon Bridge';
const distance=data.distance.toLocaleString('en-US')+' m';
function height(x,z){
 const a=clamp((x-data.origin)/40,0,63.999),b=clamp((z-2400)/40,0,71.999);
 const i=Math.floor(a),j=Math.floor(b),h=data.heights;
 const lerp=k=>h[k][j]+(b-j)*(h[k][j+1]-h[k][j]);
 return lerp(i)+(a-i)*(lerp(i+1)-lerp(i));
}
let W,L,u,mx,mz,c,s,turn=0,zoom=1,pan=[0,0],flat=plan,showLabels=true,showRoute=true,showPlots=false,active=0,hit=[],mode='full';
const island=data.outline,roads=data.roads,route=data.ride;
const spots=(old?[
  ['Brass Market','Traffic slows here for the fare conversation',2984,3976,0,-1,1],
  ['Workshop Way','Welders, tyres and repair yards',2792,3880,0,-1,-1],
  ['Lagoon Bridge','Westbound to the hotel',2288,4088,0,-1,-1],
  ['Market Road','Eastern fork to the market district',3506,3860,0,1,1],
  ['Upper Bank','High ground above the workshops',3544,3136,0,1,-1],
  ['Ferry Landing','Working waterfront',2075,4100,0,-1,1],
  ['Civic Heights','Northern exit over the ridge',3880,3000,0,1,-1],
  ['Tin Roof Row','Courtyards and trading compounds',2950,4438,0,1,1]
]:[
  ['Kalos Grand Hotel','Hotel and pickup point',928,4088,28.35,0,-1],
  ['Grand Court','Island drive · '+distance,1320,4136,0,1,-1],
  ['Lagoon Bridge','Eastbound to Old Town',1672,4088,0,1,1],
  ['Shore Drive','Eastern waterfront',1556,3850,0,1,-1],
  ['Palm Circus','Roundabout on the hotel ridge',880,3368,0,-1,-1],
  ['Harbour Promenade','Western shoreline',375,3620,0,-1,1],
  ['South Marina','Yacht berths off South Quay',947,5036,0,-1,-1],
  ['Bayside Drive','South island junction',1172,4414,0,1,1]
]).map(([name,sub,x,z,h,dx,dy],i)=>({name,sub,x,z,h,dx,dy,id:'ABCDEFGH'[i]}));
for(const road of roads){
  if(spots.some(o=>o.name===road.name))continue;
  const visible=road.v.filter(([x,z])=>inside(x,z));
  const [x,z]=visible[Math.floor(visible.length/2)]||road.v[0];
  spots.push({name:road.name,sub:name+' · '+road.w+' m wide',x,z,h:0,dx:1,dy:-1,id:'↗'});
}
const streets=spots.length;
for(const [i,b] of data.all.entries()){
  if(b.label)continue;
  const code=(old?'T':'W')+String(i+1).padStart(3,'0');
  spots.push({x:b.x,z:b.z,h:b.h,name:b.k?.use||'Plot '+code,sub:b.k?b.k.family+'  ·  '+b.k.floors+(b.k.floors===1?' floor  ·  ':' floors  ·  ')+code:'Building footprint  ·  '+b.w+' × '+b.l+' m',id:code,dx:1,dy:-1});
}
let seed=290;
function rng(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
function axis(x,z){return [(x-935)*c-(z-3968)*s,((x-935)*s+(z-3968)*c)*(flat?1:.577350269)]}
function project(x,z,y=0){
 const [a,b]=axis(x,z);return [mx+a*u,mz+(b-(flat?0:(y+height(x,z)*1.65)*.81649658))*u];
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
  if(old){
    // This is a mainland cutaway. Only the quay faces water.
    const banks=[[1550,-4000],[2080,2600],[2240,3480],[2040,4120],[1968,4696],[2448,5024],[2100,5800],[1050,11000],[15000,11000],[15000,-4000]];
    const poly=banks.map(([x,z])=>project(x,z,-12));
    shape(poly,'#455d49','#b6c492',3);
    for(let j=0;j<2400;j++){
      const x=2300+rng()*3300,z=800+rng()*5300;
      if(x<2460&&z>4670)continue;
      floor(x,z,15+rng()*58,12+rng()*50,'#cfbc8b15',.2);
    }
    shape(islandPath(-10),'#8b694c','#aba277',1);
    shape(islandPath(),'#bbbf7e','#ecd1a1',1.4);
    return;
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
const links=new Map();
for(const r of [...roads,{v:route,w:14},{v:data.bridge,w:19}]){
 for(let i=1;i<r.v.length;i++){
   const [a,b]=r.v[i-1],[x,z]=r.v[i],key=Math.floor(a/64)*1000+Math.floor(b/64);
   if(!links.has(key))links.set(key,[]);
   links.get(key).push([a,b,x-a,z-b,r.w]);
 }
}
function roadDist(x,z){
 let best=Infinity;
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const key=(Math.floor(x/64)+i)*1000+Math.floor(z/64)+j;
   for(const [a,b,v,w,width] of links.get(key)||[]){
     const t=clamp(((x-a)*v+(z-b)*w)/(v*v+w*w),0,1);
     best=min(best,Math.hypot(x-a-v*t,z-b-w*t)-width/2);
   }
 }
 return best;
}
const plots=data.all;
const trees=data.green.map(([x,z,h,p])=>({x,z,h:h*8,p}));
const foliage=['#608c45','#628842','#377b52','#8ca53f','#457f46','#589357','#8eab56'];
for(let i=0;i<350;i++){
 const x0=(old?1980:180)+(old?1980:1520)*rng(),z0=2750+rng()*2310;
 for(let j=0;j<10;j++){
  const x=x0+rng()*134-67,z=z0+rng()*128-64;
  if(!inside(x,z)||roadDist(x,z)<18||plots.some(b=>abs(x-b.x)<b.w/2+18&&abs(z-b.z)<b.l/2+17))continue;
  trees.push({x,z,h:8+9*rng(),p:false,decor:true});
 }
}
function ground(){
 ctx.save();shape(islandPath(),null);ctx.clip();
 const green=['#adcb85','#b7ce8d','#c9d59a','#afc77d','#b2c784','#c2cf90','#c9d38e'];
 for(let x=old?1900:155;x<(old?4040:1750);x+=73)for(let z=2680;z<5180;z+=87){
   floor(x,z,77,91,old?['#cbba83','#d1bf8c','#c1b981','#bbb478','#bbb880','#b3b77d'][Math.min(5,Math.floor(height(x,z)/7+rng()))]:green[Math.floor(rng()*green.length)],.03)
 }
 for(let i=0;i<2800;i++){
  const x=(old?1950:200)+rng()*(old?2040:1500),z=2730+rng()*2380;
  const [a,b]=project(x,z);
  ctx.fillStyle=rng()>.4?'#3f7b3621':'#fff9b956';
  ctx.fillRect(a,b,1.2*u+rng()*2*u,max(.65,u));
 }
 for(const b of plots){
  const margin=b.k?(old?3:6):21;
  floor(b.x,b.z,b.w+margin*2,b.l+margin*2,b.k?'#e3c597':'#dad4a6',b.r,'#8e9d65');
  if(!b.k)floor(b.x,b.z,b.w+37,b.l+37,'#dcd5aa',b.r,'#f4e0b3');
 }
 if(!old){shape(islandPath(),null,'#dac586',20*u);shape(islandPath(),null,'#ffedbd',6*u)}
 ctx.restore();
}
function highways(){
 for(let i=0;i<6;i++){
   const x=old?2094-i*9:829+i*43,z=old?4025+i*42:5035;
   floor(old?x-38:x,old?z:z+38,old?119:5,old?5:119,'#b28958',0,'#594e39');
   for(let j=0;j<4;j++){
     const d=32+j*17;
     floor(old?x-d:x+6,old?z+6:z+d,old?13:5,old?5:13,old?'#b45e3c':'#fff1da',0,'#35645f');
   }
 }
 const paths=[...roads,{w:old?10.8:14,v:route},{w:19,v:data.bridge}];
 const traces=paths.map(({w,v})=>({w,v,p:v.map(([x,z])=>project(x,z))}));
 ctx.lineJoin='round';ctx.lineCap='round';
 for(const [delta,col] of [[8,'#928766'],[6,'#f6e6c4'],[1,'#6f7467'],[0,'#424f51']]){
   for(const {p,w} of traces)line(p,col,(w+delta)*u);
 }
 for(const poly of data.fillets)shape(poly.map(([x,z])=>project(x,z)),'#424f51');
 for(const {v,w,p} of traces){
   if(w>=10)line(p,w>=14?'#ffce73':'#efe5ca',max(.38,.78*u),[6*u,6*u]);
   if(u<.45)continue;
   for(let j=6;j<v.length;j+=11+Math.floor(rng()*12)){
     const [x,z]=v[j],[a,b]=v[j-1],r=Math.atan2(z-b,x-a);
     const off=(rng()<.5?-1:1)*w*.23;
     const X=x-sin(r)*off,Z=z+cos(r)*off;
     const cars=['#ffb62f','#faf6db','#fff9d3','#cc5a43','#263d43','#51808e'];
     floor(X,Z,5.2,2.4,cars[Math.floor(rng()*cars.length)],r);
     floor(X,Z,2.5,2,'#436065',r);
   }
 }
 if(old){
  for(const road of roads){
    if(!['Lower Quay','Terrace Road','Port Road','Market Road','University Road'].includes(road.name))continue;
    const [x,z]=project(...road.v.at(-1)),[a,b]=project(...road.v.at(-3));
    ctx.save();ctx.translate(x,z);ctx.rotate(Math.atan2(z-b,x-a));
    shape([[-8,-7],[6,0],[-8,7],[-5,0]],'#f6dfac','#253e39',1.2);ctx.restore();
  }
 }
 for(const [x,z,a,w] of data.crossing)for(let i=-4;i<=4;i++){
   const d=i*w/10;floor(x+cos(a)*d,z-sin(a)*d,w*.055,3.5,'#fcf4d5',-a);
 }
 for(const [x,z,side] of data.shops)floor(x,z,5,3.3,side>0?'#cf5c2d':'#238982');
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
 if(old&&b.k?.family==='Housing'){
  top(0,-l*.32,w+.3,l*.38,h,roof,'#845441');
  for(const side of [-1,1])top(side*w*.36,l*.15,w*.30,l*.6,h,roof,'#80503e');
  top(0,l*.14,w*.43,l*.6,h-.2,'#6c573f');
  return;
 }
 top(0,0,w+.8,l+.8,h,roof,'#684c3a');
 top(0,0,w-2,l-2,h+.2,shade(roof,1.1),'#fff4cc');
 if(old&&u<1.25)return;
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
 const viewBridge=data.bridge.filter(([x])=>old?x>=1850:x<=2024);
 const v=(old?[...viewBridge,...route.slice(1)]:[...route,...viewBridge.slice(1)]).map(([a,b])=>project(a,b,1));
 if(showRoute){
   ctx.lineCap='round';ctx.lineJoin='round';
   line(v,'#0b3436',max(9,9*u));line(v,'#ffd676',max(5,6*u));
   let along=42;
   for(let j=1;j<v.length;j++){
     const [x,y]=v[j-1],[a,b]=v[j],ang=Math.atan2(b-y,a-x);
     const l=Math.hypot(b-y,a-x);
     for(;along<l;along+=58){
       const t=along;
       ctx.save();ctx.translate(x+t*cos(ang),y+t*sin(ang));ctx.rotate(ang);
       line([[-3,-3],[0,0],[-3,3]],ink,1.65);ctx.restore();
     }
     along-=l;
   }
   dot(...v[0],8,ink,gold,2);dot(...v[0],3,gold);
   dot(...project(...route[old?0:route.length-1]),5,ink,gold,2);
   const [tx,ty]=v.at(-1),[bx,by]=v.at(-2),ang=Math.atan2(ty-by,tx-bx);
   ctx.save();ctx.translate(tx,ty);ctx.rotate(ang);
   shape([[-13,-13],[16,0],[-14,14],[-10,0]],gold,ink,2);ctx.restore();
   if(mode==='full'&&W>1050&&!turn&&!flat){
     text(old?'TO CIVIC HEIGHTS':'TO OLD TOWN',tx+9,ty-23,'bold 12px system-ui',gold,'center');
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
      placeType(old?'Kalos Lagoon':'West Lagoon',old?1570:0,3720);

    }
    const used=[[0,0,246,68],[W-94,0,94,100],[W-190,L-70,190,70],[0,L-62,155,62]];
    if(data.here){
      const [a,b]=project(data.here.x,data.here.z);
      used.push([a-13,b-13,26,26]);
    }
    if(W<=580&&mode==='full'&&L>610)used.push([0,70,220,68],[0,L-130,310,77]);
    callout(active,used);
    for(const i of [2,1,0,4,6,3,5,7])if(active!==i&&(W>580||[0,2,4,6].includes(i)||zoom>=1.6))callout(i,used);
    if(zoom>=2.35)for(let i=8;i<(zoom>4.5?spots.length:streets);i++)if(active!==i&&!spots[i].name.startsWith('Plot '))callout(i,used);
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
    text(name.toUpperCase(),24,100,'bold 13px system-ui',gold);
    text('Kalos Capital   /   '+(old?'02':'01'),24,123,'14px system-ui',paper);
    rect(8,L-125,290,61,9,'#082929ed');
    text(old?'Lagoon Bridge   →   Upper Bank':'Kalos Grand Hotel   →   Lagoon Bridge',20,L-104,'bold 14px system-ui',paper);
    text(distance+(old?'   ·   Old Town Rise':'   ·   Grand Court'),20,L-82,'13px system-ui',gold);
  }
  if(W>610&&window.innerWidth>950){
    rect(15,L-66,184,52,9,'#082929dc');
    text(old?'OLD TOWN    /    02':'WEST ISLAND    /    01',28,L-49,'bold 11px system-ui',gold);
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
function list(limit=80){
 const input=$('find').value.trim().toLowerCase();
 const box=$('list');box.replaceChildren();
 let count=0;
 for(let i=0;i<spots.length;i++){
   const b=spots[i];if(![b.name,b.id,b.sub].join(' ').toLowerCase().includes(input))continue;
   count++;
   if(count>limit&&i!==active)continue;
   const row=document.createElement('button');
   row.className=i===active?'selected':'';
   row.innerHTML='<span class="num"></span><span><b></b><em></em></span>';
   const num=row.querySelector('.num');num.textContent=b.id;num.style.fontSize=b.id.length>2?'10px':'13px';
   row.querySelector('b').textContent=b.name;row.querySelector('em').textContent=b.sub;
   row.onclick=()=>locate(i);box.append(row);
 }
 if(count>limit){
   const more=document.createElement('button');
   more.textContent='More places ↓';
   more.onclick=()=>list(limit+80);
   box.append(more);
 }
 if(!count)box.innerHTML='<p style="padding:6px 10px">No matching places.</p>';
 $('count').textContent=input?count+' matches':plots.length+' buildings';
}
$('find').oninput=()=>list();
function directory(visible){
 $('directory').classList.toggle('show',visible);
 $('menu').setAttribute('aria-expanded',String(visible));
}
$('menu').onclick=()=>directory(!$('directory').classList.contains('show'));
$('trace').onclick=()=>{
 showRoute=true;$('routes').setAttribute('aria-pressed','true');
 active=0;list();directory(false);
 metric();
 const routePoints=route.map(([x,z])=>axis(x,z));
 const span=i=>max(...routePoints.map(p=>p[i]))-min(...routePoints.map(p=>p[i]));
 const k=zoom*min((W-68)/max(1,u*span(0)),max(40,L-126)/max(1,u*span(1)));
 const mid=i=>(max(...route.map(p=>p[i]))+min(...route.map(p=>p[i])))/2;
 center(mid(0),mid(1),clamp(k,.7,4));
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
  $('legend').textContent='Car in '+data.district+' · Gold shows the route';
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
  if(map.setPointerCapture)map.setPointerCapture(e.pointerId);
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
window.onkeydown=e=>{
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
};
let resizeFrame;
window.onresize=()=>{
  cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(size);
};
$('find').value='';
$('trip').querySelector('h2').textContent=name;
$('trip').querySelector('small').textContent=old?'PROLOGUE　/　ROUTE 02':'PROLOGUE　/　ROUTE 01';
$('trace').querySelector('b').textContent=distance+'　↗';
document.querySelector('.triptext div').innerHTML=title+'<br>'+end;
map.setAttribute('aria-label',name+' map. Drag to pan, pinch or scroll to zoom.');
for(const [id,pressed] of Object.entries({west:!old,old,flat,iso:!flat,labels:true,routes:true,plots:false})){
  $(id).setAttribute('aria-pressed',String(pressed));
}
for(const key of ['west','old'])$(key).onclick=()=>{
  if(data===pack[key])return;
  clearTimeout(idle);cancelAnimationFrame(resizeFrame);
  directory(false);$('car').hidden=false;
  $('legend').innerHTML=legend;
  boot(pack[key],flat);
};
list();size();
}
const legend=document.getElementById('legend').innerHTML;
boot(pack[pack.initial]);
