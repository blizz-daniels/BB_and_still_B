import * as T from 'three';
import {models,names} from '../mixamo-rigs.js';
import {unpack,player,overlap,duration} from './mixer.js';
const $=id=>document.getElementById(id);
async function start(){
 const clips=await (await fetch('index.json')).json();
 const index=new Map(clips.map(c=>[c.id,c]));
 const canvas=document.querySelector('canvas');
 const renderer=new T.WebGLRenderer({canvas,antialias:true});
 const camera=new T.PerspectiveCamera(36,1,.05,60);
 const scene=new T.Scene();
 const actors=[models.Charles,models.Reggie],samples=actors.map(r=>player(r,names));
 const sun=new T.DirectionalLight(0xffe3bd,2.4);sun.position.set(3,5,-4);
 const edge=new T.DirectionalLight(0x97ccee,1.65);edge.position.set(-1,2,3);
 const floor=new T.GridHelper(60,120,0x577884,0x304951);
 const shadow=new T.Mesh(new T.CircleGeometry(.42,48),new T.MeshBasicMaterial({color:0x08191e,transparent:true,opacity:.64}));
 shadow.rotation.x=-Math.PI/2;
 scene.add(...actors,sun,edge,new T.HemisphereLight(0xffffff,0xb7a08e,1.85),floor,shadow);
 scene.background=new T.Color(0x1a323c);scene.fog=new T.Fog(0x1a323c,4,10);
 let yaw=-.37,drag,active,a,b,t=0,playing=true,ticket=0,last=0;
 const storage='kala.motion.review.v1';
 let notes={};
 try{notes=JSON.parse(localStorage.getItem(storage)||'{}')}catch{}
 for(const name of [...new Set(clips.map(c=>c.group))].sort())$('set').add(new Option(name,name));
 function list(){
  const q=$('find').value.toLowerCase(),group=$('set').value,filter=$('state').value;
  const rows=clips.filter(c=>(!group||group===c.group)&&[c.title,c.id,c.group,...c.roles].join(' ').toLowerCase().includes(q)
   &&(!filter||({ready:c.ready,active:c.roles.length,hold:!c.ready,notes:notes[c.id]})[filter]));
  $('count').textContent=rows.length+' of '+clips.length+' motions';
  const frag=document.createDocumentFragment();
  for(const c of rows){
   const item=document.createElement('button');
   item.className=c===active?'on':'';
   const id=document.createElement('b');id.textContent=c.id;
   const info=document.createElement('small');info.textContent=c.group+' · '+c.length.toFixed(2)+' s';
   item.append(id,'  '+c.title,document.createElement('br'),info);
   item.onclick=()=>select(c);frag.append(item);
  }
  $('list').replaceChildren(frag);
 }
 const load=async c=>{
  const r=await fetch('takes/'+c.id+'.bin');
  if(!r.ok)throw Error('Missing '+c.id);
  return unpack(c,await r.arrayBuffer());
 };
 async function queue(){
  const id=++ticket,n=index.get($('next').value);
  a=b=undefined;
  try{
   const data=await Promise.all([load(active),n?load(n):null]);
   if(id!==ticket)return;
   [a,b]=data;t=0;last=0;
   $('scrub').max=duration(a,b);
   $('info').textContent=b?'Overlap '+Math.round(overlap(a,b)*1000)+' ms · '+a.id+' → '+b.id+
    (a.preferred.includes(b.id)?' · Close match':' · Review this transition'):'Original take · '+(a.frames-1)+' intervals at 30 fps';
  }catch(err){if(id===ticket)$('msg').textContent=err.message}
 }
 function select(c){
  active=c;
  $('title').textContent=c.title;
  $('meta').textContent=c.id+'  /  '+c.group+'   ·   '+c.length.toFixed(2)+' s';
  $('msg').textContent=(c.roles.length?'Game · '+c.roles.join(' / ')+'   ·   ':'')+
   (c.ready?'Matched reserve':'Review · '+(c.reason||'pairing'));
  $('next').replaceChildren(new Option('Single take',''));
  for(const link of c.links)$('next').add(new Option(link.id+'   '+index.get(link.id).title,link.id));
  $('note').value=notes[c.id]?.text||'';
  $('saved').textContent='';
  list();queue();
 }
 $('find').oninput=list;$('state').onchange=$('set').onchange=list;
 $('save').onclick=()=>{
  if($('note').value.trim())notes[active.id]={text:$('note').value.trim(),next:$('next').value};
  else delete notes[active.id];
  try{localStorage.setItem(storage,JSON.stringify(notes));$('saved').textContent='Saved on this device'}catch{$('saved').textContent='Use Export notes to keep your changes'}
  list();
 };
 $('export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(notes,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='Kala-motion-notes.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 $('next').onchange=queue;
 function play(v){playing=v;$('play').textContent=v?'Pause':'Play'}
 $('scrub').oninput=()=>{play(false);t=+$('scrub').value};
 $('play').onclick=()=>play(!playing);
 $('front').onclick=()=>yaw=0;$('side').onclick=()=>yaw=Math.PI/2;
 canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(drag!=null){yaw+=(e.clientX-drag)*.012;drag=e.clientX}};
 canvas.onlostpointercapture=()=>drag=undefined;
 function resize(){
  const w=Math.max(1,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,1.65)/2));
  renderer.setSize(w*2,w,false);
 }
 new ResizeObserver(resize).observe(canvas);resize();
 function draw(now){
  requestAnimationFrame(draw);
  if(!a)return;
  const end=duration(a,b);
  if(playing&&last)t=(t+(now-last)/1000)%end;
  last=now;
  const width=canvas.height;
  $('scrub').value=t;$('time').textContent=t.toFixed(2)+' / '+end.toFixed(2)+' s';
  renderer.setScissorTest(true);
  actors.forEach((root,i)=>{
   root.visible=true;actors[1-i].visible=false;
   const pos=samples[i](a,b,t);
   shadow.position.set(pos.x,.003,pos.z);
   const h=Math.max(.85,1.03+pos.y*.48);
   camera.position.set(pos.x+Math.sin(yaw)*4.05,h+.46,pos.z-Math.cos(yaw)*4.05);
   camera.lookAt(pos.x,h,pos.z);
   renderer.setViewport(i*width,0,width,width);renderer.setScissor(i*width,0,width,width);
   renderer.render(scene,camera);
  });
 }
 select(index.get('K004'));requestAnimationFrame(draw);
}
start().catch(e=>{$('title').textContent='Unable to open the review';$('msg').textContent=e.message});
