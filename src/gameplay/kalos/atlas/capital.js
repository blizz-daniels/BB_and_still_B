// Geographic coordinates are already projected in the same isometric frame as the relief.
const navy='#0a282d',ivory='#fff5db',gold='#ffce69',amber='#ffb631',mint='#52f5cf',sea='#9ed1c9';
const tau=Math.PI*2,pi=Math.PI, clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const names=['Overview','West Island','Old Town','University Hill','Portside','Owunara','Civic Heights','Financial District','The Estates'];
const coral='#ff795c',lilac='#e9afff',blue='#56cdff',rose='#ff78b0',colours=[amber,mint,coral,lilac,blue,rose,'#ceff67'];
const km=d=>(d/1000).toFixed(2)+' km';
const $=id=>document.getElementById(id);
const bg=new Image;
bg.src=meta.relief;
const chart=$('chart'),C=chart.getContext('2d',{alpha:false});
let showRoute=true,showNames=true,zoom=1,cx=800,cy=500,portrait=false,sm=1,ow=1600,oh=1000,goal=0;
let fit=1,cw=1600,ch=1000,pixel=1,offsetX=0,offsetY=0,active=0;
const records=[],hits=[];
function startXY(x,y){return portrait?[1000-y,x]:[x,y]}
function plot(p){let [x,y]=startXY(...p);return [(x-cx)*zoom+ow/2,(y-cy)*zoom+oh/2]}
function look(t){return[(t[0]-ow/2)/zoom+cx,(t[1]-oh/2)/zoom+cy]}
function rgb(c){C.fillStyle=c}
function line(a,c,w=1,d=null){
 C.beginPath();for(let i=0;i<a.length;i++)C[i?'lineTo':'moveTo'](...a[i]);
 C.lineWidth=w;C.strokeStyle=c;if(d)C.setLineDash(d);C.stroke();if(d)C.setLineDash([])
}
function poly(a,c){rgb(c);C.beginPath();for(let i=0;i<a.length;i++)C[i?'lineTo':'moveTo'](...a[i]);C.closePath();C.fill()}
function dot(x,y,r,c,stroke,w){C.beginPath();C.arc(x,y,r,0,tau);if(c){rgb(c);C.fill()}if(stroke){C.strokeStyle=stroke;C.lineWidth=w;C.stroke()}}
function diamond(x,y,r,c){poly([[x-r,y],[x,y-r],[x+r,y],[x,y+r]],c)}
function rect(x,y,w,h,r,c,stroke,width){C.beginPath();C.roundRect(x,y,w,h,r);if(c){rgb(c);C.fill()}if(stroke){C.lineWidth=width;C.strokeStyle=stroke;C.stroke()}}
function type(size,sp,serif=false){C.font='700 '+size+'px '+(serif?'Display, Georgia,serif':'Atlas, Arial,sans-serif');C.letterSpacing=(sp||0)+'px';C.textBaseline='alphabetic'}
function text(s,x,y,c,align='left',halo=0){
 C.textAlign=align;
 if(halo){C.lineWidth=halo;C.strokeStyle='#062b2eed';C.strokeText(s,x,y)}
 rgb(c);C.fillText(s,x,y)
}
function crown(X,Y,S){
 C.save();C.translate(X,Y);C.scale(S,S);
 const points=[[0,-5],[8,1],[16,-10],[24,1],[32,-5],[28,8],[4,8],[0,-5]];
 line(points,gold,2);line([[5,12],[27,12]],gold,2);diamond(16,3,2.2,gold);
 for(let [x,y]of [[0,-5],[16,-10],[32,-5]])dot(x,y,1.73,gold);C.restore()
}
function compass(x,y,sc){
 C.save();C.translate(x,y);C.scale(sc,sc);
 for(let a of [31,41])dot(0,0,a,null,'#bcdcd788',.8);
 for(let i=0;i<40;i++){
  C.rotate(tau/40);
  line([[0,31],[0,i%5?34:39]],i%5?'#e9f4e2a1':gold,i%5?.84:1.36)
 }
 const a=(portrait?pi/2:0)-pi/6;
 C.rotate(a);
 poly([[-32,0],[0,-6],[37,0],[0,6]],'#96bab3');
 poly([[0,0],[37,0],[0,-8],[-6,0],[0,8]],gold);
 poly([[0,0],[37,0],[0,8],[-5,0]],'#eaa739');
 poly([[0,0],[-32,0],[0,6]],'#e5f4d9');
 dot(0,0,3.1,navy,gold,1.2);C.rotate(-a);
 type(17,0);text('N',Math.cos(a)*55,Math.sin(a)*55+6,gold,'center');
 C.restore()
}
function title(){
 C.save();C.translate(65,65);crown(0,2,1.03);
 type(15.2,4.8);text('KINGS OF KALA',52,8,gold);
 type(89,-2.6,true);text('Kalos Capital',-4,95,ivory);
 line([[1,130],[40,130]],gold,1.26);diamond(43,130,3,gold);
 type(14.2,3.9);text('LAGOON  DISTRICTS',62,135,'#b6d9cb');
 C.restore()
}
function distance(x,y){
 const w=meta.projection.S*500*zoom;
 C.save();C.translate(x,y);type(13,1);
 for(let k=0;k<4;k++)rect(k*w/4,0,w/4,4,0,k%2?'#65918b':ivory);
 for(let i=0;i<3;i++)line([[i*w/2,3],[i*w/2,-3]],ivory,.92);
 text('0',0,-11,ivory,'left');text('500 m',w,-11,ivory,'right');
 C.restore()
}
function legend(x,y,scale){
 C.save();C.translate(x,y);C.scale(scale,scale);
 if(portrait){type(14.7,2.25);text('DRIVE ROUTES',0,0,gold);}
 line(portrait?[[0,17],[416,17]]:[[0,-18],[1760,-18]],'#a2d4c86b',1);
 for(let i=0;i<colours.length;i++){
    C.save();if(!portrait)C.translate(Math.floor(i/2)*448,0);const b=portrait?41+i*34:7+(i%2)*34,colour=colours[i],origin=[1,2,2,4,2,6,7][i];
    line([[3,b],[34,b]],colour,3.9);dot(4,b,3.9,navy,colour,1.7);dot(34,b,3.9,navy,colour,1.7);
    type(16.3,-.3);text(names[origin],54,b+6,ivory);
    const a=C.measureText(names[origin]).width+65;
    line([[a,b+.4],[a+13,b+.4],[a+8,b-4.25]],sea,1.51);line([[a+13,b+.4],[a+8,b+5.2]],sea,1.51);
    text(names[i+2],a+23,b+6,ivory);
    type(15.8,0);text(km(meta.legs[i]),414,b+6,'#b6d8ce','right');C.restore()
 }
 C.restore()
}
function region(n,x,y,p,align='left',ss=1){
 const lab=names[n];
 C.save();C.translate(x,y);C.scale(ss,ss);
 type(49,-1.1,true);
 const w=C.measureText(lab).width,s=align==='left'?0:-w;
 const segment=[s,12],end=[s+w,12],cp=[(p[0]-x)/ss,(p[1]-y)/ss];
 const leaderX=clamp(cp[0],segment[0],end[0]);
 line([segment,end],'#deca8f99',1.2);const above=cp[1]<0 && cp[0]>s-28 && cp[0]<s+w+28;
 const anchor=above?[clamp(cp[0],s+14,s+w-8),-68]:[leaderX,12];
 line([anchor,cp],gold,1.35);
 diamond(cp[0],cp[1],5.3,navy);diamond(cp[0],cp[1],3.5,gold);
 C.shadowBlur=6;C.shadowColor='#001520cd';
 text(lab,s,0,ivory);
 if(n===5){type(portrait?16:14,.95);text('THE CRADLE OF KALOS',s,39,gold,'left',2.2)}
 type(portrait?17:13.6,2.88);text('0'+n,s+1,-46,gold);
 line([[s+33,-51],[s+67,-51]],gold,1.52);diamond(s+70,-51,2.7,gold);
 C.restore()
 hits.push({x:x+(s-10)*ss,y:y-72*ss,w:(w+20)*ss,h:92*ss,n})
}
function regions(){
 if(portrait){
    region(1,610,126,[636,320],'left',.88);
    region(2,34,935,[451,725],'left',.86);
    region(3,978,1005,[733,1011],'right',.83);
    region(6,956,1299,[616,1191],'right',.82);
    region(4,40,112,[375,282],'left',.91);
    region(5,38,808,[252,661],'left',.82);
    region(8,947,1440,[512,1308],'right',.82);
    region(7,43,1450,[285,1125],'left',.91);
 }else{
    region(1,55,275,[311,327],'left',.9);
    region(2,779,810,[727,537],'left',.87);
    region(6,1207,198,[1125,415],'right',.9);
    region(3,790,117,[884,252],'left',.93);
    region(4,72,785,[268,604],'left',.92);
    region(5,562,840,[546,746],'left',.92);
    region(8,1468,317,[1310,498],'right',.9);
    region(7,1566,767,[1238,695],'right',.82);
 }
}
function route(){
 const w=3.97*Math.pow(zoom,.32)*sm,screenRoutes=meta.routes.map(r=>r.map(plot));
 for(let a of screenRoutes)line(a,'#0c2127ec',w*1.95)
 for(let a of screenRoutes)line(a,'#fffbe798',w*1.33)
 screenRoutes.forEach((a,i)=>{
   let col=colours[i];
   line(a,col,w);
   let dt=0;
   for(let j=1;j<a.length;j++){
      let dx=a[j][0]-a[j-1][0],dy=a[j][1]-a[j-1][1];
      dt+=Math.hypot(dx,dy);if(dt<128*sm)continue;dt=0;
      C.save();C.translate(...a[j]);C.rotate(Math.atan2(dy,dx));C.scale(w/4,w/4);
      line([[-2.75,-3],[1.2,0],[-2.75,3]],'#13282a',2);C.restore()
   }
 });
 for(let [p,c]of [[screenRoutes[0][0],amber],[screenRoutes[0].at(-1),ivory],[screenRoutes[1].at(-1),mint],[screenRoutes[2][0],coral],[screenRoutes[2].at(-1),coral],[screenRoutes[3][0],lilac],[screenRoutes[3].at(-1),lilac],[screenRoutes[4].at(-1),blue],[screenRoutes[5][0],rose],[screenRoutes[5].at(-1),rose],[screenRoutes[6][0],'#ceff67'],[screenRoutes[6].at(-1),'#ceff67']]){
    dot(...p,w*1.8,navy);dot(...p,w*1.35,c);dot(...p,w*.64,navy)
 }
}
const plan=[['club','Lake Club',69,-43],['circle','Crown Circle',95,18],['park','Mega Park',68,37],['exchange','Stock Exchange',-103,42],['assembly','Grand Assembly',41,-55],['terrace','Palm Terrace',69,-35],["square","Founders’ Square",33,-49],
 ['fish','Fish Market',-49,-52],['crane','Container Quay',-109,11],['dock','Dockworkers’ Quarter',61,36],['hotel','Kalos Grand Hotel',-34,-56],['bridge','Lagoon Bridge',73,-39],['market','Brass Market',-21,59],['bank','Upper Bank',44,58],['gate','University Gate',-22,-62],['stadium','Hill Stadium',65,-52],['senate','Senate House',43,12]
];
const full=[['amara','Amara Gate',0,-54],['flats','Palm Court',-61,44],['arcade','Market Arcade',-31,-57],['silk','Silk Row',-63,-34],['skyline','Skyline Flyover',-21,-54],['zenara','Zenara Tower',85,37],['interchange','Eastern Flyover',-11,65],['museum','Heritage Museum',72,-41],['court','High Court',-32,56],['embassy','Embassy Quarter',-55,45],['garden','Unity Gardens',-65,-30],['school','Community School',28,-38],['farms','Owu Farmlands',-42,48],['newOwu','New Owu',-33,47],['gateway','Owunara Gateway',18,-56],['lookout','Harbour Lookout',-37,-44],['customs','Customs',40,-35],['freight','East Gate',55,39],['south','South Causeway',28,-45],['palm','Palm Circus',31,-43],['quay','Quayside',-34,44],['hostel','Student Halls',12,-39],['turn','University Road',-28,-44]];
const portraitPlan=[['club','Lake Club',112,12],['circle','Crown Circle',-70,14],['park','Mega Park',-42,73],['exchange','Stock Exchange',-65,0],['assembly','Grand Assembly',-67,-40],['terrace','Palm Terrace',77,3],['square','Founders’ Square',32,63],
 ['fish','Fish Market',44,17],['crane','Container Quay',-6,-65],['dock','Dockworkers’ Quarter',-37,97],['hotel','Kalos Grand Hotel',63,-57],['bridge','Lagoon Bridge',91,38],['market','Brass Market',-73,-56],['bank','Upper Bank',-44,61],['gate','University Gate',70,-63],['stadium','Hill Stadium',129,-69],['senate','Senate House',-60,64]
];
function overlap(box,buff=4){return records.some(t=>t.x+t.w+buff>box.x&&box.x+box.w+buff>t.x&&t.y+t.h+buff>box.y&&box.y+box.h+buff>t.y)}
function pin([key,title,dx,dy]){
 const [ax,ay]=plot(meta.knot[key]);
 const ss=sm*(portrait?1.19:1)*Math.min(1.18,Math.pow(zoom,.22));
 type(16.3*ss,-.32*ss);
 let w=C.measureText(title).width+22*ss,h=30*ss;
 const x=ax+dx*ss,y=ay+dy*ss;
 const box={x:x-w/2,y:y-h/2,w,h};
 if(box.x < -offsetX/fit+3 || box.x+w > ow+offsetX/fit-3 || box.y < -offsetY/fit+3 || box.y+h > oh+offsetY/fit-3)return;
 if(overlap(box))return;
 const k=['exchange','park','silk','skyline','zenara','interchange'].includes(key)?rose:['assembly','terrace','court','museum','garden','embassy'].includes(key)?blue:['square','school','farms','newOwu','gateway'].includes(key)?lilac:['fish','crane','dock','lookout','customs','freight'].includes(key)?coral:['hotel','market','bridge','quay','palm'].includes(key)?gold:key==='bank'?ivory:mint;
 const b=clamp(ax,box.x+7*ss,box.x+w-7*ss);
 const e=[b,y-Math.sign(dy)*h/2];
 const routeStop=showRoute&&(key==='bank'||key==='hotel'||key==='senate');
 const from=routeStop?plot(key==='bank'?meta.routes[0].at(-1):key==='hotel'?meta.routes[0][0]:meta.routes[1].at(-1)):[ax,ay];
 if(key==='stadium'){if(portrait){from[0]+=14;from[1]-=3}else{from[0]-=4;from[1]-=14}}
 if(key==='hotel'){from[0]=ax+(portrait?26:0);from[1]=ay-(portrait?0:28)}
 if(key==='senate'){from[0]=ax+9;from[1]=ay-3}
 line([from,e],'#101f24e6',3.15*ss);line([from,e],k,1.46*ss);
 dot(...from,4.35*ss,navy,k,1.95*ss);
 C.save();
 C.shadowBlur=3;C.shadowOffsetY=1;C.shadowColor='#0c252a8c';
 rect(box.x,box.y,w,h,5*ss,'#0f3034f7','#e5f2d9ba',.97*ss);C.restore();
 text(title,x,y+5.65*ss,ivory,'center');
 records.push(box);
}
function roads(){
 if(zoom<1.48)return;
 const k=sm*(portrait?1.3:1),size=13.6*k;
 type(size,.12);
 for(const it of meta.roads){
  if(['Brass Market','East Wall link','University Road','Palm Terrace'].includes(it.n))continue;
  const [x,y]=plot([it.x,it.y]),w=C.measureText(it.n).width;
  let b={x:x-w/2,y:y-size/2,w,h:size};
  if(overlap(b,18*k)||x-w/2<7||y<10||x+w/2>ow||y>oh-16)continue;
  records.push(b);text(it.n,x,y+size/3,'#fff4d4','center',4.4*k)
 }
}
function overview(){
 if(!portrait){
    title();compass(1479,105,1.12);distance(66,937);
    if(showRoute)legend(159,916,.795);
    if(showNames){
     C.save();C.translate(601,313);C.rotate(-.55);type(14.7,3.2);
     text('KALOS',0,0,'#c8efe5c0','center');text('LAGOON',0,21,'#c8efe5c0','center');C.restore();
     type(12.5,1.72);text('NORTH CAUSEWAY',615,240,'#dbf1dfcf','center',1.6);
     C.save();C.translate(186,435);C.rotate(-.987);text('SOUTH CAUSEWAY',0,0,'#dbf1dfcf','center',1.6);C.restore();
    }
 }else{
    compass(880,105,1);
    if(showRoute){
      rect(245,1495,520,299,20,'#0a2e37','#88bcab55',1);
      legend(288,1531,1.02)
    }
 }
 if(showNames)regions()
}
function paint(){
 C.setTransform(pixel,0,0,pixel,0,0);
 C.fillStyle='#0b323d';C.fillRect(0,0,cw,ch);
 C.translate(offsetX,offsetY);C.scale(fit,fit);
 C.save();C.translate(ow/2,oh/2);C.scale(zoom,zoom);C.translate(-cx,-cy);
 if(portrait){C.translate(1000,0);C.rotate(pi/2)}
 C.drawImage(bg,0,0,1600,1000);
 C.restore();records.length=0;hits.length=0;
 if(showRoute)route();
 if(showNames){
   for(let item of (portrait?portraitPlan:plan))pin(item);
   if(zoom>1.45)for(let item of full)pin(item);
   roads()
 }
 if(zoom<1.025)overview();
 else if(showNames&&portrait){C.save();C.translate(ow-61,60);dot(0,0,55,'#07262bc9');compass(0,0,.88);C.restore()}
 carMarker();
}

