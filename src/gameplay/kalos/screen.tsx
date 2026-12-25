import { elevation } from './roads';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { classes, fleet } from './fleet';
import { gripWheel } from './driver';
import { Chassis, vehicle } from './motor';
import { islandLife } from './life';
import { createStreet } from './street';
import { Trip, pose, total, district, marks, market } from './trip';
import { neighbours } from '../kalagun/neighbours';
import { createLead, createSkin, neighbourRecipe } from '../kalagun/cast/model';
import { perform } from '../kalagun/cast/performance';
import { defaultWardrobe } from '../characters/wardrobe-schema';
import { disposeMeshScene } from '../../engine/rendering/dispose-scene';
import './west.css';
async function ride(canvas: HTMLCanvasElement, info: HTMLElement, controls: {
  pause: boolean;
  view: number;
  restart: boolean;
  town:boolean;
  index: number;
}, signal: AbortSignal) {
  if(signal.aborted)return;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const world = new T.Scene(), camera = new T.PerspectiveCamera(52, 1, .15, 1250);
  world.background = new T.Color('#a3d6ec');
  world.fog = new T.FogExp2('#ffe1bd', .0058);
  const sky = new T.Mesh(new T.SphereGeometry(940, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v; void main(){float k=smoothstep(-.1,.52,normalize(v).y);gl_FragColor=vec4(mix(vec3(1.,.74,.46),vec3(.105,.35,.67),k),1.);\n#include <colorspace_fragment>\n}' }));
  world.add(sky);
  const sun = new T.DirectionalLight(0xffd39c, 2.92);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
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
  const street = createStreet(world), trip = new Trip();
  function advance(){
    const speed=trip.speed;
    trip.advance(1/60);
    chassis.step(trip.s,trip.speed,(trip.speed-speed)*60,1/60);
  }
  function render() {
    const s = trip.s, { x, z, yaw } = pose(s), a = Math.sin(yaw), c = Math.cos(yaw);
    if(index!==controls.index){
      index=controls.index;
      const before=car;
      car=vehicle(fleet[index]!,true);
      chassis=new Chassis(fleet[index]!);
      seat();world.add(car.root);
      world.remove(before.root);disposeMeshScene(before.root);
    }
    car.place(s,-1.8,false,chassis);
    life.update(s,trip.elapsed);
    street.update(s);
    const ground=elevation(x,z);
    sun.target.position.set(x, ground, z);
    sun.position.set(x - 59, ground+44, z + 23);
    const w = canvas.clientWidth, h = canvas.clientHeight;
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
      eye.lerp(spot(9, 5, -13), 1 - f);
      aim.lerp(spot(0, 2.1, 4), 1 - f);
    }
    if (view === 0 && total - s < 50) {
      const f = T.MathUtils.smoothstep(total - s, 0, 50);
      eye.lerp(spot(-11, 7, -16), 1 - f);
      aim.lerp(spot(1, 3.3, 6), 1 - f);
    }
    camera.position.copy(eye);
    camera.lookAt(aim);
    sky.position.copy(eye);
    renderer.render(world, camera);
    const time = Math.floor(trip.elapsed + 1e-6);
    const label = trip.s >= total ? 'Arrived · Mega Park' : s < 27 ? 'Kalos Grand Hotel' : market(s)?'Old Town · Brass Market':district(s);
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
    const previousDistance = trip.s;
    if (controls.restart||controls.town) {
      Object.assign(trip, new Trip());
      chassis=new Chassis(fleet[index]!);
      if(controls.town){
        // Advance the real clock to the quay, retaining the correct traffic phase.
        while(trip.s<marks[4]!+6)trip.advance(1/60);
        controls.town=false;
      }
      controls.restart = false;
      acc = 0;
    }
    if (!controls.pause && !document.hidden)
      acc += Math.min(.5, (now - prev) / 1000);
    prev = now;
    while (acc >= 1 / 60) {
      advance();
      acc -= 1 / 60;
    }
    if (controls.index!==index || previousDistance !== trip.s || controls.view !== lastView ||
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

export default function WestIsland(){
  const canvas=useRef<HTMLCanvasElement>(null),info=useRef<HTMLDivElement>(null);
  const control=useRef({pause:true,view:0,restart:false,town:false,index:21});
  const dialog=useRef<HTMLDialogElement>(null);
  const mapButton=useRef<HTMLButtonElement>(null);
  const [paused,setPaused]=useState(true);
  const [started,setStarted]=useState(false);
  const [mapAt,setMapAt]=useState<number|null>(null);
  const [failed,setFailed]=useState(false);

  function pause(value:boolean) {
    control.current.pause=value;
    setPaused(value);
    if(!value)setStarted(true);
  }
  function openMap(){
    pause(true);
    setMapAt(Number(canvas.current?.dataset.meters??0));
    dialog.current?.showModal();
  }
  function closeMap(){
    dialog.current?.close();
  }
  function restart(){
    control.current.restart=true;
    control.current.view=0;
    setStarted(false);
    pause(true);
  }
  useEffect(()=>{
    const ac=new AbortController();
    ride(canvas.current!,info.current!,control.current,ac.signal).catch(()=>{
      if(!ac.signal.aborted){
        setFailed(true);
        if(info.current)info.current.textContent='3D ride unavailable. You can still open the map.';
      }
    });
    const key=(event:KeyboardEvent)=>{
      if(event.repeat||event.ctrlKey||event.altKey||event.metaKey||event.target instanceof HTMLSelectElement)return;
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
    <div ref={info} className="westStatus">Preparing West Island…</div>
    <select aria-label="Vehicle" defaultValue={21} onChange={e=>{control.current.index=Number(e.target.value)}}>
      {classes.map((name,group)=><optgroup key={name} label={name}>
        {fleet.slice(group*20,group*20+20).map((spec,i)=>
          <option key={spec.id} value={group*20+i}>{name} · {spec.name}</option>)}
      </optgroup>)}
    </select>
    <nav className={paused?'rideMenu resting':'rideMenu'} aria-label={paused?'West Island pause menu':'Ride controls'}>
      {paused&&<strong>{started?'Ride paused':'West Island'}</strong>}
      <button disabled={failed} onClick={()=>pause(!paused)}>{paused?(started?'Resume':'Ride'):'Pause'}</button>
      <button className="mapLink" ref={mapButton} title="West Island map (M)" aria-haspopup="dialog" onClick={openMap}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" fill="none">
          <path d="M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15"/>
        </svg>Map
      </button>
      <button onClick={()=>{control.current.view=(control.current.view+1)%8}}>Camera</button>
      {paused&&<><button disabled={failed} onClick={()=>{control.current.town=true;pause(false)}}>Jump to Old Town</button><button onClick={restart}>Restart</button><a href="#">Menu</a></>}
    </nav>
    <dialog ref={dialog} className="islandAtlas" aria-label="West Island map" onClose={()=>{
      setMapAt(null);mapButton.current?.focus();
    }}>
      {mapAt!==null&&<Suspense fallback={<button onClick={closeMap}>Opening map… Back</button>}>
        <IslandMap meters={mapAt} back={closeMap}/>
      </Suspense>}
    </dialog>
  </main>;
}
