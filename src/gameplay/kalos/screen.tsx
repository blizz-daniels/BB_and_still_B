import {tide} from './models/marine';
import { elevation } from './roads';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { classes, fleet } from './fleet';
import { gripWheel } from './driver';
import { Chassis, vehicle } from './motor';
import { islandLife } from './life';
import { createStreet } from './street';
import { Journey, type Stop, junction } from './journey';
import { crossings, marks } from './trip';
import * as campus from './campus';
import { CapitalMap, type Location } from './atlas/CapitalMap';
import { neighbours } from '../kalagun/neighbours';
import { createLead, createSkin, neighbourRecipe } from '../kalagun/cast/model';
import { perform } from '../kalagun/cast/performance';
import { defaultWardrobe } from '../characters/wardrobe-schema';
import { disposeMeshScene } from '../../engine/rendering/dispose-scene';
import './west.css';
async function ride(canvas: HTMLCanvasElement, info: HTMLElement, controls: {
  pause: boolean;
  view: number;
  jump: Stop|null;
  pace: number;
  index: number;
}, signal: AbortSignal) {
  if(signal.aborted)return;
  const compact=matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<=4;
  const renderer = new T.WebGLRenderer({ canvas, antialias: !compact, alpha: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const world = new T.Scene(), camera = new T.PerspectiveCamera(52, 1, .15, 1250);
  world.background = new T.Color('#a3d6ec');
  const fog=world.fog = new T.FogExp2('#ffe1bd', .0058);
  const sky = new T.Mesh(new T.SphereGeometry(940, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v; void main(){float k=smoothstep(-.1,.52,normalize(v).y);gl_FragColor=vec4(mix(vec3(1.,.74,.46),vec3(.105,.35,.67),k),1.);\n#include <colorspace_fragment>\n}' }));
  world.add(sky);
  const sun = new T.DirectionalLight(0xffd39c, 2.92);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(compact?512:1024);
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 249 });
  sun.shadow.normalBias = .044;
  sun.shadow.bias = -.00012;
  world.add(new T.HemisphereLight(0xc0dcff, 0xecaf84, 1.49), sun, sun.target);
  const life=islandLife(world);
  let index=controls.index;
  let car=vehicle(fleet[index]!,true),chassis=new Chassis(fleet[index]!);
  world.add(car.root);
  const riders = (['charles','reggie','charles'] as const).map((id,i)=>{
    const driver=neighbours.find(n=>n.number===127)!;
    const actor=i===0?createSkin(neighbourRecipe(driver),driver.name):createLead(id,defaultWardrobe[id]);
    const animation=perform(actor.root,0);
    animation.reset();
    animation.update(.25,0,true,'Sit');
    actor.root.rotation.y=Math.PI;
    actor.root.updateMatrixWorld(true);
    const hip=actor.root.getObjectByName('pelvis')!.getWorldPosition(new T.Vector3());
    return {actor,animation,hip};
  });
  function seat(){
    riders.forEach(({actor,hip},i)=>{
      actor.root.removeFromParent();
      actor.root.position.set(...fleet[index]!.seats[i]!).sub(hip);
      if(i===0)gripWheel(actor.root,fleet[index]!);
      car.body.add(actor.root);
    });
  }
  seat();
  const street = createStreet(world),sway=tide(world), trip = new Journey();
  const upperBumps=campus.crossings.map(at=>junction+at);
  function advance(){
    const speed=trip.speed;
    trip.tick();
    chassis.step(trip.s,trip.speed,(trip.speed-speed)*60,1/60,trip.pose,trip.upper?upperBumps:crossings);
  }
  function render() {
    const pose=trip.pose,total=trip.length;
    const s = trip.s, { x, z, yaw } = pose(s), a = Math.sin(yaw), c = Math.cos(yaw);
    if(index!==controls.index){
      index=controls.index;
      const before=car;
      car=vehicle(fleet[index]!,true);
      chassis=new Chassis(fleet[index]!);
      seat();world.add(car.root);
      world.remove(before.root);disposeMeshScene(before.root);
    }
    car.place(s,-1.8,false,chassis,pose,trip.upper?upperBumps:crossings);
    life.update(trip.local,trip.seconds,trip.upper);
    street.update(trip.local,trip.upper);
    const ground=elevation(x,z);
    sun.target.position.set(x, ground, z);
    sun.position.set(x - 59, ground+44, z + 23);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if(!w||!h)return;
    if (canvas.width !== w || canvas.height !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const spot = (ahead: number, up: number, left: number) => new T.Vector3(x + a * ahead + c * left, up+elevation(x+a*ahead+c*left,z+c*ahead-a*left), z + c * ahead - a * left);
    const view = controls.view;
    let eye = spot(-8.2, 3.15, .54), aim = spot(6, .99, 0);
    if (view === 1) {
      eye = spot(2.32, 1.59, .23);
      aim = spot(20, 1.32, .23);
    }
    if (view === 2) {
      eye = spot(6.4, 1.48, -2.16);
      aim = spot(.3, .99, 0);
    }
    if (view === 3) {
      eye = spot(-11, 10, 3);
      aim = spot(12, .5, 0);
    }
    if(view===4){eye=spot(-5.7,1.32,2.03);aim=spot(1.1,.93,0)}
    if(view===5){
      const spec=fleet[index]!, [,hip,row]=spec.seats[0]!;
      eye=spot(row+1.77,hip+.65,0);
      aim=spot(row,hip+.59,0);
    }
    if(view===7){
      // A roadside camera holds its position for the approach and departure.
      const centre=Math.round(s/32)*32;
      const stop=pose(centre);
      eye.set(stop.x-Math.cos(stop.yaw)*8.3,1.54,stop.z+Math.sin(stop.yaw)*8.3);
      eye.y+=elevation(eye.x,eye.z);
      aim=spot(0,1.02,0);
    }
    if(view===6){eye=spot(-6,2.17,-1.37);aim=spot(8,1.69,-10.3)}
    if (view === 0 && s < 28) {
      const f = T.MathUtils.smoothstep(s, 4, 28);
      // Keep the lens on the road side of the drop-off garden.
      eye.lerp(spot(7.2, 4.25, -7.2), 1 - f);
      aim.lerp(spot(0, 2.1, 4), 1 - f);
    }
    const tight=1-T.MathUtils.smoothstep(w/h,.6,1.55);
    const dist=Math.abs(trip.local-campus.stadium);
    const fly=trip.upper&&view===0?1-T.MathUtils.smoothstep(dist,56,204):0;
    camera.fov=52+16*tight+fly*(8+5*tight);camera.updateProjectionMatrix();
    fog.density=.0047-fly*.003;
    if(trip.tour&&view===0){
      const look=1-T.MathUtils.smoothstep(Math.abs(s-junction),11,58);
      eye.lerp(spot(-10,9,1.3),look);
      if(trip.upper){
        const u=trip.local,approach=1-T.MathUtils.smoothstep(Math.abs(u-campus.gate),16,86);
        const crossing=1-T.MathUtils.smoothstep(Math.abs(u-campus.halt),14,52);
        const finish=T.MathUtils.smoothstep(s,total-150,total);
        eye.lerp(spot(-10.5,4.12+tight,.62),Math.max(crossing,approach));
        aim.lerp(spot(10,2.74,.1),approach);
        eye.lerp(spot(-15.5,6.6+tight,.89),finish);
        aim.lerp(spot(14,5.42,0),finish);
        if(fly>0){
          eye.lerp(new T.Vector3(x-41,ground+130+68*tight,1714+33*tight),fly);
          aim.lerp(new T.Vector3(.55*x+.45*2850,ground+3,1598-5*tight),fly);
        }
      }
    }
    if (view === 0 && !trip.tour && total - s < 50) {
      const f = T.MathUtils.smoothstep(total - s, 0, 50);
      eye.lerp(spot(-11, 7, -16), 1 - f);
      aim.lerp(spot(1, 3.3, 6), 1 - f);
    }
    camera.position.copy(eye);
    camera.lookAt(aim);
    sky.position.copy(eye);
    sway(performance.now()*.001);
    renderer.render(world, camera);
    const time = Math.floor(trip.elapsed + 1e-6);
    const label=trip.label;
    canvas.dataset.district=trip.district;
    canvas.dataset.tour=trip.tour?'campus':'park';
    canvas.dataset.location=JSON.stringify(!trip.tour&&s>marks[10]!?null:{x,z,yaw,height:ground});
    info.textContent = label + '   /   ' + String(Math.floor(time / 60)).padStart(2, '0') + ':' + String(time % 60).padStart(2, '0') + '   /   ' + Math.round(trip.speed * 3.6) + ' km/h   /   ' + ((total - s) / 1000).toFixed(2) + ' km left';
    canvas.dataset.model=fleet[index]!.id;
    canvas.dataset.meters = s.toFixed(2);
    canvas.dataset.seconds = trip.elapsed.toFixed(3);
  }
  // Avoid submitting new WebGL frames when paused or parked.
  let lastView = controls.view;
  let raf = 0, prev = performance.now(), acc = 0;
  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    const previousTime=trip.elapsed;
    const jumping=controls.jump!==null;
    if (controls.jump) {
      trip.jump(controls.jump);
      chassis=new Chassis(fleet[index]!);
      controls.jump=null;
      acc=0;
      prev=now;
    }
    if (!controls.pause && !document.hidden)
      acc += Math.min(.5, (now - prev) / 1000)*controls.pace;
    prev = now;
    while (acc >= 1 / 60) {
      advance();
      acc -= 1 / 60;
    }
    if (jumping || controls.index!==index || previousTime!==trip.elapsed || controls.view !== lastView ||
      canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
      lastView = controls.view;
      render();
    }
  }
  render();
  raf = requestAnimationFrame(tick);
  signal.addEventListener('abort', () => { cancelAnimationFrame(raf); street.dispose(); life.dispose(); riders.forEach(a => a.animation.dispose()); disposeMeshScene(car.root); sky.geometry.dispose(); sky.material.dispose(); sun.shadow.dispose(); renderer.dispose(); }, { once: true });
}
const IslandMap=lazy(()=>import('./atlas/IslandMap'));

const Express=lazy(()=>import('./express/Express'));
const Estates=lazy(()=>import('./estates/Estates'));
const Finance=lazy(()=>import('./finance/Finance'));
const Civic=lazy(()=>import('./civic/Civic'));
const Owu=lazy(()=>import('./owu/Owu'));
const Portside=lazy(()=>import('./portside/Portside'));
const West=lazy(()=>import('./explore/West'));
export default function KalosCapital({ freeRoam = false, market = false, park = false }: { freeRoam?: boolean; market?: boolean; park?: boolean }){
 const [west,setWest]=useState(freeRoam);
 const [lead,setLead]=useState<"charles"|"reggie">("charles");
  const [port,setPort]=useState(false);
  const [owu,setOwu]=useState(false);
  const [civic,setCivic]=useState(false);
  const [finance,setFinance]=useState(false);
  const [estates,setEstates]=useState(false);
  const [express,setExpress]=useState(false);
  if(west)return <Suspense fallback={<button onClick={()=>setWest(false)}>Opening West Island… Back</button>}>
    <West lead={lead} market={market} back={()=>{ if (freeRoam) location.hash = "#west-island"; else setWest(false); }}/>
  </Suspense>;
  if(express)return <Suspense fallback={<button onClick={()=>setExpress(false)}>Opening Kalagun Expressway… Back</button>}>
    <Express back={()=>setExpress(false)}/>
  </Suspense>;
  if(estates)return <Suspense fallback={<button onClick={()=>setEstates(false)}>Opening The Estates… Back</button>}>
    <Estates back={()=>setEstates(false)}/>
  </Suspense>;
  if(finance)return <Suspense fallback={<button onClick={()=>setFinance(false)}>Opening Financial District… Back</button>}>
    <Finance back={()=>setFinance(false)}/>
  </Suspense>;
  if(civic)return <Suspense fallback={<button onClick={()=>setCivic(false)}>Opening Civic Heights… Back</button>}>
    <Civic back={()=>setCivic(false)}/>
  </Suspense>;
  if(owu)return <Suspense fallback={<button onClick={()=>setOwu(false)}>Opening Owunara… Back</button>}>
    <Owu back={()=>setOwu(false)}/>
  </Suspense>;

  if(port)return <Suspense fallback={<button onClick={()=>setPort(false)}>Opening Portside… Back</button>}>
    <Portside back={()=>setPort(false)}/>
  </Suspense>;
  return <CapitalRide park={park} explore={actor=>{setLead(actor);setWest(true)}} openExpress={()=>setExpress(true)} openEstates={()=>setEstates(true)} openFinance={()=>setFinance(true)} openCivic={()=>setCivic(true)} openOwu={()=>setOwu(true)} openPort={()=>setPort(true)}/>;
}

function CapitalRide({park,explore,openExpress,openPort,openOwu,openCivic,openFinance,openEstates}:{park:boolean;explore:(actor:"charles"|"reggie")=>void;openExpress:()=>void;openEstates:()=>void;openFinance:()=>void;openCivic:()=>void;openPort:()=>void;openOwu:()=>void}){
  const canvas=useRef<HTMLCanvasElement>(null),info=useRef<HTMLDivElement>(null);
  const control=useRef({pause:true,view:0,jump:(park ? "park" : null) as Stop|null,index:21,pace:1});
  const dialog=useRef<HTMLDialogElement>(null);
  const mapButton=useRef<HTMLButtonElement>(null);
  const [paused,setPaused]=useState(true);
  const [started,setStarted]=useState(false);
  const [tour,setTour]=useState(!park);
  const [map,setMap]=useState<{at:number;here:Location|null;detail:boolean}|null>(null);
  const [failed,setFailed]=useState(false);
  function pause(value:boolean) {
    control.current.pause=value;
    setPaused(value);
    if(!value)setStarted(true);
  }
  function openMap(detail=false){
    pause(true);
    const state=canvas.current?.dataset;
    setMap({at:Number(state?.meters??0),here:JSON.parse(state?.location??'null'),detail});
    dialog.current?.showModal();
  }
  function closeMap(){dialog.current?.close()}
  function go(stop:Stop,play=true){
    control.current.jump=stop;
    control.current.view=0;
    setTour(stop!=='park');
    setStarted(play);
    pause(!play);
  }
  useEffect(()=>{
    const ac=new AbortController();
    // StrictMode may immediately discard the mount. Avoid constructing an orphan world.
    void Promise.resolve().then(()=>ride(canvas.current!,info.current!,control.current,ac.signal)).catch(()=>{
      if(!ac.signal.aborted){
        setFailed(true);
        if(info.current)info.current.textContent='3D ride unavailable. You can still open the map.';
      }
    });
    const key=(event:KeyboardEvent)=>{
      if(event.repeat||event.ctrlKey||event.altKey||event.metaKey)return;
      const atlas=dialog.current?.open;
      if(event.key.toLowerCase()==='m'){
        if(atlas)closeMap();else openMap();
      }else if(!atlas&&event.key==='Escape')pause(!control.current.pause);
    };
    window.addEventListener('keydown',key,{signal:ac.signal});
    return ()=>ac.abort();
  },[]);

  return <main className="westRide">
    <canvas ref={canvas} aria-label="Kalos chauffeur drive"/>
    <div ref={info} className="westStatus">Preparing Kalos Capital…</div>
    <select aria-label="Vehicle" defaultValue={21} onChange={e=>{control.current.index=Number(e.target.value)}}>
      {classes.map((name,group)=><optgroup key={name} label={name}>
        {fleet.slice(group*20,group*20+20).map((spec,i)=>
          <option key={spec.id} value={group*20+i}>{name} · {spec.name}</option>)}
      </optgroup>)}
    </select>
    <nav className={paused?'rideMenu resting':'rideMenu'} aria-label={paused?'Kalos Capital pause menu':'Ride controls'}>
      {paused&&<strong>{started?'Ride paused':tour?'Kalos Capital':'Mega Park'}</strong>}
      <button disabled={failed} onClick={()=>pause(!paused)}>{paused?(started?'Resume':'Ride'):'Pause'}</button>
      <button className="mapLink" ref={mapButton} title="Kalos Capital map (M)" aria-haspopup="dialog" onClick={()=>openMap()}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" fill="none">
          <path d="M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15"/>
        </svg>Map
      </button>
      <button onClick={()=>{control.current.view=(control.current.view+1)%8}}>Camera</button>
      <label className="ridePace">Speed
        <select aria-label="Ride speed" defaultValue="1" onChange={e=>control.current.pace=Number(e.target.value)}>
          {[1,2,4,8].map(rate=><option key={rate} value={rate}>{rate}×</option>)}
        </select>
      </label>
      {paused&&<>
        <button onClick={()=>explore("charles")}>Explore West Island</button>
        <button onClick={()=>explore("reggie")}>Explore as Reggie</button>
        <button disabled={failed} onClick={()=>go(tour?'hotel':'park',false)}>Restart</button>
        <button onClick={()=>openMap(true)}>Street guide</button>
        {!tour && <button onClick={() => { location.hash = "#kalagun"; }}>Explore Kalagun</button>}
        <a href="#">Menu</a>
        <div className="rideStops" aria-label="Capital drives">
          <button disabled={failed} onClick={()=>go('hotel')}>West Island</button>
          <button disabled={failed} onClick={()=>go('old')}>Old Town</button>
          <button disabled={failed} onClick={()=>go('bank')}>Upper Bank</button>
          <button disabled={failed} onClick={()=>go('gate')}>University Hill</button>
          <button disabled={failed} onClick={()=>go('crossing')}>Class change</button>
          <button disabled={failed} onClick={()=>go('stadium')}>Stadium</button>
          <button disabled={failed} onClick={()=>go('senate')}>Senate House</button>
          <button onClick={openPort}>Portside</button>
          <button onClick={openOwu} title="Owunara · The Cradle of Kalos">Owunara</button>
          <button onClick={openCivic}>Civic Heights</button>
          <button onClick={openFinance}>Financial District</button>
          <button onClick={openEstates}>The Estates</button>
          <button onClick={openExpress}>Kalagun Expressway</button>
          <button disabled={failed} onClick={()=>go('park')}>Mega Park prologue</button>
        </div>
      </>}
    </nav>
    <dialog ref={dialog} className="islandAtlas" aria-label="Kalos Capital map" onClose={()=>{
      setMap(null);mapButton.current?.focus();
    }}>
      {map&&(map.detail?<Suspense fallback={<button onClick={closeMap}>Opening guide… Back</button>}>
        <IslandMap meters={map.at} tour={tour} back={closeMap}/>
      </Suspense>:<CapitalMap here={map.here} back={closeMap}/>)}
    </dialog>
  </main>;
}