// Position sampled from the car at pause time, in the same world frame as the relief.
function carPoint(){
 const {x,z,height}=meta.here;
 const {X0,Y0,S}=meta.projection;
 return [X0+S*Math.sqrt(3)/2*(x-z),Y0+S*((x+z)/2-height*1.91)];
}
function carMarker(){
 if(!meta.here)return;
 const [x,y]=plot(carPoint()),a=meta.here.yaw;
 const forward=Math.sin(a),right=Math.cos(a);
 const angle=Math.atan2(.5*(forward+right),Math.sqrt(3)*.5*(forward-right));
 const visible=x>=0&&y>=0&&x<ow&&y<oh;
 chart.dataset.car=visible?'visible':'outside';
 C.save();C.translate(x,y);C.scale(sm*(portrait?1.45:1.08),sm*(portrait?1.45:1.08));C.rotate(angle+(portrait?pi/2:0));
 dot(0,0,16,'#02273455');dot(0,0,12.6,'#0a3740','#fff9e6',1.95);
 poly([[10,0],[-6,-6.3],[-3,0],[-6,6.3]],'#ffe392');C.restore();
}
let ready=false,finger=new Map(),press=null,painting=0,timer=0;
function sync(){
 for(let btn of document.querySelectorAll('[data-n]'))btn.setAttribute('aria-pressed',String(+btn.dataset.n===active));
 $('mag').value=+(zoom.toFixed(1))+'×';$('in').disabled=zoom>=4.999;$('out').disabled=zoom<=1.001;
 $('route').setAttribute('aria-pressed',String(showRoute));$('labels').setAttribute('aria-pressed',String(showNames))
}
const center=()=>portrait?[500,900]:[800,500];
const cap=()=>{
 const [x,y]=center(),w=ow*(1-1/zoom)/2,h=oh*(1-1/zoom)/2;
 cx=clamp(cx,x-w,x+w);cy=clamp(cy,y-h,y+h);
 if(zoom<=1.001)active=0
};
function draw(){
 cap();sync();
 if(!painting)painting=requestAnimationFrame(()=>{painting=0;paint()})
}
function focusAt(n){
 active=n;const arr=[[800,500,1],[446,335,3],[676,466,2.65],[905,321,2.5],[441,589,2.7],[566,697,4.85],[1055,474,3.7],[1128,700,3.15],[1288,561,3.8]];
 let [u,v,k]=arr[n];
 [cx,cy]=n?startXY(u,v):center();
 zoom=k;draw();
}
function resize(){
 if(!ready)return;finger.clear();press=null;
 const [u,v]=portrait?[cy,1000-cx]:[cx,cy];
 cw=chart.clientWidth;ch=chart.clientHeight;
 portrait=cw/ch<.92;
 ow=portrait?1000:1600;oh=portrait?1800:1000;
 fit=Math.min(cw/ow,ch/oh);pixel=Math.min(devicePixelRatio||1,2.5,Math.sqrt(5000000/(ch*cw)));
 sm=clamp((portrait?.525:.63)/fit,1,portrait?1.15:1.18);
 offsetX=(cw-ow*fit)/2;offsetY=(ch-oh*fit)/2;
 chart.width=Math.round(cw*pixel);chart.height=Math.round(ch*pixel);
 if(active>=0)focusAt(active);
 else {[cx,cy]=startXY(u,v);draw()}
}
const coords=e=>{const r=chart.getBoundingClientRect();return [(e.clientX-r.left-offsetX)/fit,(e.clientY-r.top-offsetY)/fit]};
function zoomAt(k,t=[ow/2,oh/2],from=t){
 const [x,y]=look(from);
 zoom=clamp(k,1,5);
 cx=x-(t[0]-ow/2)/zoom;cy=y-(t[1]-oh/2)/zoom;
 active=-1;draw()
}
const district=t=>hits.find(b=>t[0]>=b.x&&t[0]<=b.x+b.w&&t[1]>=b.y&&t[1]<=b.y+b.h);
chart.addEventListener('wheel',e=>{e.preventDefault();zoomAt(zoom*Math.exp(-clamp(e.deltaY*(e.deltaMode?14:1),-150,150)*.0025),coords(e))},{passive:false});
chart.onpointerdown=e=>{
 if(e.button!==0||!ready)return;chart.setPointerCapture(e.pointerId);finger.set(e.pointerId,coords(e));press=finger.size===1?coords(e):null;
};
const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
chart.onpointermove=e=>{
 const t=coords(e),p=finger.get(e.pointerId);
 if(!p){chart.style.cursor=district(t)?'pointer':zoom>1?'grab':'zoom-in';return}
 if(press&&dist(t,press)>5/fit)press=null;
 const old=[...finger.values()];finger.set(e.pointerId,t);
 if(finger.size===1){
   if(zoom>1){chart.style.cursor='grabbing';zoomAt(zoom,t,p)}
 }else if(finger.size===2){
   const next=[...finger.values()];zoomAt(zoom*dist(...next)/Math.max(1,dist(...old)),mid(...next),mid(...old))
 }
};
chart.onpointerup=e=>{
 const t=coords(e);finger.delete(e.pointerId);
 if(press){
    const b=district(t);
    if(b)focusAt(b.n);
    else if(zoom<1.025&&t[0]>=0&&t[0]<ow&&t[1]>=0&&t[1]<oh)zoomAt(2,[ow/2,oh/2],t);
 }
 press=null;chart.style.cursor=zoom>1?'grab':'zoom-in'
};
chart.onpointercancel=chart.onlostpointercapture=e=>{finger.delete(e.pointerId);press=null};
for(let btn of document.querySelectorAll('[data-n]'))btn.onclick=()=>focusAt(+btn.dataset.n);
$('in').onclick=()=>zoomAt(zoom*1.33);$('out').onclick=()=>zoomAt(zoom/1.33);
$('route').onclick=()=>{showRoute=!showRoute;draw()};$('labels').onclick=()=>{showNames=!showNames;draw()};
if(window.parent!==window||!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{const h=$('help');h.hidden=false;h.textContent='Full screen is unavailable here.';clearTimeout(timer);timer=setTimeout(()=>h.hidden=true,2700)}
};
document.onfullscreenchange=()=>{$('full').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen');resize()};
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 const key=e.key.toLowerCase();
 if(/^[0-8]$/.test(key))focusAt(+key);
 if(key==='r')$('route').click();if(key==='l')$('labels').click();
 if(key==='+'||key==='=')$('in').click();if(key==='-')$('out').click();
 if(key==='home')focusAt(0);
 if((key==='escape'||key==='m')&&!e.repeat){e.preventDefault();$('back').click()}
 if(key.startsWith('arrow')){
   e.preventDefault();active=-1;cx+=({arrowleft:-116,arrowright:116}[key]||0)/zoom;
   cy+=({arrowup:-116,arrowdown:116}[key]||0)/zoom;draw()
 }
});
$('back').onclick=()=>parent.postMessage({type:'capital-back'},'*');
$('locate').hidden=!meta.here;
$('locate').onclick=()=>{
 if(!meta.here)return;
 active=-1;zoom=2.75;[cx,cy]=startXY(...carPoint());draw();
};
new ResizeObserver(resize).observe($('stage'));
window.addEventListener('resize',resize);
Promise.all([bg.decode(),document.fonts.load('700 18px Atlas').catch(()=>{}),document.fonts.load('700 24px Display').catch(()=>{})]).then(()=>{
 ready=true;resize();requestAnimationFrame(()=>{$('cover').hidden=true;$('chart').focus({preventScroll:true})});
}).catch(()=>{$('cover').textContent='Map unavailable. Use Back to return.'});

$('services').hidden=parent===window;
$('services').onclick=()=>parent.postMessage({type:'show-services'},'*');
$('port-sheet').hidden=parent===window;
$('port-sheet').onclick=()=>parent.postMessage({type:'port-sheet'},'*');
