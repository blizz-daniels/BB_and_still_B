import { homeDrive, homeRoad, atWheel } from "./homeDrive";
import {coreZ,hallDepth} from "./floorPlan";
import {demand,journey,householdParking} from "./householdTravel";
import type {Citizen} from "./westCensus";
import { streetCars } from "./pursuit";
import {sites as neighbourhoodSites} from "./neighbourPlan";
import {responseScene} from "./responseScene";
import {bodySpace} from "./bodySpace";
import {inspector} from "./citizenInspector";
import {dispatch as dispatchDuties,traceDriver} from "./dutyBoard";
import {commuteInput} from "./commuteMotor";
import type {Traffic} from "./routeSafety";
import {neighbourScene} from "./neighbourScene";
import { weekScene } from "./weekScene";
import {names,roomType,upperLayout} from "./storeys";
import { compoundWorld } from "./parcelRender";
import { allBays, parcelSurface, localLanes, localLinks, publicSpaces } from "./parcelPlan";
import { parked as parkedShell } from "../models/creator";
import {climate,advanceWeather,type Forecast} from "./climate";
import {afterDrive,desk,quote,purchase,newVitals,nourish,exert,wound,paceLimit} from "./districtRules";
import {deliveryDesk} from "./errands";
import {streetIndex} from "./streetIndex";
import {roadSignals} from "./roadSignals";
import {weatherFX} from "./weatherFX";
import {rememberWitnesses,relationships,recall} from "./routines";
import { DanfoRide } from "./danfo";
import { Handset } from "./handset";
import {canConverse} from "./socialSpace";
import {beachFittings} from "./shoreProps";
import { shoeContacts } from "./shoeContact";
import {lodges,beachOrder,beachShelter} from "./beachPlan";
import { hotelBay } from "./forecourt";
import { sight, armView } from "./perspective";
import { navigation, destinations, type Guide } from "./accessRoute";
import { cameraBoom, doorClear } from "./camera-clearance";
import { readIsland, writeIsland } from "./checkpoint";
import { collisionDebug } from "./collision-debug";
import { physicalBox, shoreBarrier, streetBox, type StreetBox } from "../collision";
import { bindings } from "./bindings";
import { TankPulse } from "./tankPulse";
import { armor, tankHull, hullScale, turret } from "./armor";
import {
  checkpoint,
  reinforcement,
  type Fleet,
  chasePlan,
  observes,
  lookoutSites,
  type Tactic,
} from "./response";
import { venueLife, type Dialogue } from "./venueLife";
import type { StreetSound, Ground } from "../../../engine/tyron/sound";
import { FootfallClock, strideGait } from "../../../engine/tyron/FootfallClock";
import { Arsenal } from "./arsenal";
import { Fight } from "./combat";
import { Traversal } from "./traversal";
import { Custody, Crew } from "./custody";
import {
  accounts,
  caseStorage,
  Wanted,
  offences,
  teamSize,
  type Offence,
  type Bulletin,
} from "./wanted";
import { PatrolRoads, distance, facing, pursuitInput } from "./patrol";
import { advanceClock, skyState, cityLights } from "./daylight";
import { accessAction, type Authority } from "./access";
import { addresses } from "./navigation";
import { stations, address, places, local as venueLocal } from "./places";
import { atTable, takeSeat, type Dining } from "./dining";
import { interiors } from "./interiors";
import { atCounter, visit, range, type Venue } from "./places";
import RAPIER from "@dimforge/rapier3d-compat";
import { cornerLead } from "../../vehicles/chase";
import { playerImpact, limitInjuredStride, recoverySeconds, recoveryWeight } from "./recovery";
import { Balance, hitReaction } from "../../physics/balance";
import { landing, type Strike, type Planar } from "../../physics/impact";
import { stride } from "../../kalagun/cast/stride";
import {
  direction as travelDirection,
  localVelocity,
  travelIntent,
  strideRate,
} from "../../kalagun/cast/direction";
import {
  pairedMotion,
  takeoverPhase,
  advanceExchange,
  releaseAt,
  sharedDoor,
  entryTime,
} from "./takeover";
import { carTake, doorTravel, travelSeconds } from "./carTake";
import { encounters } from "./encounters";
import { contacts } from "./contact";
import { rideAlong } from "./passenger";
import { nextStop, routes, stops } from "./flow";
import { fare } from "./economy";
import { streets } from "./streets";
import type { Density } from "./flow";
import * as T from "three";
import {
  PhysicsWorld,
  characterFootOffset,
} from "../../../engine/physics/physics-world";
import {
  createVehiclePhysics,
  chassisHeight,
  chassisRotation,
  vehicleYaw,
  parked,
} from "../../vehicles/vehicle-physics";
import { freshCondition, applyImpact, impactZone } from "../../vehicles/vehicle-condition";
import {
  fromExport,
  type Surface,
  type VehicleSpec,
} from "../../vehicles/handling";
import { FixedStep } from "../../../engine/core/fixed-step";
import { disposeMeshScene } from "../../../engine/rendering/dispose-scene";
import { createLead } from "../../kalagun/cast/model";
import { perform } from "../../kalagun/cast/performance";
import { defaultWardrobe } from "../../characters/wardrobe-schema";
import { skyAndWater } from "../portside/world";
import { softwareRenderer } from "../estates/software";
import { batch, createStreet, cube, pole } from "../street";
import { elevation, westShore, networks } from "../roads";
import { blocksRoad, offset } from "../blocks";
import { creatorRig, platform } from "../models/creator";
import { sample, crossings } from "../trip";
import { inApron } from "../../../world/emergency";
import { DayNight } from "../../../engine/tyron/day-night";
import { lighting as kalagunLight } from "../../kalagun/light";
import { air as kalagunAir } from "../../kalagun/air";
import { loadPack } from "../../kalagun/geometry";
import { elevation as havenHeight, roadSurface } from "../../../world/kalagun";
import {
  newHaven,
  roadEight,
  stallAt,
  expressStop,
  westStop,
  havenStop,
  havenStops,
} from "./newHaven";
import { tide } from "../models/marine";

import { seatFade } from "./boarding";
import {
  polishedFloor,
  warmInterior,
  streetFinish,
  coachwork,
} from "./lighting";
import { grand, grandX, grandY, grandZ, guestY, passengerLift } from "./grand";
const up = new T.Vector3(0, 1, 0);
const down = { x: 0, y: -1, z: 0 };
// Optional QA start beside the driver's side at the office during the late shift.
function weekOnly(){return import.meta.env.DEV && new URLSearchParams(location.search).get("population")==="week"}
function neighbourhoodTrial(){
  return import.meta.env.DEV && new URLSearchParams(location.search).get("population")==="district";
}
function courtTrial(){return neighbourhoodTrial() && new URLSearchParams(location.search).get("start")==="court"}
function officeTrial() {
  if (!import.meta.env.DEV) return false;
  const query=new URLSearchParams(location.search);
  return query.get("population")==="week" && query.get("start")==="office";
}
const spawn = () => courtTrial() ? new T.Vector3(1054.2,elevation(1054.2,3977.7)+characterFootOffset+.3,3977.7) : officeTrial()
  ? new T.Vector3(1210.6, elevation(1210.6,4074.5)+characterFootOffset+.32,4074.5) :
  new T.Vector3(
    928.65,
    elevation(928, 4120) + characterFootOffset + 0.22,
    4120,
  );
const wrap = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
export type RadarPose = {
  x: number;
  z: number;
  heading: number;
  speed: number;
  market: boolean;
};
import {defaults, type Preferences} from "./preferences";
export type Controls = {
  liftStop?:number;
  prefs?: Preferences;
  steer?:number;
  rearView?:boolean;
  lastLook?:number;
  lead?: "charles" | "reggie";
  pin?: string;
  needsBearing?: boolean;
  route?: (id:string) => Guide | undefined;
  checkpoint?: (restore: boolean) => string;
  radar?: RadarPose;
  destination?: "kalagun" | "west";
  keys: Set<string> & { sampled?(): void };
  stick?: { right: number; forward: number };
  look: number;
  pitch: number;
  action: boolean;
  choice?: number;
  pinFood?: (v: Venue) => void;
  item?: "pick" | "drop" | "throw";
  passenger?: boolean;
  rearPassenger?: boolean;
  setMinute?: number;
  weather?: Forecast | "evening";
  audio?: StreetSound;
  volume?: number;
  horn?: boolean;
  surrender?: boolean;
  struggle?: {taps:number; held:boolean; assist:boolean; active:boolean; visible?:boolean};
  padLabel?:string;
  firstPerson?: boolean;
  tone?: (hz: number) => void;
  jump: boolean;
  reset: boolean;
  suite?: boolean;
  highGraphics?: boolean;
  density?: Density;
  paused: boolean;
};
export type Display = {
  liftAt?:number;
  stops?:string[];
  liftName?:string;
  ride?:boolean;
  panelHealth?:number;
  fuel?:number;
  status?:string;
  daily?: {health:number; energy:number; stamina:number; fuel:number; cash:number; job?:{to:string;pay:number}};
  direction?:string;
  market: boolean;
  device?: string;
  ranged?: boolean;
  chargeable?: boolean;
  aim?: number;
  spread?: number;
  combat?: string;
  breakFree?: {progress:number; seconds:number};
  traverse?: string;
  field?: string;
  yieldNear?: boolean;
  law: Bulletin;
  time: string;
  guide?: string;
  route?: Guide;
  heading?: number;
  mode: string;
  road: string;
  action: string;
  dialogue?: Dialogue;
  item?: string;
  passenger?: string;
  rearPassenger?: string;
  speed: string;
  hint: string;
  light: boolean;
  cars: [number, number][];
};

function solids(world: T.Scene, physics: PhysicsWorld) {
  const materials = new Map<number, Surface>();
  let legacyCount = 0;
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
  ) => physics.addBox({ x, y, z }, { x: w, y: h, z: d }, chassisRotation(yaw));
  // Use the original triangulation including cambers and corner fillets.
  world.updateMatrixWorld(true);
  const m = new T.Matrix4(),
    scale = new T.Vector3(),
    p = new T.Vector3(),
    q = new T.Quaternion();
  world.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    if (o.userData.ground) {
      const g = o.geometry as T.BufferGeometry;
      g.computeBoundingBox();
      const bounds = g.boundingBox!;
      if (bounds.min.x < 1720 && bounds.max.z > 2860 && bounds.min.z < 5100) {
        const tile = physics.addTerrain(
          new Float32Array(g.attributes.position!.array),
          new Uint32Array(g.index!.array),
        );
        materials.set(tile.collider(0).handle, o.userData.surface ?? "asphalt");
      }
    } else if (o.userData.creatorId && o.position.x < 1710) {
      o.userData.parkedPhysics = true;
    } else if (
      o instanceof T.InstancedMesh &&
      (o.geometry === cube || o.geometry === pole)
    ) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m);
        m.premultiply(o.matrixWorld);
        const spec: StreetBox | false | undefined = o.userData.streetBoxes?.[i];
        if (spec === false) continue;
        if (spec) {
          const { centre, yaw, size } = physicalBox(m, spec);
          if (centre.x <= 1710 && centre.z >= 2890 && centre.z <= 5070) {
            const body = box(centre.x, centre.y, centre.z, size.x, size.y, size.z, yaw);
            body.userData = spec;
          }
          continue;
        }
        m.decompose(p, q, scale);
        if (
          p.x > 1710 ||
          p.z < 2890 ||
          p.z > 5070 ||
          p.y - scale.y / 2 > elevation(p.x, p.z) + 1.1
        )
          continue;
        legacyCount++;
        // Legacy placements pending authored shapes.
        if (
          scale.y > 1.1 &&
          scale.y < 24 &&
          Math.min(scale.x, scale.z) < 2 &&
          Math.max(scale.x, scale.z) < 12
        )
          box(
            p.x,
            p.y,
            p.z,
            Math.max(0.09, scale.x),
            scale.y,
            Math.max(0.09, scale.z),
            new T.Euler().setFromQuaternion(q, "YXZ").y,
          );
      }
    }
  });
  if (import.meta.env?.DEV) console.info("West Island legacy collision candidates", legacyCount);
  const court = box(928, elevation(928, 4088) - 0.04, 4119, 61, 0.14, 35);
  materials.set(court.collider(0).handle, "asphalt");
  // Water remains outside the first walkable district. A low sea wall marks the edge.
  const wall = new T.Group(),
    b = batch(wall);
  world.add(wall);
  for (let i = 1; i < westShore.length; i++) {
    const [x, z] = westShore[i - 1]!,
      [u, v] = westShore[i]!;
    const { grade, length, yaw, height, centreY } = shoreBarrier([x,z], [u,v]);
    b.set((x + u) / 2, (z + v) / 2, yaw, false, grade);
    b.add(0, 0.22 - grade / 2, 0, 0.64, 1.51 + grade, length, "#a6937b");
    b.add(0, 1, 0, 0.71, 0.14, length + 0.03, "#f6d5a1");
    b.add(0, 1.89, 0, 0.09, 0.1, length, "#354147");
    b.add(0, 2.65, 0, 0.09, 0.1, length, "#354147");
    const count = Math.ceil(length / 2.5);
    for (let j = 0; j < count; j++)
      b.add(0, 1.87, length * (j / count - 0.5), 0.1, 1.66, 0.1, "#354147");
    box((x + u) / 2, centreY, (z + v) / 2, 0.65, height, length, yaw).userData =
      streetBox("masonry", 0.65, height, length);
  }
  for (const [x, z, yaw] of [
    [1640, 4052, 2.28],
    [897, 2940, 2.94],
    [613, 5020, -0.1],
  ] as const) {
    b.set(x, z, yaw);
    b.add(0, 1.3, 0, 0.16, 2.6, 0.16, "#354147");
    b.sign("WEST ISLAND   /   TURN BACK", 0, 2.1, 0, 6.5, 1.12, "#863e22");
  }
  b.finish();
  return materials;
}

export function play(
  canvas: HTMLCanvasElement,
  input: Controls,
  hud: (data: Display) => void,
) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const compact = innerWidth < 900 || matchMedia("(pointer:coarse)").matches;
  input.highGraphics ??= !compact;
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  const renderer = gl
    ? new T.WebGLRenderer({ canvas, context: gl })
    : softwareRenderer(canvas);
  const world = new T.Scene(),
    cam = new T.PerspectiveCamera(57, 1, 0.09, gl ? 680 : 185);
  world.background = new T.Color("#a6d5e5");
  const daylight = new DayNight(world, 15 / 24);
  const sun = daylight.directional;
  daylight.sky.scale.setScalar((cam.far * 0.96) / 120);
  sun.shadow.mapSize.setScalar(compact ? 1024 : 1536);
  if (renderer instanceof T.WebGLRenderer) {
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.shadowMap.type = T.PCFShadowMap;
  }

  // Keep the live street visible from upper rooms and balconies.
  const exterior = new T.Scene();
  world.add(exterior);
  const sky = gl ? skyAndWater(exterior, 630, false, false) : () => {};
  const street = createStreet(exterior, true);
  const streetName=streetIndex("west",networks,[...localLanes,...localLinks]);
  street.update(0, false, spawn());
  const wave = tide(exterior);
  const weather=climate();
  const effects=weatherFX(world,compact);
  const signalsFX=roadSignals(world);
  let lastHorn = -2;
  const physics = new PhysicsWorld(spawn());
  const boom = cameraBoom(physics,cam);
  const vault = new Traversal(physics);
  const debug = import.meta.env?.DEV ? collisionDebug(world, physics, vault) : undefined;
  const waterfront=beachFittings(exterior);
  const materials = solids(exterior, physics);
  const roadPaint=new Map<T.MeshLambertMaterial,T.Color>();
  exterior.traverse(o=>{
    if(o instanceof T.Mesh && o.userData.ground && o.userData.surface==="asphalt" && o.material instanceof T.MeshLambertMaterial)
      roadPaint.set(o.material,o.material.color.clone());
  });
  const compounds=compoundWorld(exterior,physics);
  compounds.update(spawn(),!!input.highGraphics);
  hotelBay(exterior,physics);
  expressStop(exterior, westStop, elevation(928, 4088), false);
  const rooms = interiors(exterior, physics);
  const locals = venueLife(world,!weekOnly()?neighbourhoodSites.food:undefined, (a,b,counter)=>canConverse(physics,a,b,counter));
  let venue: Venue | undefined;
  let storey=0;
  function floorGuide(p:Venue) {
    const q=venueLocal(p,foot()), level="Level "+storey;
    if (storey >= Math.round(p.h/3.3)) return "Roof access";
    if (q.z < coreZ(p)+hallDepth(p)) return level+" · "+(storey*100+1)+" / "+(storey*100+2)+(p.h>6.61?" · Lift and stairs":" · Stairs");
    const use=p.category==="Housing" || p.category==="Hospitality" ? roomType(p) : upperLayout(p,storey,q.x<0?-1:1);
    return use+" "+(storey*100+(q.x<0?1:2))+" · "+level;
  }
  let meal: Dining | undefined;
  function closeMeal(){
    if(!meal) return;
    meal.dispose();
    meal=undefined;
    boom.reset();
    nextHud=0;
  }
  const tableGuide = "Table 1 · left as you enter, beside the aisle chair";
  function foodReady(v?:Venue){
    return !!v?.sale && v.category==="Food" && life.wallet.basket.includes(v.sale[0]);
  }
  const vitals=newVitals();
  let nextInjury=0, nextCrash=0;
  let audioScan=0, nearbyMotor:Planar|undefined, nearbyPlant:Planar|undefined;
  function serviceFor(v:Venue){
    return quote(desk(v.kind,v.category),vitals,vehicles[0]!,"west");
  }
  function offer(v:Venue){
    const q=serviceFor(v);
    return deliveries.offer(v) ?? (q && (q.label+(q.price?" · ₦"+q.price:" · Check")));
  }
  function workshop(){
    if(!market||current||nearest||range(foot(),havenStops[3]!)>4)return;
    const car=vehicles.filter(v=>v.owner==="personal" && v.frame.position.z<1000)
      .sort((a,b)=>range(a.frame.position,havenStops[3]!)-range(b.frame.position,havenStops[3]!))[0];
    if(car)return {car,q:quote("Mobile repair",vitals,car,"kalagun")!};
  }
  function order(v:Venue){
    const parcel=deliveries.use(v,input.pinFood);
    if(parcel){
      if(parcel.startsWith("Envelope delivered"))input.audio?.interact("cash");
      nextHud=0;
      return parcel;
    }
    const q=serviceFor(v);
    if(q){
      if(wanted.level||custody.locked||fight.engaged)return "Come back when it’s safe";
      const car=vehicles[0]!;
      if(q.service==="Mobile repair" && (gear.emp.has(car)||Math.abs(car.motor.speed())>.4))return "Wait until your personal car is stopped and unlocked";
      const result=purchase(q,vitals,car,life.wallet.charge);
      if(result.minutes){
        observePilotVehicle();
        pilot?.advance(result.minutes);
        district?.sim.advance(result.minutes,{rain:weather.rain>.35});
        minute=(minute+result.minutes)%1440;
        refreshTraffic=0;
      }
      if(result.minutes||vitals.health===100)soreUntil=0;
      if(result.message.includes("₦"))input.audio?.interact("cash");
      nextHud=0;
      return result.message;
    }
    if(!v.sale)return visit(v);
    const result=life.wallet.order(...v.sale);
    if(result==="Not enough cash")return result;
    input.audio?.interact("cash");
    return v.category==="Food" ? result+" · "+tableGuide : result;
  }
  const seen = new Set<string>();
  const hotel = grand(world, physics),
    grandLift = passengerLift(hotel, physics);
  let lift=grandLift;
  function updateLifts(dt:number){
    let active=grandLift;
    let arrived=grandLift.update(dt,market?[]:district?.footprints().filter(b=>!b.vehicle));
    for(const service of rooms.services){
      const cab=service.lift;
      const done=cab.update(dt);
      if(done||cab.riding||cab.available())active=cab;
      arrived ||= done;
    }
    lift=active;
    return arrived;
  }
  const removeGrain = gl ? streetFinish(exterior) : undefined;
  const paintCar = coachwork();
  if (gl) warmInterior(hotel.root);
  canvas.dataset.graphics = gl ? "balanced" : "light";
  let grading = false,
    optics: ReturnType<typeof kalagunLight> | undefined;
  const floor = gl?.getExtension("EXT_color_buffer_float")
    ? polishedFloor()
    : undefined;
  if (floor) world.add(floor);
  function updateQuality() {
    if (
      !(renderer instanceof T.WebGLRenderer) ||
      (optics && grading === input.highGraphics)
    )
      return;
    optics?.dispose();
    grading = !!input.highGraphics;
    const resolution = grading ? 1536 : 1024;
    if (sun.shadow.mapSize.x !== resolution) {
      sun.shadow.mapSize.setScalar(resolution);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    optics = kalagunLight(world, renderer, cam, sun, grading ? 2 : 1, daylight);
    renderer.shadowMap.needsUpdate = true;
    canvas.dataset.graphics = grading ? "high" : "balanced";
  }
  let exposureStep = 0,
    sheltered = false;
  const present = () => {
    if (floor)
      floor.visible =
        grading && inHotel(cam.position) && cam.position.y < grandY + 6.6;
    if (optics) optics.render(exposureStep, sheltered, reduced);
    else renderer.render(world, cam);
  };
  const lamp = new T.PointLight(0xffdfaf, 0, 9, 1.6);
  world.add(lamp);
  const actor = input.lead ?? "charles";
  canvas.dataset.lead = actor;
  let landingBuffer = 0;
  const lead = createLead(actor, defaultWardrobe[actor], true),
    root = lead.root,
    animation = perform(root, 0, seatFade),
    driverTake = carTake(root),
    ik = contacts(root);
  vault.reggie = root.userData.assetId === "CHR-REGGIE-001";
  root.rotation.y = Math.PI;
  const showArms = armView(lead.body);
  const meeting = encounters(world, root,()=>input.audio?.interact("cash"));
  const phone = new Handset(root);
  const shuttle = new DanfoRide(root);
  world.add(root);
  root.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = true;
  });
  const parking: [number, number, number, string, number, number][] = [
    [2, 930.67, 4121, "#b5422a", Math.PI, elevation(928, 4088) + 0.03],
    [4, 940.73, 4121, "#16434a", Math.PI, elevation(928, 4088) + 0.03],
    [13, 917.27, 4121, "#e8b641", Math.PI, elevation(928, 4088) + 0.03],
  ];
  // Use the chauffeur's parking strips and junction clearances. Each car
  // retains its own position, wheel state and damage when the driver leaves.
  for (const [s, side, n, color] of [
    [89, 1, 5, "#25625f"],
    [145, -1, 3, "#40454e"],
    [325, 1, 1, "#e5e2ce"],
    [422, -1, 11, "#3576a5"],
    [565, 1, 4, "#d1aa70"],
    [633, -1, 2, "#ac4230"],
  ] as const) {
    const [x, z] = offset(s, side * 5.04);
    if (
      inApron(x, z, 4) ||
      blocksRoad(x, z, 4, true) ||
      crossings.some((t) => Math.abs(t - s) < 8)
    )
      continue;
    parking.push([
      n,
      x,
      z,
      color,
      sample(s).part.yaw + (side > 0 ? 0 : Math.PI),
      elevation(x, z) + 0.03,
    ]);
  }
  const originalParking = parking.length,
    ambulanceBays: number[] = [];
  // The service forecourts use the same Creator platforms as their guided counterparts.
  for (const p of stations)
    for (const sign of p.kind === "fire" ? [-1] : [-1, 1]) {
      const { x, z } = address(p, sign * p.w * 0.28, p.l / 2 + 4.25);
      if (p.kind === "hospital") ambulanceBays.push(parking.length);
      parking.push([
        p.kind === "fire" ? 12 : p.kind === "hospital" ? 11 : 2,
        x,
        z,
        p.kind === "hospital" ? "#fff5df" : p.accent,
        p.r + Math.PI,
        elevation(x, z) + 0.02,
      ]);
    }
  const postStart = parking.length;
  for (const { x, z, yaw } of lookoutSites)
    parking.push([2, x, z, "#174576", yaw, elevation(x, z) + 0.02]);
  function spawnVehicle(
    [n, x, z, paint, angle, ground]: (typeof parking)[number],
    owner: Authority,
    id: string,
    fleet: Fleet = "Patrol",
  ) {
    const model = platform(n).drive,
      data =
        fleet === "Tank"
          ? { ...model, dimensions: { ...model.dimensions, ...tankHull } }
          : model,
      profile = fromExport(data as VehicleSpec);
    if (fleet === "Tank") {
      profile.mass = 8400;
      profile.width = tankHull.width;
      profile.length = tankHull.length;
    }
    if (fleet === "SWAT") profile.mass *= 1.15;
    const at = {
      x,
      y: ground + chassisHeight + (owner === "traffic" ? 0 : 0.12),
      z,
    };
    const motor = createVehiclePhysics(
      physics.world,
      profile,
      at,
      angle,
      false,
      (x, z, handle) => {
        // Use the topmost actual triangle, including curved fillets and raised bridge decks.
        const surface =
          (handle !== undefined ? materials.get(handle) : undefined) ??
          ((z < 1000 ? roadSurface({ x, z }) : blocksRoad(x, z, 0.25))
            ? "asphalt"
            : "grass");
        const contact=surface==="grass" && parcelSurface({x,z}) ? "asphalt" : surface;
        return { surface:contact, wetness: contact==="grass"?weather.rain:weather.water };
      },
    );
    const rig = creatorRig(n, paint, !!gl, undefined, true),
      frame = new T.Group();
    if (gl) paintCar(rig.root);
    rig.root.rotation.y = Math.PI;
    // Passenger-compatible shells lift the liner to fit the seated skeleton.
    // Measure once in vehicle space so the beacon clears the finished roof.
    const roof =
      fleet === "Tank"
        ? 1.56 * hullScale
        : owner === "service"
          ? new T.Box3().setFromObject(rig.root, true).max.y
          : data.dimensions.height;
    if (fleet !== "Tank") frame.add(rig.root);
    world.add(frame);
    frame.name = id;
    frame.rotation.y = angle;
    frame.position.set(x, ground, z);
    let cannon: T.Group | undefined;
    if (owner === "service") {
      const trim = batch(frame);
      trim.set(0, 0, 0, false, 0);
      const { height, width, length } = data.dimensions;
      if (fleet === "Tank") {
        const base = new T.Group();
        base.scale.setScalar(hullScale);
        frame.add(base);
        const body = batch(base);
        body.set(0, 0, 0, false, 0);
        armor(body, fleet, roof, width, length);
        body.finish();
        cannon = turret(base);
      } else armor(trim, fleet, roof, width, length);
      const beaconZ = fleet === "Tank" ? 2.75 : -length * 0.14;
      const c = n === 11 ? "#097572" : n === 12 ? "#ffc53b" : "#f7eccc";
      for (const side of [-1, 1]) {
        if (fleet !== "Tank")
          trim.add(
            side * width * 0.5,
            height * 0.47,
            0,
            0.032,
            0.126,
            length * 0.72,
            c,
          );
        trim.add(
          side * 0.31,
          roof + 0.09,
          beaconZ,
          0.55,
          0.12,
          0.23,
          side === 1 ? "#d63725" : "#2479db",
        );
      }
      trim.add(0, roof, beaconZ, 1.2, 0.06, 0.26, "#233743");
      if (fleet !== "Tank")
        trim.sign(
          fleet === "SWAT"
            ? "SWAT"
            : n === 11
              ? "AMBULANCE"
              : n === 12
                ? "FIRE"
                : "POLICE",
          0,
          height * (fleet === "Jeep" ? 0.76 : 0.58),
          length * 0.5 + 0.02,
          width * 0.72,
          0.25,
          n === 11 ? "#097572" : paint,
        );
      trim.finish();
    }
    const wheels = rig.wheels.map((w) => ({
      ...w,
      base: w.mount.position.y,
      index: data.wheels.findIndex((a) => a.nodeName === w.wheel.name),
    }));
    const brakes = new T.Group();
    frame.add(brakes);
    for (const side of [-1, 1]) {
      const lamp = new T.Mesh(
        new T.BoxGeometry(0.31, 0.085, 0.04),
        new T.MeshBasicMaterial({ color: "#ff4a27" }),
      );
      lamp.position.set(
        side * profile.width * 0.355,
        data.dimensions.height * 0.46,
        profile.length * 0.5 + 0.015,
      );
      brakes.add(lamp);
    }
    const contact = new T.Mesh(
      new T.CircleGeometry(1, 24).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        color: "#211821",
        transparent: true,
        opacity: 0.39,
        depthWrite: false,
      }),
    );
    contact.scale.set(profile.width * 0.6, 1, profile.length * 0.56);
    contact.position.y = 0.045;
    frame.add(contact);
    const { width, height, length } = data.dimensions,
      half = Math.max(0.04, (height - 2 * chassisHeight) * 0.48);
    motor.body.collider(0).setSolverGroups(0x0004ffff);
    // Debris can land on the cabin. Preserve the calibrated suspension mass.
    physics.world.createCollider(
      RAPIER.ColliderDesc.cuboid(width * 0.41, half, length * 0.27)
        .setTranslation(0, chassisHeight + half, length * 0.035)
        .setMass(0)
        .setSolverGroups(0x0004ffff),
      motor.body,
    );
    return {
      motor,
      fleet,
      cannon,
      wrecked: false,
      id,
      owner,
      roof,
      taken: false,
      rig,
      wheels,
      frame,
      data,
      at,
      angle,
      brakes,
      fuel:1,
      condition: freshCondition(),
      door: 0,
    };
  }
  const vehicles = parking.map((row, i) =>
    spawnVehicle(
      row,
      i === 0 ? "personal" : i < originalParking ? "private" : "service",
      "WI-P" + i,
    ),
  );
  type LotCar = {
    bay?: (typeof allBays)[number];
    trip?: ReturnType<typeof homeDrive>;
    occupant?: ReturnType<typeof atWheel>;
    transfer?:{time:number;exit:boolean};
    owner?: Citizen;
    present?: boolean;
    initial: (typeof parking)[number];
    row: (typeof parking)[number];
    id: string;
    active?: (typeof vehicles)[number];
    shell?: T.Mesh;
    condition?: ReturnType<typeof freshCondition>;
    wrecked?: boolean;
  };
  const lotColors=["#cbd0d1","#414d5c","#1b3444","#933b35","#a89b80"];
  const lotCars: LotCar[]=allBays.filter(b=>b.occupied && !parking.some(row=>Math.hypot(row[1]-b.x,row[2]-b.z)<5.2)).map((b,i)=>{
    const row:(typeof parking)[number]=[[1,2,3,4,5][i%5]!,b.x,b.z,lotColors[Math.floor(i/5)%lotColors.length]!,b.yaw,b.kind==="hotel"?elevation(928,4088)+.035:elevation(b.x,b.z)-.13];
    return {id:"WI-Y-"+b.id,row,initial:[...row]};
  });
  for (const lodge of lodges) for(const [i,bay] of lodge.bays.entries()){
    if(!bay.occupied)continue;
    const row:(typeof parking)[number]=[1+i%5,bay.x,bay.z,lotColors[i%lotColors.length]!,bay.yaw,elevation(bay.x,bay.z)-.13];
    lotCars.push({id:bay.id,row,initial:[...row]});
  }
  const movingHomes = new Set<LotCar>();
  const pinnedCars=new Set<string>();
  const seatedResidents=new Set<string>();
  const occupiedDoors=new Set<ActiveCar>();
  let parkingMinute=-1;
  const lotShells=new T.Group();exterior.add(lotShells);
  let parkingFocus={x:Infinity,z:Infinity};
  function resetLotParking(){
    for (const c of movingHomes) {
      c.occupant?.dispose();
      c.occupant = undefined;
      c.transfer=undefined;
      c.trip = undefined;
    }
    movingHomes.clear();
    seatedResidents.clear();
    for(const c of lotCars){c.shell?.removeFromParent();c.shell=undefined;c.active=undefined;c.row=[...c.initial];c.present=undefined;c.condition=undefined;c.wrecked=undefined;}
    parkingFocus={x:Infinity,z:Infinity};
  }
  function streamParking(p:{x:number;z:number},force=false){
    const clock=district?.sim.state.time??minute
    if(!force&&Math.floor(clock)===parkingMinute&&Math.hypot(p.x-parkingFocus.x,p.z-parkingFocus.z)<9)return;
    parkingMinute=Math.floor(clock)
    pinnedCars.clear()
    parkingFocus={x:p.x,z:p.z};
    for(const c of lotCars){
      const at=c.active?.motor.body.translation()??{x:c.row[1],z:c.row[2]},d=Math.hypot(at.x-p.x,at.z-p.z);
      if (c.trip && c.owner) {
        pinnedCars.add(c.owner.id);
        continue;
      }
      if(c.active && d>113 && c.active!==current && !c.active.taken && c.active.motor.speed()<.35 && !gear.emp.has(c.active)){
        const v=c.active;
        c.row=[c.row[0],v.frame.position.x,v.frame.position.z,c.row[3],vehicleYaw(v.motor.body),v.frame.position.y];c.condition=v.condition;c.wrecked=v.wrecked;
        vehicles.splice(vehicles.indexOf(v),1);removeExtra(v);c.active=undefined;
      }
      if(c.owner){
        const phase = journey(c.owner, clock);
        const wanted = c.owner.mode !== "drive" || phase === "home";
        const inbound =
          phase === "return" || (phase === "home" && c.present === false);
        // Resolve the observed leg with the actual chassis. Offscreen
        // ownership changes remain available for distant neighbourhoods.
        if (
          c.bay?.kind === "property" &&
          c.owner.mode === "drive" &&
          d < 85 &&
          movingHomes.size < 6 &&
          !c.wrecked &&
          !c.active?.taken &&
          !c.active?.wrecked &&
          (inbound
            ? !c.present && !c.active
            : phase === "out" &&
              c.active &&
              c.active !== current &&
              distance(at, c.bay) < 1.2 &&
              c.active.motor.speed() < 0.3)
        ) {
          const road = homeRoad(c.bay, p);
          if (road) {
            const trip = homeDrive(road, inbound);
            const { first, startYaw } = trip;
            if (!inbound || openRoad(first)) {
              if (!c.active) {
                const v = spawnVehicle(
                  [c.row[0], first.x, first.z, c.row[3], startYaw, first.y],
                  "private",
                  c.id,
                );
                if (c.condition) v.condition = c.condition;
                c.active = v;
                vehicles.push(v);
              }
              c.shell?.removeFromParent();
              c.shell = undefined;
              c.present = true;
              c.trip = trip;
              c.occupant = atWheel(c.owner, c.active);
              seatedResidents.add(c.owner.id);
              c.transfer=inbound?undefined:{exit:false,time:0};
              movingHomes.add(c);
              pinnedCars.add(c.owner.id);
              continue;
            }
          }
        }
        // Delay offscreen transfers while observed, occupied, displaced or damaged.
        if(c.present===undefined||(!c.active&&!c.shell&&d>220&&!c.wrecked&&Math.hypot(c.row[1]-c.initial[1],c.row[2]-c.initial[2])<.6))c.present=wanted
        if(!c.present)continue
        pinnedCars.add(c.owner.id)
      }
      if(!c.active&&d<74){
        c.shell?.removeFromParent();c.shell=undefined;
        const v=spawnVehicle(c.row,"private",c.id);
        if(c.condition)v.condition=c.condition;
        if(c.wrecked)v.wrecked=true;
        c.active=v;vehicles.push(v);
      }else if(!c.active&&d<190&&!c.shell){
        const mesh=parkedShell(c.row[0],c.row[3]);delete mesh.userData.creatorId;
        mesh.position.set(c.row[1],c.row[5],c.row[2]);mesh.rotation.y=c.row[4]+Math.PI;mesh.castShadow=false;
        lotShells.add(mesh);c.shell=mesh;
      }else if(c.shell&&d>220){c.shell.removeFromParent();c.shell=undefined;}
    }
  }
  function driveHomes(dt: number, eye: Planar) {
    for (const c of movingHomes) {
      const v = c.active!,
        trip = c.trip!;
      const body = observeMotor(v);
      const interrupted =
        v === current || v.taken || v.wrecked || gear.emp.has(v);
      const far =
        distance(eye, body) > 140 &&
        (!trip.inbound || distance(eye, c.bay!) > 150);
      if(!interrupted&&!far&&c.transfer){
        const t=c.transfer;
        if(t.time===0){
          const at=v.frame.position.clone();
          at.y+=.94;
          const side=new T.Vector3(1.5,.94,0).applyQuaternion(v.frame.quaternion).add(v.frame.position);
          if(!doorClear(physics,at,side)||distance(eye,side)<.72 ||
             vehicles.some(other=>other!==v && distance(other.frame.position,side)<1.14)){
            orders.set(v,parked);
            if(t.exit)c.occupant?.update(dt);
            continue;
          }
        }
        t.time=Math.min(travelSeconds,t.time+dt);
        c.occupant?.update(dt,t);
        orders.set(v,parked);
        if(t.time<travelSeconds)continue;
        if(distance(eye,body)<12)input.audio?.board(false);
        if(!t.exit){c.transfer=undefined;continue;}
      }
      const command =
        interrupted || far || c.transfer
          ? undefined
          : trip.control(
              body,
              weather.water > 0.2,
              (q) =>
                vehicles.some(
                  (other) =>
                    other !== v && distance(other.frame.position, q) < 2.15,
                ) ||
                life.drivers.some(
                  (o) => o.enabled && distance(o, q) < o.half + 0.7,
                ) ||
                life.people.some(
                  (o) => o.enabled && o.aboard < 0 && distance(o, q) < 1.32,
                ) ||
                (!current && distance(q, eye) < 1.35),
            );
      if (command) {
        c.occupant?.update(dt);
        orders.set(v, command);
        continue;
      }
      if(trip.inbound&&!c.transfer&&!interrupted&&!far){
        c.transfer={exit:true,time:0};
        orders.set(v,parked);
        continue;
      }
      c.occupant?.dispose();
      if(c.owner)seatedResidents.delete(c.owner.id);
      c.transfer=undefined;
      c.occupant = undefined;
      c.trip = undefined;
      movingHomes.delete(c);
      if (interrupted) continue;
      if (far) {
        c.condition = v.condition;
        c.present = trip.inbound;
        if (nearest === v) nearest = undefined;
        vehicles.splice(vehicles.indexOf(v), 1);
        removeExtra(v);
        c.active = undefined;
        c.row = [...c.initial];
      } else {
        v.door = 0;
        orders.set(v, parked);
      }
    }
  }
  const balance = new Balance(physics, root);
  physics.primary.yieldToCars();
  const life = streets(exterior, physics, gl ? paintCar : undefined);
  const lighting = cityLights(world, life.props.pieces);
  const atmosphere = gl
    ? kalagunAir(world, daylight, compact ? 1 : 2, null)
    : undefined;
  let haven: ReturnType<typeof newHaven> | undefined,
    market = false,
    loading = false,
    ended = false;
  const still = new T.Vector3();
  let minute = 15 * 60;
  const trial = neighbourhoodTrial() || import.meta.env.DEV && new URLSearchParams(location.search).get("population")==="week";
  if (trial) minute = courtTrial()?722:officeTrial() ? 1020 : 7 * 60 + 9;
  const pilot = weekScene(exterior, minute, canvas);
  const district=!weekOnly()?neighbourScene(exterior,minute,canvas):undefined;
  const householdDemand=district?demand(district.directory.people):undefined;
  if(district){
    const reserved=new Set(["WI-H-987-4025-B0","WI-1200-4081-B0","WI-843-3891-B1","curb-Garden Boulevard-75--1"])
    for(const r of district.plan.residents)if(r.motor){reserved.add(r.motor.start.id);reserved.add(r.motor.end.id)}
    const vacant=allBays.filter(b=>!b.occupied&&!parking.some(row=>Math.hypot(row[1]-b.x,row[2]-b.z)<5.2))
    const owners=householdParking(vacant,district.directory.people,reserved)
    for(const b of vacant){
      const owner=owners.get(b.id)
      if(!owner)continue
      const row:(typeof parking)[number]=[1+owner.seed%5,b.x,b.z,lotColors[(owner.seed>>>6)%lotColors.length]!,b.yaw,elevation(b.x,b.z)-.13]
      lotCars.push({
        id: "WI-Y-" + b.id,
        row,
        initial: [...row],
        owner,
        bay: b,
      });
    }
  }
  const localPolice=district?responseScene(exterior,canvas):undefined;
  const physicalDrive=trial&&new URLSearchParams(location.search).get("motor")==="physical";
  const observeMotor=(v:ActiveCar)=>{
    const a=v.motor.body.translation();
    return {x:a.x,y:a.y-chassisHeight+.13,z:a.z,yaw:vehicleYaw(v.motor.body),speed:Math.abs(v.motor.speed())};
  };
  let refreshTraffic = 0;
  const solidsForPeople=bodySpace(physics.world,id=>id==="WI-PILOT-01"?pilotVehicle?.motor.body:undefined);
  const traffic: Traffic = {
    visible:(a,b,counter)=>canConverse(physics,a,b,counter),
    sweep(id,from,to,vehicle){
      const eye=current?.motor.body.translation()??physics.probe.translation();
      return Math.hypot(from.x-eye.x,from.z-eye.z)>85||!!solidsForPeople?.sweep(id,from,to,vehicle);
    },
    items: [],
    clear(a, b) {
      const ray = new T.Vector3(b.x - a.x, 0, b.z - a.z),
        length = ray.length();
      return (
        length < 0.001 ||
        physics.firstFixedHit(
          new T.Vector3(a.x, a.y + 0.8, a.z),
          ray.normalize(),
          length + 0.28,
        ) === undefined
      );
    },
  };
  function streetTraffic(delta: number) {
    if (market || delta > 0.35) {
      refreshTraffic = 0;
      return;
    }
    refreshTraffic -= delta;
    if (refreshTraffic > 0) return traffic;
    refreshTraffic = 0.12;
    const items = traffic.items;
    items.length = 0;
    const player = foot(),
      center = current?.motor.body.translation() ?? player;
    const near = (p: { x: number; z: number }) =>
      Math.abs(p.x - center.x) < 95 && Math.abs(p.z - center.z) < 95;
    if (!current && !life.wallet.ride)
      items.push({
        id: "Charles",
        x: player.x,
        y: player.y - characterFootOffset,
        z: player.z,
        radius: 0.41,
      });
    for (const p of life.people)
      if (p.enabled && p.aboard < 0 && near(p))
        items.push({
          id: "walk-" + p.id,
          x: p.x,
          z: p.z,
          y: elevation(p.x, p.z),
          radius: 0.36,
        });
    for (const d of life.drivers)
      if (d.enabled && !d.claimed && near(d)) {
        for (const offset of [-1, 0, 1])
          items.push({
            id: "traffic-" + d.id,
            x: d.x + d.dx * offset * (d.half - 0.95),
            z: d.z + d.dz * offset * (d.half - 0.95),
            y: elevation(d.x, d.z),
            radius: 1.04,
            vx: d.dx * d.speed,
            vz: d.dz * d.speed,
          });
      }
    for (const v of vehicles) {
      const q = v.motor.body.translation();
      if (!near(q)) continue;
      const vel = v.motor.body.linvel(),
        yaw = vehicleYaw(v.motor.body);
      const { width, length } = v.data.dimensions;
      for (const offset of [-1, 0, 1])
        items.push({
          id:
            v === pilotVehicle && v !== current && !v.taken
              ? "WI-PILOT-01"
              : v.id,
          x: q.x + (offset * Math.sin(yaw) * (length - width)) / 2,
          z: q.z + (offset * Math.cos(yaw) * (length - width)) / 2,
          y: q.y - chassisHeight,
          radius: width * 0.54,
          vx: vel.x,
          vz: vel.z,
        });
    }
    return traffic;
  }
  function advancePilot(dt:number) {
    if (!pilot) return;
    observePilotVehicle();
    const elapsed = (minute - (pilot.save().time % 1440) + 1440) % 1440;
    if (elapsed > 1e-7 && elapsed < 1440 - 1e-7) {
      let street = streetTraffic(elapsed);
      const eye=foot().copy(current?.motor.body.translation()??physics.probe.translation());
      if(street&&localPolice){
        localPolice.sim.step(dt,eye,wanted.level>0||custody.locked||!!current?.wrecked,
          {...street,items:[...street.items,...(district?.sim.obstacles()??[])],impact(id,x,z,speed){
            const v=vehicles.find(v=>v.id===id);if(!v)return;
            const body=v.motor.body, impulse=body.mass()*Math.min(6,speed*.36);
            body.applyImpulse({x:x*impulse,y:0,z:z*impulse},true);
            v.condition=applyImpact(v.condition,{zone:impactZone(-x,-z,vehicleYaw(body)),speed});
          }});
        const nearby=localPolice.footprints();
        if(nearby.length)street={...street,items:[...street.items,...nearby.map(p=>({...p,radius:p.vehicle?2.3:.37}))]};
      }
      if(street&&district)district.sample(elapsed,eye,street,weather.rain>.35,seatedResidents);
      pilot.advance(
        elapsed,
        street && district
          ? { ...street, items: [...street.items, ...district.sim.obstacles()] }
          : street,
          physicalDrive&&pilotVehicle&&pilotVehicle!==current?observeMotor(pilotVehicle):undefined,
      );
      const v = pilot.view();
      district?.sim.advance(
        elapsed,
        { rain: weather.rain > 0.35 },
        street && {
          ...street,
          items: [
            ...street.items,
            { ...v.person, id: "Emeka", radius: v.driving ? 2.2 : 0.36 },
          ],
        },
      );
    if(solidsForPeople){
      const v=pilot.view();
      const bodies=[...(district?.footprints()??[]),...(localPolice?.footprints()??[])];
      if(!v.driving||!pilotVehicle)bodies.push({...v.person,id:"WI-PILOT-01",vehicle:v.driving});
      solidsForPeople.update(street?bodies.filter(p=>Math.hypot(eye.x-p.x,eye.z-p.z)<65):[]);
      canvas.dataset.citizenBodies=JSON.stringify({active:solidsForPeople.count,blocked:solidsForPeople.contacts})
    }
    }
  }
  let conditions: "day" | "rain" | "evening" = "day";
  const density = () => input.density ?? "normal";
  life.reset(density());
  let deliveries=deliveryDesk(places,life.wallet);
  let nextShadow = 0;
  const keys = input.keys;
  let passenger: ReturnType<typeof rideAlong> | undefined;
  let rearPassenger: typeof passenger;
  // Grounded direction changes are handled by the contact-aware step solver.
  // Keep the independent impact/recovery reaction path.
  const momentum = stride((name) => {
    if (!/^(Stop|Turn[LR]|Bank[LR])$/.test(name)) animation.react(name);
  }, true);
  let soreUntil = 0, injuredOnRise = false;
  const control = { x: 0, z: 0, gaze: 0, aim: 0, hurt: 0 };
  let steering = false;
  const terrain = (x: number, z: number, y: number) => {
    const h = physics.firstFixedHit({ x, z, y: y + 0.32 }, down, 0.82);
    return h === undefined ? undefined : y + 0.32 - h;
  };
  const travel = { x: 0, z: 0, terrain };
  function stopTravel() {
    momentum.reset();
    steering = false;
    control.x = control.z = control.gaze = 0;
    travel.x = travel.z = walkSpeed = 0;
  }
  let boarding:
    | {
        time: number;
        start: T.Vector3;
        angle: number;
        exit?: T.Vector3;
        shared?: number;
      }
    | undefined;
  type ActiveCar = (typeof vehicles)[number];
  // Exactly one representation owns the sedan. Stream a normal private
  // vehicle into the fleet while parked, and observe it before each transition.
  let pilotVehicle: ActiveCar | undefined;
  let pilotDamage={condition:freshCondition(),wrecked:false};
  function observePilotVehicle() {
    const v=pilotVehicle;
    if(!v||!pilot)return;
    const q=v.motor.body.translation();
    pilot.observeCar({x:q.x,y:q.y-chassisHeight,z:q.z,yaw:vehicleYaw(v.motor.body)},v.taken||v===current,v.wrecked||gear.emp.has(v));
    pilotDamage={condition:v.condition,wrecked:v.wrecked};
  }
  function clearPilotVehicle(){
    const v=pilotVehicle;
    if(!v)return;
    if(nearest===v)nearest=undefined;
    const index=vehicles.indexOf(v);
    if(index>=0){vehicles.splice(index,1);removeExtra(v);}
    pilotVehicle=undefined;
  }
  function streamPilotVehicle(at:Planar) {
    if(!pilot)return;
    const state=pilot.view(),car=state.car;
    const dist=Math.hypot(at.x-car.x,at.z-car.z);
    if(pilotVehicle){
      if(physicalDrive&&state.driving&&!market&&dist<130)return;
      if(pilotVehicle!==current && (state.driving || (dist>115 && pilotVehicle.motor.speed()<.35 && !gear.emp.has(pilotVehicle))))clearPilotVehicle();
      return;
    }
    if((state.driving&&!physicalDrive) || dist>76 || market)return;
    const floor=state.displaced?car.y:car.y-.13;
    const v=spawnVehicle([2,car.x,car.z,"#cbd0d1",state.driving&&!state.chassis?car.yaw+Math.PI:car.yaw,floor],"private",pilot.carId);
    v.taken=!!state.displaced?.taken;
    v.wrecked=pilotDamage.wrecked;
    v.condition=pilotDamage.condition;
    vehicles.push(v);
    pilotVehicle=v;
  }
  let trafficCar: ReturnType<typeof life.stopped>;
  let displacement:
    | {
        v: ActiveCar;
        pair?: ReturnType<typeof pairedMotion>;
        interrupted?: boolean;
        ground?: number;
        person: NonNullable<ReturnType<typeof life.take>>;
        clip: ReturnType<typeof carTake>;
        time: number;
        exit: T.Vector3;
      }
    | undefined;
  const wanted = new Wanted(caseStorage());
  const patrols: {
    v: ActiveCar;
    lamps: T.Mesh[];
    crew: Crew;
    active: boolean;
    aim: Planar;
    seen: boolean;
    stuck: number;
    reverse: number;
    cooldown: number;
    pace?: number;
    tactic: Tactic;
    sweep?: Planar;
  }[] = [];
  // An officer just behind the player should not retract the camera
  // inside the lead on release. Keep all scenery and vehicles solid.
  const pursuing = (handle: number) => patrols.some(u => u.active &&
    u.crew.officers.some(a => a.mode === "foot" && a.motor.body.handle === handle));
  const orders = new Map<ActiveCar, typeof parked>();
  let roads: PatrolRoads | undefined,
    plan = 0,
    dispatch = 0;
  const clearView = (a: Planar, b: Planar) => {
    const eye = new T.Vector3(a.x, elevation(a.x, a.z) + 1.34, a.z);
    const ray = new T.Vector3(b.x, elevation(b.x, b.z) + 1.34, b.z).sub(eye);
    const length = ray.length();
    if (
      gear.mist.length &&
      gear.mist.some(
        (m) =>
          new T.Line3(eye, eye.clone().add(ray))
            .closestPointToPoint(m.p, true, new T.Vector3())
            .distanceTo(m.p) < 2.4,
      )
    )
      return false;
    return (
      length < 0.1 ||
      physics.firstFixedHit(eye, ray.normalize(), length) === undefined
    );
  };
  const fight = new Fight(life, impactActor, clearView, (a) =>
    report(
      "assault",
      undefined,
      a,
      { name: a.name, quality: 0.86 },
      String(a.id),
    ),
    (a) => elevation(a.x, a.z),
    cue => cue === "cloth" || cue === "land" ? input.audio?.interact(cue) : input.audio?.impact(cue),
  );
  const gear = new Arsenal(
    world,
    physics,
    fight,
    vehicles,
    (p) => (p ? fight.report(p) : report("pulse", undefined, foot())),
    (hz) => input.tone?.(hz),
  );
  const pulse = new TankPulse(world, physics.world, (hz) => input.tone?.(hz));
  type Unit = (typeof patrols)[number];
  const posts = vehicles.slice(postStart);
  const reserves = new Set<ActiveCar>();
  function beacons(v: ActiveCar) {
    return [-1, 1].map((side) => {
      const mesh = new T.Mesh(
        cube,
        new T.MeshBasicMaterial({
          color: side === 1 ? 0xff5038 : 0x55ccff,
          toneMapped: false,
        }),
      );
      mesh.scale.set(0.56, 0.135, 0.24);
      mesh.position.set(
        side * 0.31,
        v.roof + 0.09,
        v.cannon ? 2.75 : -v.data.dimensions.length * 0.14,
      );
      mesh.visible = false;
      v.frame.add(mesh);
      return mesh;
    });
  }
  function staff(v: ActiveCar) {
    const existing = patrols.find((u) => u.v === v);
    if (existing) return existing;
    const unit: Unit = {
      v,
      lamps: beacons(v),
      crew: new Crew(physics, world, v, Number(v.id.slice(4))),
      active: false,
      aim: v.frame.position,
      seen: false,
      stuck: 0,
      reverse: 0,
      cooldown: 0,
      pace: undefined,
      tactic: "Follow",
      sweep: undefined,
    };
    patrols.push(unit);
    return unit;
  }
  let serial = 0,
    nextBlock = 0;
  let block:
    | {
        at: Planar & { dx: number; dz: number };
        until: number;
        cars: ActiveCar[];
        lights: T.Mesh[];
      }
    | undefined;
  function releaseBlock() {
    for (const lamp of block?.lights ?? []) {
      lamp.removeFromParent();
      (lamp.material as T.Material).dispose();
    }
    block = undefined;
  }
  function reserve(kind: Fleet, x: number, z: number, yaw: number) {
    const n = kind === "Jeep" || kind === "Tank" ? 4 : kind === "SWAT" ? 5 : 2;
    const paint =
      kind === "Patrol" ? "#174576" : kind === "Jeep" ? "#23435b" : "#23303d";
    const v = spawnVehicle(
      [n, x, z, paint, yaw, elevation(x, z)],
      "service",
      "WI-R" + ++serial,
      kind,
    );
    vehicles.push(v);
    reserves.add(v);
    return v;
  }
  function removeExtra(v: ActiveCar) {
    v.motor.dispose();
    for(const o of v.brakes.children)if(o instanceof T.Mesh){o.geometry.dispose();(o.material as T.Material).dispose();}
    world.remove(v.frame);
    v.frame.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (
        o instanceof T.Mesh &&
        o.material instanceof T.MeshBasicMaterial &&
        o.material.map instanceof T.CanvasTexture
      ) {
        o.material.map.dispose();
        o.material.dispose();
        o.geometry.dispose();
      }
    });
  }
  function standDown(u: Unit) {
    u.active = u.seen = false;
    u.stuck = u.reverse = u.cooldown = 0;
    u.pace = undefined;
    u.sweep = undefined;
    u.lamps.forEach((l) => (l.visible = false));
  }
  function retire(u: Unit) {
    u.crew.dispose();
    for (const lamp of u.lamps) {
      lamp.removeFromParent();
      (lamp.material as T.Material).dispose();
    }
  }
  const openRoad = (p: Planar) =>
    !life.occupied(p) &&
    vehicles.every((v) => distance(v.frame.position, p) > 6);
  const medicalRoads = new PatrolRoads();
  const ambulances = ambulanceBays.map((i) => vehicles[i]!);
  let aid:
    | {
        at: Planar;
        v: ActiveCar;
        lamps: T.Mesh[];
        elapsed: number;
        wait: number;
        plan: number;
        aim: Planar;
        stuck: number;
        reverse: number;
      }
    | undefined;
  function endAid() {
    if (!aid) return;
    for (const lamp of aid.lamps) {
      lamp.removeFromParent();
      (lamp.material as T.Material).dispose();
    }
    aid = undefined;
  }
  function callMedic(at: Planar) {
    if (aid || market) return;
    const v = ambulances
      .filter((v) => !v.taken)
      .sort(
        (a, b) =>
          distance(a.frame.position, at) - distance(b.frame.position, at),
      )[0];
    if (!v) return;
    medicalRoads.route(at);
    if (distance(at, v.frame.position) > 175) {
      const start = medicalRoads.dispatch(at, openRoad, []);
      if (start)
        v.motor.parkAt(
          {
            x: start.x,
            z: start.z,
            y: elevation(start.x, start.z) + chassisHeight + 0.12,
          },
          start.yaw,
        );
    }
    aid = {
      v,
      at: { x: at.x, z: at.z },
      aim: at,
      elapsed: 0,
      wait: 0,
      plan: 0,
      stuck: 0,
      reverse: 0,
      lamps: beacons(v),
    };
  }
  function medicalStep(dt: number) {
    if (!aid) return;
    const a = aid,
      m = a.v.motor;
    if (a.v.taken || market || a.elapsed > 75 || a.wait > 15) {
      endAid();
      return;
    }
    a.elapsed += dt;
    a.lamps.forEach((l, i) => (l.visible = Math.floor(clock * 4) % 2 === i));
    const p = m.body.translation(),
      d = distance(p, a.at);
    if (d < 12) {
      a.wait += dt;
      orders.set(a.v, parked);
      return;
    }
    if ((a.plan -= dt) <= 0) {
      a.plan = 0.22;
      a.aim = medicalRoads.aim(
        p,
        a.at,
        m.speed(),
        d < 32 && clearView(p, a.at),
      );
    }
    a.stuck = m.speed() < 0.5 && a.reverse <= 0 ? a.stuck + dt : 0;
    if (a.stuck > 2) {
      a.reverse = 1;
      a.stuck = 0;
    }
    a.reverse = Math.max(0, a.reverse - dt);
    orders.set(
      a.v,
      pursuitInput(
        p,
        vehicleYaw(m.body),
        m.speed(),
        a.aim,
        d,
        m.speed(),
        a.reverse > 0,
      ),
    );
  }
  let scan = 0,
    fast = 0,
    interventions = 0;
  function observePost(v: ActiveCar, p: Planar) {
    return (
      v.fleet !== "Tank" &&
      !v.taken &&
      !gear.emp.has(v) &&
      observes(
        v.motor.body.translation(),
        vehicleYaw(v.motor.body),
        p,
        conditions ?? "day",
        skyState(minute).night > 0.35,
      ) &&
      clearView(v.motor.body.translation(), p)
    );
  }
  function watch(dt: number, at: Planar, speed: number) {
    if (market) return;
    scan -= dt;
    if (scan > 0) return;
    const interval = 0.2 - scan;
    scan = 0.2;
    // Each post has a physical service car. Load the crew as it enters
    // view, keeping the seat rigs off distant streets until dispatched.
    // Restore a vacant beat only once both ends of the move are outside
    // the draw radius and the vehicle is empty of on-foot interactions.
    if (!wanted.level && !aid)
      for (const v of [...posts, ...ambulances]) {
        if (
          !v.taken &&
          distance(v.at, at) > 210 &&
          distance(v.frame.position, at) > 210 &&
          distance(v.frame.position, v.at) > 8 &&
          v.motor.speed() < 0.15 &&
          !patrols.some((u) => u.v === v && (u.active || u.crew.parked)) &&
          openRoad(v.at)
        )
          v.motor.parkAt(v.at, v.angle);
      }
    for (const v of [...posts, ...reserves])
      if (v.fleet !== "Tank" && !v.taken && distance(v.frame.position, at) < 96)
        staff(v);
    for (let i = patrols.length - 1; i >= 0; i--) {
      const u = patrols[i]!;
      if (
        !u.active &&
        !u.crew.parked &&
        distance(u.v.frame.position, at) > 190
      ) {
        retire(u);
        patrols.splice(i, 1);
      }
    }
    // Retire only unseen, empty backup. Stolen service vehicles remain in play.
    for (const v of reserves) {
      if (
        v.taken ||
        distance(v.frame.position, at) < 205 ||
        block?.cars.includes(v) ||
        patrols.some((u) => u.v === v)
      )
        continue;
      reserves.delete(v);
      vehicles.splice(vehicles.indexOf(v), 1);
      removeExtra(v);
    }
    if (
      current &&
      !wanted.level &&
      !handover() &&
      speed > 21 &&
      patrols.some((u) => observePost(u.v, at))
    ) {
      fast += interval;
      if (fast > 0.55) {
        report("speeding", current, at);
        fast = 0;
      }
    } else fast = 0;
  }
  function report(
    kind: Offence,
    v: ActiveCar | undefined,
    at: Planar,
    source?: { name: string; quality: number },
    subject = "",
  ) {
    if(!market && !venue && kind!=="speeding" && kind!=="flee")
      life.notify(kind,at,clearView);
    const witnesses = accounts(
      life.people,
      at,
      skyState(minute).night > 0.35,
      conditions === "rain",
      clearView,
    );
    if(!market && !venue)rememberWitnesses(life.people,witnesses,kind);
    if (source && !witnesses.some((w) => w.name === source.name))
      witnesses.unshift(source);
    if (
      !market &&
      !venue &&
      !inHotel(at) &&
      [...posts, ...reserves].some((v) => observePost(v, at))
    )
      witnesses.unshift({ name: "Patrol sighting", quality: 0.85 });
    if (!wanted.report(kind, v?.id ?? "", at, minute, witnesses, subject))
      return false;
    plan = 0;
    say(offences[kind][0] + " reported");
    return true;
  }
  function incident(
    kind: "pedestrian" | "damage",
    id: number,
    speed: number,
    p: Planar,
  ) {
    if (!current || handover() || current.motor.speed() < 2) return;
    if (kind === "damage") report("damage", current, p);
    else {
      callMedic(p);
      const victim = life.people.find((a) => a.id === id);
      report(
        speed >= 9 ? "serious" : "collision",
        current,
        p,
        victim ? { name: victim.name, quality: 0.56 } : undefined,
        String(id),
      );
    }
  }
  function response(dt: number, at: Planar, speed: number) {
    orders.clear();
    medicalStep(dt);
    if (block) {
      const p = block.at;
      if (
        !current ||
        wanted.level < 4 ||
        wanted.custody ||
        clock >= block.until ||
        (at.x - p.x) * p.dx + (at.z - p.z) * p.dz > 10 ||
        block.cars.some((v) => v.taken || gear.emp.has(v))
      )
        releaseBlock();
      else
        block.lights.forEach(
          (lamp, i) => (lamp.visible = Math.floor(clock * 5) % 2 === i),
        );
    }
    const tank = block?.cars.find((v) => v.cannon);
    const range = tank ? distance(tank.frame.position, at) : Infinity;
    const intact = current && !current.wrecked;
    pulse.tick(
      dt,
      tank,
      current,
      !!(
        tank &&
        intact &&
        wanted.level === 6 &&
        !wanted.custody &&
        !handover() &&
        !input.surrender &&
        speed > 3 &&
        range > 9 &&
        range < 92 &&
        wanted.matches(current?.id ?? "", range) &&
        clearView(tank.frame.position, at)
      ),
    );
    if (intact && current?.wrecked) say("EMP strike · Vehicle destroyed");
    watch(dt, at, speed);
    const was = custody.booking;
    const held=custody.contest;
    const walking =
      !current &&
      !life.wallet.ride &&
      !handover() &&
      !vault.active &&
      !balance.active &&
      !lift.riding &&
      meeting.state === "none" &&
      !life.props.held;
    custody.tick(dt, patrols, vehicles, walking, !!input.surrender, clearView,
      input.struggle, fight.combo.evade>0 || keys.has(bindings.dodge)&&!fight.combo.last.has(bindings.dodge));
    if (custody.hold?.touchedDown(dt)) input.audio?.impact("tumble");
    const struggle=custody.hold?.stage==="Struggle";
    if(input.struggle){
      input.struggle.taps=0;
      if(input.struggle.active!==struggle){
        input.struggle.active=struggle;
        input.struggle.held=false;
        nextHud=0;
      }
    }
    if(held!==custody.contest){
      if(custody.contest){
        // Choose a side once, then preserve any orbit input while pinned.
        const side=wrap(custody.heading-yaw+1.20);
        const other=wrap(custody.heading-yaw-1.20);
        pinTurn=Math.abs(side)<=Math.abs(other)?side:other;
      }
      input.surrender=input.jump=false;
      // The touch stick unmounts during a tackle and may lose its pointerup.
      input.stick=undefined;
      // Preserve held directions across the pin and recovery. Discard all
      // queued interactions and strikes before returning control.
      for(const key of keys)if(!["KeyW","KeyA","KeyS","KeyD","ShiftLeft","ShiftRight"].includes(key))keys.delete(key);
      input.action=input.passenger=input.rearPassenger=false;
      input.item=undefined;
      fight.reset();
      stopTravel();
      nextHud=0;
    }
    if(custody.contest){
      input.surrender=false;
      input.jump=false;
      return;
    }
    if (custody.locked) {
      input.surrender = false;
      input.stick = undefined;
      keys.clear();
      input.jump = false;
      if(!was)nextHud=0;
      for (const u of patrols) standDown(u);
      return;
    }
    if (was) {
      minute = (minute + 30) % 1440;
      for (const u of patrols) {
        u.active = false;
        u.lamps.forEach((l) => (l.visible = false));
      }
    }
    const plate = current?.id ?? displacement?.v.id ?? "";
    if (!wanted.level && !patrols.some((u) => u.active)) {
      wanted.tick(dt, at, plate, speed, minute, Infinity, false, false);
      input.surrender = false;
      dispatch = plan = nextBlock = 0;
      return;
    }
    const goal = wanted.last;
    plan -= dt;
    dispatch -= dt;
    const targetCount =
      wanted.ready && !wanted.custody ? teamSize(wanted.level) : 0;
    if (!targetCount || !goal) {
      for (const u of patrols) standDown(u);
    } else if (plan <= 0) {
      roads ??= new PatrolRoads();
      roads.route(goal);
      const hidden = !!venue || lift.riding || inHotel(at);
      const candidates = patrols.filter(
        (u) => !u.v.taken && !gear.emp.has(u.v),
      );
      for (const u of candidates) {
        const p = u.v.motor.body.translation(),
          d = distance(p, at);
        u.seen = !hidden && wanted.matches(plate, d) && observePost(u.v, at);
      }
      const moving =
        current && !handover() ? current.motor.body.linvel() : undefined;
      if (
        !block &&
        clock >= nextBlock &&
        wanted.level >= 4 &&
        moving &&
        speed >= 5 &&
        candidates.some((u) => u.seen) &&
        reserves.size <= 8
      ) {
        nextBlock = clock + 1;
        const site = checkpoint(at, moving, wanted.level, openRoad);
        if (site) {
          const cars = site.row.map(({ kind, x, z, yaw }) =>
            reserve(kind, x, z, yaw),
          );
          const tank = cars.find((v) => v.fleet === "Tank");
          block = {
            at: site,
            cars,
            lights: tank ? beacons(tank) : [],
            until: clock + 23,
          };
          nextBlock = clock + 27;
          for (const v of cars)
            if (v !== tank) {
              const u = staff(v);
              u.active = true;
              candidates.push(u);
            }
          say(tank ? "Armoured roadblock ahead" : "Police roadblock ahead");
        }
      }
      // A matching sighting on a new street can relieve a distant tail car.
      // The rest of the team only knows the last position radioed in.
      const score = (u: Unit) =>
        distance(u.v.frame.position, u.seen ? at : goal) -
        (block?.cars.includes(u.v) ? 500 : 0) -
        (u.active ? 20 : 0) -
        (u.seen ? 120 : 0);
      candidates.sort((a, b) => score(a) - score(b));
      const deployed: Unit[] = [];
      for (const u of candidates) {
        if (deployed.length >= targetCount) break;
        const d = distance(u.v.frame.position, goal);
        if (!u.seen && d > (u.active ? 205 : 108)) continue;
        if (!u.active && dispatch > 0 && !u.seen) continue;
        if (!u.active) dispatch = 0.68;
        u.active = true;
        deployed.push(u);
      }
      for (const u of patrols) if (!deployed.includes(u)) standDown(u);
      if (
        deployed.length < targetCount &&
        dispatch <= 0 &&
        reserves.size < 10
      ) {
        dispatch = 0.85;
        const start = roads.dispatch(
          goal,
          (p) => distance(p, at) > 48 && openRoad(p),
          deployed.map((u) => u.v.frame.position),
        );
        if (start) {
          const { x, z, yaw } = start;
          const v = reserve(
            reinforcement(wanted.level, deployed.length),
            x,
            z,
            yaw,
          );
          const u = staff(v);
          u.active = true;
          u.seen = false;
          deployed.push(u);
        }
      }
      // Keep the rear contact slot available to the closest pursuing driver.
      deployed.sort(
        (a, b) =>
          Number(!!block?.cars.includes(a.v)) -
          Number(!!block?.cars.includes(b.v)),
      );
      const visual = deployed.some((u) => u.seen);
      for (const [slot, u] of deployed.entries()) {
        const m = u.v.motor,
          p = m.body.translation();
        u.tactic = "Follow";
        u.pace = undefined;
        if (block?.cars.includes(u.v)) continue;
        if (visual) u.sweep = undefined;
        const d = distance(p, goal);
        if (!visual && wanted.unseen > 2 && d < 23 && slot > 0 && !u.sweep)
          u.sweep = roads.search(goal, slot);
        if (u.sweep && (distance(p, u.sweep) < 9 || slot === 0))
          u.sweep = undefined;
        u.aim = u.sweep ?? roads.aim(p, u.seen ? at : goal, m.speed(), u.seen);
        if (u.seen && moving && speed > 2) {
          const drive = chasePlan(
            p,
            at,
            moving,
            wanted.level,
            slot,
            u.cooldown > 0,
          );
          if (distance(p, at) < 46 && clearView(p, drive.aim)) {
            u.aim = drive.aim;
            u.tactic = drive.tactic;
          }
          u.pace = drive.targetSpeed;
        }
      }
      plan = 0.14;
    }
    let nearestSeen = Infinity;
    for (const u of patrols) {
      if (!u.active || !goal || wanted.custody) continue;
      u.lamps.forEach(
        (lamp, i) => (lamp.visible = Math.floor(clock * 5) % 2 === i),
      );
      const m = u.v.motor,
        p = m.body.translation(),
        range = distance(p, at);
      if (u.seen) nearestSeen = Math.min(nearestSeen, range);
      const d = u.sweep
        ? distance(p, u.sweep)
        : u.seen
          ? range
          : distance(p, goal);
      if (block?.cars.includes(u.v)) continue;
      if (m.speed() < 0.55 && d > 12 && !u.reverse) u.stuck += dt;
      else u.stuck = 0;
      if (u.stuck > 1.65) {
        u.reverse = 1;
        u.stuck = 0;
      }
      u.reverse = Math.max(0, u.reverse - dt);
      u.cooldown = Math.max(0, u.cooldown - dt);
      if (u.crew.parked) continue;
      if (u.tactic === "Contact" && current && range < 5.5 && !u.cooldown) {
        physics.world.contactPair(
          m.body.collider(0),
          current.motor.body.collider(0),
          (manifold) => {
            if (manifold.numSolverContacts() > 0 && !u.cooldown) {
              interventions++;
              u.cooldown = 5.4 - wanted.level * 0.5;
              u.pace = Math.max(0, speed - 4);
              u.tactic = "Follow";
            }
          },
        );
      }
      orders.set(
        u.v,
        pursuitInput(
          p,
          vehicleYaw(m.body),
          m.speed(),
          u.aim,
          d,
          m.speed() - (u.seen ? speed : 0),
          u.reverse > 0,
          speed > 2 ? u.pace : undefined,
        ),
      );
    }
    const msg = wanted.tick(
      dt,
      at,
      plate,
      speed,
      minute,
      Math.min(nearestSeen, custody.sight),
      walking ||
        handover() ||
        balance.active ||
        !!life.wallet.ride ||
        lift.riding ||
        meeting.state !== "none",
      !!input.surrender,
    );
    input.surrender = false;
    if (wanted.custody) custody.bust();
    else if (msg) {
      say(msg);
      if (!wanted.level)
        for (const u of patrols) {
          u.active = u.seen = false;
          u.stuck = u.reverse = 0;
          u.lamps.forEach((l) => (l.visible = false));
        }
    }
    if (wanted.custody || custody.locked || custody.yielding) {
      input.jump = false;
      input.stick = undefined;
      keys.clear();
    }
  }

  const handover = () =>
    !!displacement ||
    !!rearPassenger?.busy ||
    !!passenger?.busy ||
    (!!boarding && boarding.time < travelSeconds);
  let current: (typeof vehicles)[number] | undefined,
    nearest = current as (typeof vehicles)[number] | undefined;
  let planner: ReturnType<typeof navigation> | undefined;
  input.route = id => {
    if (!id) return;
    planner ??= navigation((a,b,driving) => {
      const point = (p: {x:number;z:number}) =>
        new T.Vector3(p.x,elevation(p.x,p.z)+1,p.z);
      const start = point(a), delta = point(b).sub(start);
      const distance = delta.length();
      if (distance < 0.01) return true;
      return !physics.world.castShape(start,new T.Quaternion(),delta.normalize(),
        new RAPIER.Ball(driving ? 0.72 : 0.31),0,distance,true,
        RAPIER.QueryFilterFlags.ONLY_FIXED | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
    });
    return planner(current?.frame.position ?? foot(),id,!!current);
  };
  const simulation = new FixedStep();
  let zoomArm=4.15, rearAngle=0;
  let yaw = Math.PI,
    clock = 0,
    last = performance.now(),
    raf = 0,
    lastWarning="",
    nextHud = 0,
    walkSpeed = 0,
    alert = "",
    until = 0;
  const say = (message: string) => {
    alert = message;
    until = clock + 2;
    nextHud = 0;
  };
  const custody = new Custody(physics, { root, anim: animation }, wanted, (place, heading) => {
    const fine=life.wallet.payArrestFine();
    releaseBlock();
    for(const u of patrols) retire(u);
    patrols.length=0;
    orders.clear();
    dispatch=plan=nextBlock=0;
    reserves.clear();
    rearPassenger?.reset();
    passenger?.reset();
    passenger=rearPassenger=undefined;
    meeting.clear();
    greeting=undefined;
    locals.close();
    vault.reset();
    fight.reset();
    gear.choose(-1);
    balance.reset();
    soreUntil = 0;
    injuredOnRise = false;
    animation.reset();
    physics.primary.suspend(false);
    yaw=heading;
    input.look=0;
    input.pitch=0.045;
    recoil.setScalar(0);
    cameraTurn=cameraDip=fenceLift=0;
    shuttle.clear();
    reply=air=0;
    leave(place);
    say("Marine Police · ₦"+fine+" fine · ₦"+life.wallet.balance+" left");
  });
  const foot = () => new T.Vector3().copy(physics.probe.translation());
  const inspectResidents=()=>console.table(life.inspect(foot()));
  if(import.meta.env.DEV) canvas.addEventListener("inspect-citizens",inspectResidents);
  const feet = new FootfallClock();
  const sampleShoes = shoeContacts(root);
  let air = 0,
    lastGround = 0;
  const inHotel = ({ x, z }: { x: number; z: number }) =>
    (Math.abs(x - grandX) < 21 && z > grandZ - 13 && z < grandZ + 13) || (x>=grandX+21 && x<grandX+24.5 && z>grandZ-1.31 && z<grandZ+6.59);
  function ground(p: T.Vector3, indoors: boolean): Ground {
    if (venue) {
      const a = venueLocal(venue,p);
      if(!storey)return "tile";
      if(a.z < coreZ(venue)+hallDepth(venue))return "soft";
      return roomType(venue)==="Flat" || venue.category==="Hospitality" ? "board" : "tile";
    }
    if (!inHotel(p) || p.y>grandY+28.2) {
      if (indoors || rooms.covered(p) || (!market && beachShelter(p))) return "tile";
      return effects.puddleAt(p) ? "wet" : "stone";
    }
    if (Math.abs(p.x - grandX) < 1.84 && p.z < grandZ - 2.1) return "metal";
    if (p.y > grandY + 3)
      return Math.abs(p.z - grandZ) < 2 ? "soft" : "board";
    return "tile";
  }
  function leave(place: T.Vector3) {
    lastGround = clock;
    boom.reset();
    boarding = undefined;
    root.visible = true;
    if (current) {
      current.motor.rebalance(0);
      current.door = 0;
      current = undefined;
    }
    physics.primary.setSeated(false, place);
    world.add(root);
    root.scale.setScalar(1);
    root.rotation.set(0, yaw, 0);
    stopTravel();
    nextHud = 0;
  }
  let reply = 0,
    reach = false;
  function passengerAction(rear = false) {
    if (!current || handover()) return;
    if (current.motor.speed() > 0.22) return say("Stop for the passenger");
    const { frame, data, rig } = current;
    const row = rear ? rig.rear : undefined;
    if (rear && !row) return say("No rear passenger seat");
    const offset = row?.offset ?? 0;
    const rider = rear ? rearPassenger : passenger;
    const hinge = rig.doors.find(
      (d) => d.door.name === (rear ? "door_rear_right" : "door_front_right"),
    );
    if (!hinge) return say("No passenger door");
    const width = data.dimensions.width;
    // If the exact landing spot is occupied, try a short step along
    // the same doorway. Do not jump a wall or an uneven kerb.
    const landing = (dz: number) => {
      const point = frame.localToWorld(
        new T.Vector3(-width / 2 - 0.75, 1, 0.14 + offset + dz),
      );
      const hit = physics.firstFixedHit(point, down, 1.55);
      if (hit === undefined || hit < 0.65) return;
      point.y += 0.025 - hit;
      const probe = point.clone();
      probe.y += characterFootOffset;
      return { point, probe };
    };
    const first = landing(0);
    if (!first) return say("Pull up beside level ground");
    let spot = first;
    if (!physics.canPlaceCharacter(first.probe, physics.primary)) {
      if (!rider) return say("Passenger door blocked");
      const free = [-0.34, 0.34, -0.54, 0.54].map(landing).find((candidate) => {
        if (!candidate || Math.abs(candidate.point.y - first.point.y) > 0.13)
          return false;
        const step = candidate.probe.clone().sub(first.probe);
        const length = step.length();
        return (
          physics.firstFixedHit(first.probe, step.normalize(), length) ===
            undefined &&
          physics.canPlaceCharacter(candidate.probe, physics.primary)
        );
      });
      if (!free) return say("Passenger door blocked");
      spot = free;
    }
    const { point: at, probe } = spot;
    if (!doorClear(physics, frame.position.clone().setY(probe.y), probe))
      return say("Passenger door blocked");
    if (rider) {
      rider.drop(at);
      return say("Dropping off");
    }
    const person = life.waiting(frame, offset);
    if (!person)
      return say("Pull up with the passenger side beside someone waiting");
    const path = new T.Vector3(person.x, probe.y, person.z).sub(probe);
    if (
      path.length() > 0.1 &&
      physics.firstFixedHit(probe, path.clone().normalize(), path.length()) !==
        undefined
    )
      return say("Path blocked");
    if (!rig.cabin || (rear && !rig.cabin.back))
      return say("No passenger seat");
    const ride = rideAlong(
      life,
      person,
      frame,
      hinge.door,
      hinge.angle,
      width,
      offset,
      rig.cabin,
      (at) => {
        const probe = at.clone();
        probe.y += characterFootOffset;
        if (physics.canPlaceCharacter(probe,physics.primary) &&
            doorClear(physics, frame.position.clone().setY(probe.y),probe)) return true;
        say("Passenger exit blocked");
        return false;
      },
    );
    if (rear) rearPassenger = ride;
    else passenger = ride;
    say(person.name + " · Thanks for stopping!");
  }
  let greeting: ReturnType<typeof life.closest>;
  const nearExpress = () =>
    !current &&
    !life.wallet.ride &&
    range(foot(), market ? havenStop : westStop) < 3.25;
  const localCars = () =>
    vehicles
      .filter((v) => v !== current && v.frame.position.z < 1000)
      .map((v) => v.frame.position);
  function transfer(toMarket: boolean) {
    if (market === toMarket) return;
    if (
      life.wallet.ride ||
      lift.riding ||
      vault.active ||
      balance.active ||
      displacement ||
      handover() ||
      wanted.level ||
      custody.locked ||
      life.props.held ||
      meeting.state !== "none" ||
      passenger ||
      rearPassenger
    )
      return say("Finish the current activity before travelling");
    if (current && Math.abs(current.motor.speed()) > 0.5)
      return say("Stop the car to travel");
    if (toMarket && !haven) {
      loading = true;
      simulation.reset();
      canvas.dataset.travelling = "kalagun";
      say("Arriving at Road 8 market…");
      loadPack()
        .then((pack) => {
          if (ended) return;
          haven = newHaven(
            world,
            physics,
            pack,
            !!input.highGraphics,
            () => input.audio,
          );
          atmosphere?.refresh(haven.scene);
          physics.primary.useStairRamps();
          haven.scene.visible = false;
          input.destination = "kalagun";
        })
        .catch((error) => {
          console.error("New Haven", error);
          say("Could not open Kalagun · retry from the map");
        })
        .finally(() => {
          loading = false;
          delete canvas.dataset.travelling;
          last = performance.now();
        });
      return;
    }
    const bearing = toMarket ? Math.PI * -0.55 : Math.PI;
    if (toMarket && haven) {
      if (!vehicles.some((v) => v.id === "NH-01")) {
        const car = spawnVehicle(
          [4, 250, 382, "#1d786b", Math.PI, havenHeight(250, 382) + 0.04],
          "personal",
          "NH-01",
        );
        vehicles.push(car);
      }
      if (haven.load(roadEight, localCars())) atmosphere?.refresh(haven.scene);
    }
    if (current) {
      const x = toMarket ? 239 : 924,
        z = toMarket ? 393.6 : 4126;
      const y =
        (toMarket ? havenHeight : elevation)(x, z) + chassisHeight + 0.16;
      if (!current.motor.parkAt({ x, y, z }, bearing))
        return say("Arrival lane occupied · try on foot");
      current.frame.position.set(x, y - chassisHeight, z);
    }
    market = toMarket;
    if (haven) haven.scene.visible = market;
    yaw = bearing;
    keys.clear();
    input.stick = undefined;
    input.look = 0;
    input.pitch = 0.084;
    input.action = input.jump = false;
    greeting = undefined;
    reply = 0;
    fight.reset();
    if (!current) {
      leave(
        market
          ? new T.Vector3(
              roadEight.x,
              havenHeight(roadEight.x, roadEight.z) + characterFootOffset + 0.1,
              roadEight.z,
            )
          : spawn(),
      );
      animation.reset();
    }
    say(market ? "Kalagun · Road 8 market" : "West Island · Kalos Grand");
  }
  function interact() {
    greeting = undefined;
    // The purchase is already in the basket. Free the carrying hand
    // before opening the next door, paying a fare or greeting a neighbour.
    if(meeting.state==="carry")meeting.clear();
    const wallet = life.wallet;
    if (wallet.ride) {
      const to = wallet.request();
      return say("Stop requested · " + to?.name);
    }
    if (lift.riding || handover() || meeting.state !== "none") return;
    const beach=!market&&!current?beachOrder(foot(),minute):undefined;
    if(beach){
      if(!beach.price)return say(beach.product);
      const before=wallet.basket.length;
      const message=wallet.order(beach.product,beach.price);
      if(wallet.basket.length>before){
        reply=1.45;reach=true;input.audio?.interact("cash");
      }
      return say(message);
    }
    if (nearExpress()) {
      input.destination = market ? "west" : "kalagun";
      return;
    }
    if (market && !current && !nearest && haven) {
      const work=workshop();
      if(work){
        if(wanted.level||custody.locked||Math.abs(work.car.motor.speed())>.4||gear.emp.has(work.car))return say("Wait for a safe repair");
        const result=purchase(work.q,vitals,work.car,wallet.charge);
        if(result.message.includes("₦"))input.audio?.interact("cash");
        return say(result.message);
      }
      const sale = stallAt(foot());
      if (sale) {
        reply = 1.15;
        reach = true;
        stopTravel();
        if (wallet.balance >= sale[1]) input.audio?.interact("cash");
        return say(wallet.order(sale[0], sale[1]));
      }
      return say(
        haven.crowd.greet() ?? "Kalagun · Map & pause for West Island",
      );
    }
    const stop=input.liftStop; input.liftStop=undefined;
    if (!current && lift.board(stop)) {
      input.stick = undefined;
      stopTravel();
      nextHud = 0;
      return;
    }
    if(!current&&(hotel.windowControl.use()||rooms.windowControl?.use())){
      input.audio?.door(foot(),true,false);nextHud=0;return;
    }
    if(storey&&venue&&!current)return say(venue.name+" · "+floorGuide(venue));
    if (current) {
      const { motor } = current;
      if (passenger || rearPassenger)
        return say("Drop off your passenger first");
      if (motor.speed() > 0.65) return say("Stop before getting out");
      for (const offset of current.wrecked
        ? [-0.38, 0.12, -0.73, -1.45, 1.45, 2.65, -2.65]
        : [-0.38, 0.12, -0.73]) {
        const p = new T.Vector3(
          current.data.dimensions.width / 2 + 0.74,
          1,
          offset,
        )
          .applyAxisAngle(up, vehicleYaw(motor.body))
          .add(motor.body.translation());
        const t = physics.firstFixedHit(p, down, 3);
        if (t === undefined || t < 0.7) continue;
        const edge = physics.firstFixedHit(
          { x: p.x + 0.22, y: p.y, z: p.z + 0.22 },
          down,
          3,
        );
        if (edge === undefined || Math.abs(edge - t) > 0.2) continue;
        p.y += characterFootOffset + 0.036 - t;
        if (physics.canPlaceCharacter(p, physics.primary) &&
            doorClear(physics, new T.Vector3().copy(motor.body.translation()).setY(p.y), p)) {
          const outside = p.clone();
          outside.y -= characterFootOffset;
          boarding = {
            time: 0,
            start: current.frame.worldToLocal(outside),
            angle: 0,
            exit: p,
          };
          motor.rebalance(0);
          nextHud = 0;
          return;
        }
      }
      return say("Move to a clearer spot");
    }
    if (locals.dialogue) {
      locals.close();
      nextHud = 0;
      return;
    }
    if (venue && atTable(venue,foot())) {
      if(!foodReady(venue))return say("Order at the counter first");
      if(gear.item || fight.engaged || !physics.primary.isGrounded)
        return say("Stow equipment and stop beside the chair");
      const start=foot();
      start.y-=characterFootOffset;
      meal=takeSeat(venue,start,root.rotation.y,wallet.basket);
      if(meal){
        meal.chair=exterior.getObjectByName(venue.code)?.getObjectByName("Dining chair");
        world.add(meal.anchor);
        reply=0;
        fight.reset();
        stopTravel();
        nextHud=until=0;
      }
      return;
    }
    if (locals.available) {
      locals.begin(offer);
      const speaker = locals.speaker;
      if (speaker) yaw = facing(foot(), speaker);
      nextHud = 0;
      reply = 1.3;
      reach = false;
      return;
    }
    if (venue) {
      if (!atCounter(venue, foot()))
        return say("Approach the counter · " + venue.name);
      reply = 1.4;
      reach = true;
      yaw = venue.r;
      if (venue.kind === "police") {
        if (wanted.volunteer()) return custody.bust();
        const refund = life.wallet.collectBond();
        if (refund) return say("Bond returned · ₦" + refund);
        const recent = wanted.cases[0];
        return say(
          recent
            ? "Case #" + recent.id + " · " + recent.status
            : "Marine patrol · No reports on file",
        );
      }
      return say(order(venue));
    }
    if (!nearest && trafficCar) {
      const c = trafficCar,
        eye = foot(),
        delta = new T.Vector3(c.x - eye.x, 0, c.z - eye.z);
      const distance = delta.length();
      if (physics.firstFixedHit(eye, delta.normalize(), distance) !== undefined)
        return say("Move closer to the door");
      const width = platform(c.model).width;

      const exit = new T.Vector3(width * 0.5 + 1.82, 0, -0.35);
      const test = exit
        .clone()
        .applyAxisAngle(up, c.yaw + Math.PI)
        .add(new T.Vector3(c.x, eye.y, c.z));
      const floor = terrain(test.x, test.z, eye.y - characterFootOffset);
      if (
        floor === undefined ||
        Math.abs(floor - eye.y + characterFootOffset) > 0.25
      )
        return say("Driver needs level ground");
      test.y = floor + characterFootOffset + 0.045;
      if (
        !physics.canPlaceCharacter(test, physics.primary) ||
        physics.firstFixedHit(
          eye,
          test.clone().sub(eye).normalize(),
          test.distanceTo(eye),
        ) !== undefined
      )
        return say("Driver needs clear space");
      const person = life.take(c);
      if (!person) return;
      const v = spawnVehicle(
        [c.model, c.x, c.z, person.paint, c.yaw + Math.PI, person.road],
        "traffic",
        "WI-T" + c.id,
      );
      vehicles.push(v);
      v.taken = true;
      trafficCar = undefined;
      const driver = person.view.root;
      v.frame.add(driver);
      driver.visible = true;
      exit.y = floor - person.road;
      const hinge = v.rig.doors.find((o) => o.door.name === "door_front_left");
      const pair = hinge
        ? pairedMotion(root, driver, v.frame, hinge, exit)
        : undefined;
      displacement = { v, person, pair, clip: carTake(driver), exit, time: 0 };
      reply = 0;
      reach = false;
      stopTravel();
      input.stick = undefined;
      report("hijack", v, c, { name: person.driver.name, quality: 0.94 });
      life.horn(c);
      return say("Taking vehicle · Incident reported");
    }
    if (!nearest) {
      const shop = life.market(foot()),
        bay = life.atStop(foot());
      if (shop) {
        reply = 1.45;
        reach = true;
        yaw = Math.atan2(foot().x - shop.x, foot().z - shop.z);
        const before = wallet.basket.length;
        const message = life.buy(shop);
        const seller = life.seller(shop.id);
        if (wallet.basket.length > before && (!seller ||
          !meeting.start(seller, life.actorFor(seller), "purchase"))) input.audio?.interact("cash");
        return say(message);
      }
      if (bay) {
        const bus = life.bus(bay);
        if (!bus)
          return say("Wait for the yellow " + routes[bay.route]!.name + " bus");
        const rig=life.shuttle(bus.id);
        if(!rig?.cabin?.back) return say("Wait for the danfo to pull in");
        if (!wallet.board(bus)) return say("Fare · ₦" + fare);
        shuttle.begin(rig,root.position);
        physics.primary.setSeated(true,root.position);
        return say("Fare paid · ₦" + wallet.balance + " left");
      }
      const neighbour = life.closest(foot());
      if (neighbour) {
        yaw = Math.atan2(foot().x - neighbour.x, foot().z - neighbour.z);
        reply = 2.54;
        const actor = life.actorFor(neighbour);
        const delta = new T.Vector3(
          neighbour.x - foot().x,
          0,
          neighbour.z - foot().z,
        );
        const distance = delta.length();
        if (
          !neighbour.wary && !neighbour.brain.remaining && distance > 0.01 &&
          physics.firstFixedHit(foot(), delta.normalize(), distance) ===
            undefined
        ) {
          if (
            !meeting.start(neighbour, actor, "handshake") &&
            distance > 1.05 &&
            distance < 1.58 &&
            !neighbour.alarm &&
            !neighbour.anger
          )
            greeting = neighbour;
        }
        reach = false;
      }
      return say(neighbour ? life.greet(neighbour) : "Walk closer to a car");
    }
    const eye = foot(),
      delta = new T.Vector3().copy(nearest.motor.body.translation()).sub(eye);
    const range = delta.length();
    if (
      physics.firstFixedHit(eye, delta.normalize(), range - 0.45) !== undefined
    )
      return say("Move to the door");
    if (!nearest.rig.driverSeat) return say("No driver seat");
    const { motor, frame, data } = nearest;
    const start = frame.worldToLocal(root.position.clone());
    const door = frame.localToWorld(
      new T.Vector3(
        data.dimensions.width * 0.5 + 0.71,
        start.y + characterFootOffset,
        0.13,
      ),
    );
    const path = door.clone().sub(eye);
    if (
      path.length() > 0.12 &&
      !doorClear(physics, eye, door)
    )
      return say("Path to the door blocked");
    // Do not slide through the chassis from the passenger side.
    if (
      start.x < data.dimensions.width * 0.5 - 0.08 ||
      Math.abs(start.z) > data.dimensions.length * 0.5 + 0.12
    )
      return say("Move beside the driver's door");
    if (!nearest.taken && nearest.owner !== "personal") {
      const observed =
        nearest.owner === "service"
          ? report("service", nearest, eye, {
              name: "Fleet alarm",
              quality: 0.18,
            })
          : report("theft", nearest, eye);
      life.horn(eye);
      if (!observed) say("Vehicle taken");
      nearest.taken = true;
    }
    current = nearest;
    input.stick = undefined;
    boarding = {
      time: 0,
      start,
      angle: wrap(root.rotation.y - vehicleYaw(motor.body)),
    };
    physics.primary.setSeated(true, motor.body.translation());
    yaw = vehicleYaw(motor.body);
    frame.attach(root);
    nextHud = 0;
  }
  let chaseLag = 0;
  let pinTurn = 0, cameraDip = 0, fenceLift = 0,
    cameraTurn = 0;
  const recoil = new T.Vector3();
  function impactActor(strike: Strike) {
    if (current || life.wallet.ride || lift.riding || custody.locked) return;
    const { reaction: hit, serious } = playerImpact(strike);
    if(serious && clock>=nextInjury){
      wound(vitals,hit.strength);
      nextInjury=clock+1.5;
      if(vitals.health<25 && !market)callMedic(foot());
    }
    if (hit.strength >= 3.55) {
      injuredOnRise = serious;
      if (!balance.active) root.position.copy(foot()).y -= characterFootOffset;
      life.props.drop(root, false, true);
      meeting.clear();
      reply = 0;
      balance.hit(hit, new T.Vector3(travel.x, 0, travel.z));
      stopTravel();
      recoil.setScalar(0);
      physics.primary.suspend(true);
    } else if (!balance.active && hit.strength > 0.12) {
      if (serious) soreUntil = clock + recoverySeconds;
      if (hit.strength > 0.45)
        animation.react(hitReaction(hit,root.rotation.y));
      recoil.set(hit.x, 0, hit.z).multiplyScalar(hit.strength * 0.68);
    }
  }
  function consumeInput() {
    if(meal){
      if(input.action && meal.time>.5)closeMeal();
      input.action=input.horn=input.passenger=input.rearPassenger=input.jump=false;
      input.look=0;
      input.item=undefined;
      return;
    }
    nearest = undefined;
    const at = foot();
    let dist = 3.85;
    for (const v of vehicles) {
      if (v.fleet === "Tank" || v.wrecked || (v===pilotVehicle && pilot?.view().driving)) continue;
      const d = at.distanceTo(v.motor.body.translation());
      if (d < dist && v.motor.speed() < 0.7) {
        dist = d;
        nearest = v;
      }
    }
    trafficCar =
      !venue && !current && !displacement && !life.wallet.ride
        ? life.stopped(at)
        : undefined;
    if (trafficCar) nearest = undefined;
    if (vault.active || wanted.custody || custody.locked || custody.yielding) {
      input.item = undefined;
      input.horn = false;
      input.action = input.passenger = input.rearPassenger = false;
    }
    if (input.horn) {
      input.horn = false;
      if (current && !handover() && clock - lastHorn > 1.2) {
        lastHorn = clock;
        input.audio?.horn();
        life.horn(current.frame.position);
        say("Horn");
      }
    }
    if (balance.active)
      input.action = input.passenger = input.rearPassenger = false;
    if (input.rearPassenger) {
      input.rearPassenger = false;
      passengerAction(true);
    }
    if (input.passenger) {
      input.passenger = false;
      passengerAction();
    }
    if (input.item) {
      if (
        !balance.active &&
        !current &&
        !displacement &&
        !life.wallet.ride &&
        meeting.state === "none" &&
        !life.props.command(root, input.item)
      )
        say("Face a small item with space around it");
      input.item = undefined;
    }
    if (input.action) {
      input.action = false;
      if (life.props.held) say("Place the item first");
      else interact();
    }
    if(input.look)input.lastLook=performance.now();
    yaw += input.look;
    input.look = 0;
  }
  function step(dt: number) {
    clock += dt;
    exert(vitals,dt,current||life.wallet.ride?0:walkSpeed);
    minute = advanceClock(minute, dt);
    const beginPilot=panel?performance.now():0;
    advancePilot(dt);
    if(panel)cpu+=performance.now()-beginPilot;
    gear.shoulder=input.prefs?.shoulder?-1:1;
    consumeInput();
    if(meal){
      meal.time+=dt;
      if(meal.done && !custody.locked && !balance.active && venue)nourish(vitals);
      if(meal.done || custody.locked || balance.active || !venue)closeMeal();
    }
    const passengerBoarding = passenger?.state === "boarding";
    const rearBoarding = rearPassenger?.state === "boarding";
    if (rearPassenger?.update(dt)) {
      input.audio?.board(false);
      rearPassenger = undefined;
      say("Thanks for the lift, Charles!");
    }
    if (passenger?.update(dt)) {
      input.audio?.board(false);
      passenger = undefined;
      say("Thanks for the lift, Charles!");
    }
    if ((passengerBoarding && passenger?.state === "seated") ||
        (rearBoarding && rearPassenger?.state === "seated")) input.audio?.board(false);
    if (boarding) {
      const prior = boarding.time;
      if (boarding.shared !== undefined) {
        boarding.shared += dt;
        boarding.time = entryTime(boarding.shared, travelSeconds);
      } else boarding.time += dt;
      if (prior < travelSeconds && boarding.time >= travelSeconds) input.audio?.board(false);
      if (boarding.exit && boarding.time >= travelSeconds) {
        const seat = current!;
        const from = new T.Vector3().copy(seat.motor.body.translation()).setY(boarding.exit.y);
        if (seat.motor.speed() > 0.65 || !physics.canPlaceCharacter(boarding.exit,physics.primary) ||
            !doorClear(physics,from,boarding.exit)) {
          seat.motor.rebalance(1);
          boarding = undefined;
          say("Exit blocked · try again");
        } else {
          yaw = vehicleYaw(seat.motor.body) + boarding.angle;
          leave(boarding.exit);
        }
      } else {
        if (prior < travelSeconds && boarding.time >= travelSeconds)
          current?.motor.rebalance(1);
        if (boarding.time >= travelSeconds + 0.72) boarding = undefined;
      }
    }
    const wallet = life.wallet,
      bus = wallet.ride;
    reply = Math.max(0, reply - dt);
    if(bus){
      if(shuttle.busy)bus.dwell=Math.min(bus.dwell,3.88);
      if(shuttle.stepTime(dt))input.audio?.board(true);
    }
    const forward = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
    const strafe = Number(keys.has(bindings.right)) - Number(keys.has(bindings.left));
    let motion = { x: 0, z: 0, jump: input.jump && !current };
    // Accept a slightly early press on approach to landing, once.
    landingBuffer = Math.max(0, landingBuffer - dt);
    if (current || bus || meal || lift.riding || displacement || wanted.custody ||
        custody.locked || vault.active || meeting.state !== "none") landingBuffer = 0;
    else if (!physics.primary.isGrounded && motion.jump) landingBuffer = .135;
    else if (physics.primary.isGrounded && landingBuffer > 0) {
      motion.jump = true;
      landingBuffer = 0;
    }
    input.jump = false;
    if (updateLifts(dt)) {
      input.audio?.interact("switch");
      yaw = lift.heading;
      say(
        lift!==grandLift ? "Landing "+lift.index : hotel.car.position.y > 0
          ? names[Math.round(hotel.car.position.y/3.15)]!+" · Kalos Grand"
          : "Lobby · Grand Court ahead",
      );
    }
    const start = foot();
    let finishRoute = false;
    response(
      dt,
      bus ?? current?.motor.body.translation() ?? start,
      current?.motor.speed() ?? walkSpeed,
    );
    if (meal || lift.riding || displacement || wanted.custody) motion.jump = false;
    if (
      !meal &&
      !current &&
      !displacement &&
      !lift.riding &&
      !bus &&
      !balance.active &&
      !wanted.custody &&
      !custody.locked &&
      !custody.yielding
    ) {
      yaw +=
        (Number(keys.has("ArrowLeft")) - Number(keys.has("ArrowRight"))) *
        dt *
        2.15;
      const goal = travelIntent(
        strafe + (input.stick?.right ?? 0),
        forward + (input.stick?.forward ?? 0),
        yaw,
        keys.has("KeyC") || keys.has("AltLeft"),
        keys.has("ShiftLeft") || keys.has("ShiftRight"),
      );
      // Carry the first push into a real collision-checked stride even
      // when the player was tapping Break free with both hands off the stick.
      if (custody.launch && !gear.item && !keys.has("KeyC") && !keys.has("AltLeft")) {
        const length = Math.hypot(goal.x, goal.z);
        if (length < .01) {
          goal.x = -Math.sin(custody.heading) * 4.35;
          goal.z = -Math.cos(custody.heading) * 4.35;
        } else {
          goal.x *= 4.35 / length;
          goal.z *= 4.35 / length;
        }
      }
      // Walk the last half-step into reach. A movement command cancels the approach.
      if (greeting) {
        const dx = greeting.x - start.x,
          dz = greeting.z - start.z,
          distance = Math.hypot(dx, dz);
        if (
          goal.x ||
          goal.z ||
          motion.jump ||
          reply < 0.7 ||
          greeting.alarm ||
          balance.active ||
          !greeting.talk
        )
          greeting = undefined;
        else if (distance < 1.025) {
          if (walkSpeed < 0.31) {
            meeting.start(greeting, life.actorFor(greeting), "handshake");
            greeting = undefined;
          }
        } else {
          const speed = Math.min(1.35, (distance - 0.97) * 7);
          goal.x = (speed * dx) / distance;
          goal.z = (speed * dz) / distance;
        }
      }
      const duck=physics.primary.crouch(!life.props.held && !gear.item?.melee &&
        !vault.active && !motion.jump && meeting.state==="none" && keys.has("KeyC"));
      if(duck)motion.jump=false;
      const climbing =
        !life.props.held &&
        meeting.state === "none" &&
        vault.tick(
          dt,
          input.firstPerson || gear.aim>.5 ? yaw :
            Math.hypot(goal.x,goal.z)>.1 ? Math.atan2(-goal.x,-goal.z) : root.rotation.y,
          walkSpeed,
          motion.jump,
        );
      if (climbing) {
        motion.jump = false;
        finishRoute = !vault.active && vault.hint !== "Path blocked";
        if (vault.hint === "Path blocked") {
          stopTravel();
          start.copy(foot());
          goal.x = goal.z = 0;
        }
      }
      gear.tick(
        dt,
        keys,
        !climbing && !life.props.held && !greeting && meeting.state === "none",
        duck,
      );
      if(duck){
        const k=Math.min(1,1.44/Math.max(.001,Math.hypot(goal.x,goal.z)));
        goal.x*=k;
        goal.z*=k;
      }
      if (gear.item) {
        const scale = gear.item.speed * (1 - 0.39 * gear.aim);
        goal.x *= scale;
        goal.z *= scale;
      }

      if (
        !climbing &&
        !motion.jump &&
        !life.props.held &&
        !greeting &&
        meeting.state === "none" &&
        physics.primary.isGrounded
      ) {
        if (!gear.item || (gear.tool && gear.ready > 0.95))
          fight.tick(dt, keys, new T.Vector3(start.x, start.y - characterFootOffset, start.z), yaw, walkSpeed, goal, gear.tool);
        else if (
          gear.item &&
          !gear.tool &&
          (keys.has(bindings.dodge) || keys.has("KeyI") || fight.combo.move==="Push" || fight.combo.evade > 0)
        ) {
          fight.opponent = undefined;
          fight.tick(
            dt,
            new Set([...keys].filter((k) => k === bindings.dodge || k === bindings.left || k==="KeyI")),
            new T.Vector3(start.x,start.y-characterFootOffset,start.z),
            yaw,
            walkSpeed,
            goal,
          );
        } else if (fight.attention > 0 || fight.guard > 0.001) fight.reset();
      } else if (fight.attention > 0) fight.reset();
      const grounded = climbing || physics.primary.isGrounded || clock - lastGround < 0.09;
      const command = { ...goal, jump: motion.jump };
      limitInjuredStride(command, soreUntil - clock);
      const cap=paceLimit(vitals), effort=Math.hypot(command.x,command.z);
      if(!climbing && effort>cap){command.x*=cap/effort;command.z*=cap/effort;}
      const targeting = input.firstPerson || (gear.item && !gear.tool &&
        (gear.aim>.06 || keys.has("KeyZ") || keys.has("KeyJ") || gear.shot || gear.kick>.12));
      const fighting =
        fight.engaged ||
        fight.combo.evade > 0 ||
        fight.combo.move ||
        fight.combo.guard ||
        fight.combo.charge;
      steering =
        !climbing &&
        !targeting &&
        !fighting &&
        !greeting &&
        meeting.state === "none" &&
        (!reply || !!goal.x || !!goal.z);
      if (fight.strikeHeading !== undefined)
        root.rotation.y = fight.turnStrike(root.rotation.y, dt);
      if (steering) {
        const next = momentum.travel(dt, command, grounded, root.rotation.y);
        root.rotation.y = next.heading;
        motion = next.motion;
        control.gaze = next.lead;
        // Keep the support foot engaged while the new heading is still far off.
        const pivot = Math.abs(next.lead) >= 0.22;
        control.x = pivot ? 0 : command.x;
        control.z = pivot ? 0 : command.z;
      } else {
        motion = momentum.advance(dt, command, grounded);
      }
    } else {
      physics.primary.crouch(false);
      gear.tick(dt, keys, false);
      stopTravel();
      if (fight.attention > 0 || fight.guard > 0.001) fight.reset();
    }
    gear.moving=T.MathUtils.damp(gear.moving,T.MathUtils.smoothstep(walkSpeed,.06,.68),14,dt);
    gear.update(dt);
    if (gear.shot || gear.tool) {
      gear.fire(new T.Vector3(start.x, start.y - characterFootOffset, start.z),
        yaw, input.pitch, walkSpeed,!!input.firstPerson,root.rotation.y,root);
    }
    const parkingAt=current?.motor.body.translation() ?? start;
    if (!market) {
      streamParking(parkingAt);
      driveHomes(dt, parkingAt);
    }
    if(!market&&district)householdDemand?.(district.sim.state.time,life.drivers,pinnedCars);
    if(pilot)streamPilotVehicle(parkingAt);
    const guidance=physicalDrive?pilot?.guidance():undefined;
    if(guidance&&pilotVehicle&&pilotVehicle!==current&&!pilotVehicle.taken&&!market)
      orders.set(pilotVehicle,commuteInput(observeMotor(pilotVehicle),guidance));
    for (const v of vehicles) {
      if(v===current && v.owner==="personal" && !handover()){
        const before=v.fuel;
        v.fuel=afterDrive(before,v.motor.speed(),dt,v.condition.parts.fuelSystem);
        if(before>.15 && v.fuel<=.15)say("Low fuel · Visit a repair shop");
        if(before>0 && !v.fuel)say("Tank empty · Order fuel at a repair shop");
      }
      v.motor.prepare(
        dt,
        gear.emp.has(v) || v.wrecked
          ? parked
          : v === current && !handover() && !wanted.custody && !custody.locked
            ? {
                forward,
                // Soften full-lock keyboard inputs at speed. Retain low-speed
                // manoeuvrability and full control during handbrake turns.
                strafe: (keys.has("ShiftLeft") || keys.has("ShiftRight") || keys.has("KeyX")
                  ? 1 : 1 - .26*T.MathUtils.smoothstep(Math.abs(v.motor.speed()),10,27)) * Math.max(
                  -1,
                  Math.min(
                    1,
                    strafe + (input.steer??0) +
                      Number(keys.has("ArrowRight")) -
                      Number(keys.has("ArrowLeft")),
                  ),
                ),
                brake: keys.has(bindings.jumpBrake),
                handbrake:
                  keys.has("ShiftLeft") ||
                  keys.has("ShiftRight") ||
                  keys.has("KeyX"),
              }
            : (orders.get(v) ?? parked),
        v.condition,
        v.fuel,
      );
    }
    keys.sampled?.();
    const focus = bus ?? current?.motor.body.translation() ?? start;
    motion.x += recoil.x;
    motion.z += recoil.z;
    recoil.multiplyScalar(Math.exp(-dt * 6.5));
    if(district&&!market)dispatchDuties(district.sim.state.duties,life.drivers);
    life.step(
      dt,
      focus,
      current || bus ? undefined : start,
      [...vehicles.map((v, id) => {
        const { x, y, z } = v.motor.body.translation();
        const { width, length } = v.data.dimensions;
        const velocity = v.motor.body.linvel();
        return {
          x,
          z,
          id,
          y,
          mass: v.motor.body.mass(),
          spin: v.motor.body.angvel().y,
          onIncident: v === current ? incident : undefined,
          recoil(n: Planar, j: number, p: Planar) {
            v.motor.body.applyImpulseAtPoint(
              { x: -n.x * j, y: 0, z: -n.z * j },
              { x: p.x, y, z: p.z },
              true,
            );
          },
          radius: width / 2,
          halfLength: length / 2,
          yaw: vehicleYaw(v.motor.body),
          vx: velocity.x,
          vz: velocity.z,
        };
      }), ...(!market && localPolice?.sim.state.active?.chase ? streetCars(localPolice.sim.state.active.chase).filter(c=>Math.hypot(c.x-focus.x,c.z-focus.z)<65) : [])],
      density(),
      conditions,
      vault.active || custody.locked || current || bus || lift.riding
        ? undefined
        : { p: start, v: motion, hit: impactActor, down: balance.active },
      minute,
      market || !pilot ? [] : [...(district?.footprints()??[]),...(localPolice?.footprints().filter(b=>!b.vehicle)??[]), ...((v)=>v.driving&&pilotVehicle?[]:[{...v.person,vehicle:v.driving}])(pilot.view())]
        .filter(b=>Math.hypot(b.x-focus.x,b.z-focus.z)<65&&Math.abs(b.y-elevation(b.x,b.z))<1.4)
        .map(b=>({x:b.x,z:b.z,radius:b.vehicle?1.1:.38,halfLength:b.vehicle?2.4:undefined,yaw:b.yaw})),
    );
    if (balance.active) {
      balance.step(dt);
      physics.primary.move(
        balance.feet.clone().add(new T.Vector3(0, characterFootOffset, 0)),
      );
      if (!balance.active) {
        physics.primary.suspend(false);
        animation.reset();
        if (injuredOnRise) soreUntil = clock + recoverySeconds;
        injuredOnRise = false;
        const previousYaw = yaw;
        yaw = new T.Euler().setFromQuaternion(root.quaternion, "YXZ").y;
        cameraTurn = wrap(previousYaw - yaw);
        root.rotation.set(0, yaw, 0);
      }
    }
    if (bus) {
      physics.primary.setSeated(true, {
        x: bus.x,
        y: elevation(bus.x, bus.z) + 1,
        z: bus.z,
      });
      const next = wallet.missedStop();
      if (next)
        say("Pavement blocked · Trying " + next.name + " at no extra fare");
      const bay = wallet.requested;
      if(bay && shuttle.done && shuttle.exit){
        const p=shuttle.exit;
        if(wallet.alight(physics.canPlaceCharacter(p,physics.primary))){
          yaw=root.rotation.y;
          shuttle.clear();
          leave(p);
          say(bay.name + " · Mind the traffic");
        } else {
          // Keep the fare and try another clear landing at this stop.
          const rig=life.shuttle(bus.id);
          if(rig)shuttle.begin(rig,root.position);
        }
      } else if (bay && bus.stopId === bay.id && bus.dwell > 0 && bus.speed<=.25 && !shuttle.busy) {
        for (const offset of [1.7, -1.65, 3.7, -3.7]) {
          const q = routes[bay.route]!.pose(
            bay.s + offset,
            1,
            -bay.curb - 0.91,
          );
          const p = new T.Vector3(q.x, elevation(q.x, q.z) + 1, q.z);
          const h = physics.firstFixedHit(p, down, 1.8);
          if (h === undefined || h < 0.53) continue;
          p.y += characterFootOffset + 0.05 - h;
          const rig=life.shuttle(bus.id);
          if (rig && physics.canPlaceCharacter(p,physics.primary)) {
            shuttle.begin(rig,p.clone().add(new T.Vector3(0,-characterFootOffset,0)),p);
            break;
          }
        }
      }
    }
    if (custody.locked) motion = {x:0,z:0,jump:false};
    if (market && haven)
      haven.step(dt, [current?.frame.position ?? start, ...localCars()]);
    if (finishRoute) {
      // Share this tick's distance between the end of the route and the
      // normal collision sweep. Never add a second full stride at touchdown.
      const exit = foot().sub(start);
      const step = dt * (motion.x ** 2 + motion.z ** 2);
      if (step > 0) {
        const used = T.MathUtils.clamp((exit.x * motion.x + exit.z * motion.z) / step, 0, 1);
        motion.x *= 1 - used;
        motion.z *= 1 - used;
      }
    }
    physics.step(dt, motion);
    if (motion.jump && !bus) lastGround = -1;
    if (physics.primary.isGrounded) lastGround = clock;
    if (!current && !bus && !lift.riding && !balance.active && !custody.locked) {
      const p = foot();
      travel.x = (p.x - start.x) / dt;
      travel.z = (p.z - start.z) / dt;
      walkSpeed = Math.hypot(travel.x, travel.z);
      if (vault.route) {
        // Rapier is suspended. A slow pull-up must not brake the stride
        // underneath it. Follow held input and still allow a key-up to stop.
        const { dir, time, duration } = vault.route;
        const forward = Math.max(0, motion.x * dir.x + motion.z * dir.z);
        const weight = T.MathUtils.smoothstep(time / duration, .60, .82);
        walkSpeed = T.MathUtils.lerp(walkSpeed, forward, weight);
        travel.x = dir.x * walkSpeed;
        travel.z = dir.z * walkSpeed;
      } else {
        momentum.resolved(travel.x, travel.z, physics.primary.isGrounded);
      }
      if (
        physics.primary.landingSpeed > 6.35 &&
        physics.primary.landingSpeed < 8.2 &&
        walkSpeed > 3.5 &&
        !custody.locked &&
        !life.props.held &&
        vault.tick(dt, root.rotation.y, walkSpeed, false, false, true)
      ) {
        say("Landing roll");
      } else if (physics.primary.landingSpeed > 5.45) {
        const dir = new T.Vector3(travel.x, 0, travel.z);
        if (dir.length() < 0.1) dir.set(-Math.sin(yaw), 0, -Math.cos(yaw));
        const normal = physics.world.castRayAndGetNormal(
          new RAPIER.Ray(p, down),
          1.5,
          true,
          RAPIER.QueryFilterFlags.ONLY_FIXED,
        )?.normal;
        impactActor({
          ...dir.normalize(),
          contact: "fall",
          strength: landing(physics.primary.landingSpeed, normal?.y),
        });
      }
    }
    const walking =
      !current && !bus && !lift.riding && !balance.active && !custody.locked;
    if (walking && !physics.primary.isGrounded) air += dt;
    else {
      if (walking && air > 0.24) input.audio?.land(air);
      air = 0;
    }
    if (walking && physics.primary.isGrounded && walkSpeed > 0.3) {
      const gait = strideGait(walkSpeed);
      feet.advance(
        gait,
        dt,
        walkSpeed / (gait === "sprint" ? 4.35 : gait === "walk" ? 1.5 : 2.7),
        strideRate(walkSpeed, root.userData.assetId === "CHR-REGGIE-001", root.userData.cadenceTake) *
          (root.userData.cadenceTake === "HurtWalk" ? Math.min(1, walkSpeed / 0.85) : 1),
      );
    } else feet.stop(walking && physics.primary.isGrounded && steering);
    for (const v of vehicles) {
      const { motor, frame } = v;
      frame.quaternion.copy(motor.body.rotation());
      frame.position
        .set(0, -chassisHeight, 0)
        .applyQuaternion(frame.quaternion)
        .add(motor.body.translation());
      const impact = v.motor.impact();
      if (impact) {
        v.condition = applyImpact(v.condition, impact);
        if(v===current && impact.speed>=5 && clock>=nextCrash){
          nextCrash=clock+2;
          if(!market)life.notify("collision",frame.position,clearView);
          if(impact.speed>=10){
            wound(vitals,impact.speed*.55);
            if(!market && vitals.health<25)callMedic(frame.position);
          }
        }
      }
    }
    // Commit the handoff against the just-resolved chassis transform.
    if (displacement) {
      const d = displacement;
      const { v, person, clip, exit } = d;
      const exchange = advanceExchange(d, dt, travelSeconds, v.motor.speed(),
        balance.active, range(foot(), v.frame.position), (time) => {
          const at = v.frame.localToWorld(d.pair!.position(time));
          const ground = terrain(at.x, at.z, foot().y - characterFootOffset);
          if (ground !== undefined) {
            at.y = ground + characterFootOffset + 0.041;
            if (physics.canPlaceCharacter(at, physics.primary)) {
              physics.primary.move(at);
              d.ground = ground;
              const goal = vehicleYaw(v.motor.body) + 1.51 -
                0.66 * T.MathUtils.smoothstep(time, 2.23, 3.55);
              yaw += wrap(goal - yaw) * (1 - Math.exp(-dt * 5));
              return true;
            }
          }
          say("Path obstructed");
          return false;
        });
      if (exchange === "enter" || exchange === "release") {
        d.pair?.restore();
        clip.restore();
        const at = v.frame.localToWorld(exit.clone());
        life.release(
          person.driver,
          at,
          new T.Vector3(0, 0, 1).applyQuaternion(v.frame.quaternion),
        );
        person.driver.alarm = 0.9;
        person.driver.anger = 3;
        person.driver.line = "That's my car!";
        displacement = undefined;
        if (exchange === "enter") {
          nearest = v;
          trafficCar = undefined;
          interact();
          if (d.pair && boarding && current === v) boarding.shared = 0;
        }
        if (current !== v) {
          if (d.pair) v.door = 0.275;
          say("Vehicle stopped · Return to the door");
        }
      }
    }
  }
  const lastShadow = new T.Vector3(0, 0, 0);
  let cpu=0,previousFrame=0;
  const panel=import.meta.env.DEV&&district&&new URLSearchParams(location.search).has("inspect")?inspector(canvas,delta=>{
    if(!pilot||market||loading||current===pilotVehicle&&pilotVehicle||input.paused)return;
    observePilotVehicle();
    if(pilotVehicle)clearPilotVehicle();
    pilot.advance(delta);district.sim.advance(delta,{rain:weather.rain>.35});
    minute=pilot.view().time%1440;
    refreshTraffic=0;
  }):undefined;
  function frame(now: number) {
    cpu=0;
    raf = requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.12, (now - last) / 1000));
    last = now;
    if (input.paused || loading) {
      simulation.reset();
      return;
    }
    updateQuality();
    if (input.weather === "evening") {
      input.setMinute = 18 * 60;
      input.weather = "day";
    }
    advanceWeather(weather,dt,input.weather??"auto");
    minute = input.setMinute ?? minute;
    input.setMinute = undefined;
    const cycle = skyState(minute);
    conditions =
      weather.rain>.12
        ? "rain"
        : cycle.night > 0.22
          ? "evening"
          : "day";

    meal?.restore();
    if(input.reset || input.suite || input.destination)closeMeal();
    custody.restorePair();
    life.props.clearPose();
    shuttle.restore();
    phone.restore();
    meeting.restore();
    vault.layer.restore();
    gear.layer.restore();
    fight.restore();
    displacement?.pair?.restore();
    driverTake.restore();
    if(custody.locked) {input.destination=undefined; input.reset=input.suite=false;}
    if (input.destination && !input.reset && !input.suite) {
      const destination = input.destination;
      input.destination = undefined;
      transfer(destination === "kalagun");
      if (loading) return;
    }
    if (input.reset || input.suite) {
      input.destination = undefined;
      market = false;
      if (haven) haven.scene.visible = false;
      vault.reset();
      pulse.reset();
      gear.reset();
      fight.reset();
      greeting = undefined;
      balance.reset();
      soreUntil = 0;
      injuredOnRise = false;
      physics.primary.suspend(false);
      recoil.setScalar(0);
      cameraTurn = cameraDip = fenceLift = 0;
      meeting.clear();
      rearPassenger?.reset();
      passenger?.reset();
      rearPassenger = undefined;
      input.rearPassenger = false;
      passenger = undefined;
      input.passenger = false;
      stopTravel();
      for (const v of vehicles)
        for (const d of v.rig.doors) d.door.rotation.y = 0;
      displacement?.clip.restore();
      displacement = undefined;
      custody.reset();
      for (const u of patrols) retire(u);
      endAid();
      wanted.reset();
      wanted.reports = 0;
      dispatch = plan = 0;
      orders.clear();
      releaseBlock();
      serial = nextBlock = 0;
      reserves.clear();
      scan = fast = interventions = 0;
      patrols.length = 0;
      input.surrender = false;
      locals.reset();
      life.reset(density());
      deliveries=deliveryDesk(places,life.wallet);
      Object.assign(vitals,newVitals());
      nextCrash=nextInjury=audioScan=0;
      shuttle.clear();
      reply = 0;
      const suite = input.suite;
      input.suite = false;
      if(lift!==grandLift)lift.reset(0);
      lift=grandLift;
      lift.reset(suite ? guestY : 0);
      input.pitch = 0;
      input.look = 0;
      input.reset = false;
      keys.clear();
      leave(
        suite
          ? new T.Vector3(
              grandX + 8,
              grandY + guestY + characterFootOffset + 0.06,
              grandZ - 9.55,
            )
          : spawn(),
      );
      observePilotVehicle();
      clearPilotVehicle();
      for (const extra of vehicles.splice(parking.length)) removeExtra(extra);
      resetLotParking();
      compounds.update(spawn(),!!grading);
      root.rotation.y = yaw = Math.PI;
      animation.reset();
      input.stick = undefined;
      for (const v of vehicles) {
        v.motor.body.setTranslation(v.at, true);
        v.motor.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        v.motor.parkAt(v.at, v.angle);
        v.fuel=1;
        v.wrecked = false;
        v.condition = freshCondition();
        v.taken = false;
      }
      say(suite ? "Room 601 · Lift to your right" : "Kalos Grand");
    }
    let havenInside = false;
    if (market && haven) {
      const location = current?.frame.position ?? foot();
      if (haven.load(location, localCars())) atmosphere?.refresh(haven.scene);
      havenInside = haven.update(dt, location, travel, minute, !!current);
    }
    const building = rooms.update(
      current?.frame.position ?? foot(),
      dt,
      cycle.night,
      market||!pilot?[]:[...(district?.footprints()??[]).filter(v=>!v.vehicle),...(pilot.view().driving?[]:[pilot.view().person])],
    );
    venue = building.inside;
    const visitor = foot();
    storey=venue?Math.max(0,Math.floor((visitor.y-venue.floor+.06)/3.3)):0;
    locals.update(
      dt,
      visitor,
      storey?undefined:venue ?? building.near,
      !!venue || inHotel(visitor),
      minute,
      !meal && !keys.has("KeyJ") &&
        !keys.has("KeyZ") &&
        !current &&
        !lift.riding &&
        !life.wallet.ride &&
        !wanted.custody &&
        !custody.locked &&
        !custody.yielding &&
        !balance.active &&
        !vault.active &&
        !handover() &&
        meeting.state === "none",
      market,
    );
    if (input.choice !== undefined) {
      const n = input.choice;
      input.choice = undefined;
      locals.choose(
        n,
        order,
        input.pinFood,
      );
      nextHud = 0;
      reach = false;
      reply = 1.2;
    }
    if (venue && !seen.has(venue.code)) {
      seen.add(venue.code);
      say("Discovered · " + venue.name);
    }
    if(!market){const at=current?.motor.body.translation()??foot();compounds.update(at,!!grading);compounds.tickGate(at,dt,cycle.night>.33,life.drivers.filter(c=>c.enabled));}
    simulation.advance(dt, step);
    occupiedDoors.clear();
    for(const c of movingHomes)if(c.active&&c.transfer)occupiedDoors.add(c.active);
    signalsFX.begin(clock);
    for (const v of vehicles) {
      const { motor, rig } = v;
      if(v.frame.visible && v.fleet!=="Tank" && Math.hypot(v.frame.position.x-visitor.x,v.frame.position.z-visitor.z)<55){
        const {width,height,length}=v.data.dimensions;
        signalsFX.car(v.frame,width,height,length,-1,motor.telemetry.steer,
          motor.telemetry.gear<0&&Math.abs(motor.speed())>.08,v.condition.parts.engine,v.wrecked);
      }
      v.brakes.visible = !v.wrecked && motor.telemetry.braking > 200;
      for (const { mount, wheel, base, index } of v.wheels) {
        const w = motor.telemetry.wheels[index]!;
        mount.position.y = base + w.compression;
        mount.rotation.y = w.steer;
        wheel.rotation.x = w.spin;
      }
      v.door = Math.max(0, v.door - dt);
      const door = rig.doors.find((d) => d.door.name === "door_front_left");
      if (door && v !== current && v !== displacement?.v && !occupiedDoors.has(v))
        door.door.rotation.y =
          Math.sin((v.door / 0.55) * Math.PI) *
          T.MathUtils.degToRad(door.angle);
    }
    // Draw only the portion of the exit still in progress.
    if (displacement) {
      const d = displacement,
        { v, person, clip, exit } = d,
        { anim } = person.view;
      const duration = d.pair ? releaseAt : travelSeconds;
      const phase = takeoverPhase(d.time);
      clip.restore();
      const hinge = v.rig.doors.find((o) => o.door.name === "door_front_left");
      const t = d.time / duration;
      if (hinge && d.pair)
        hinge.door.rotation.y = T.MathUtils.degToRad(hinge.angle) * phase.open;
      anim.update(
        dt,
        0,
        true,
        t < 0.58 ? "Sit" : t < 0.78 ? "Reach" : undefined,
      );
      if (v.rig.driverSeat) {
        clip.apply(
          v.frame,
          v.rig.driverSeat,
          v.rig.driverSeat.hip,
          hinge?.door,
          d.pair ? travelSeconds * phase.source : d.time,
          true,
          exit,
          0,
          dt,
          true,
          0,
          false,
          !!d.pair,
        );
      }
      d.pair?.driverPose(d.time);
    }
    // Recompute the new seat pose in the same frame as the transfer.
    const progress = boarding ? boarding.time / travelSeconds : 1;
    const poseTime = travelSeconds * (boarding?.exit ? 1 - progress : progress);
    const takeTime = boarding?.time ?? travelSeconds;
    const cabinPose = current?.rig.driverSeat
      ? doorTravel(
          takeTime,
          !!boarding?.exit,
          true,
          current.rig.driverSeat.n === 9,
        )
      : undefined;
    if (current) {
      const hinge = current.rig.doors.find(
        (d) => d.door.name === "door_front_left",
      );
      const normal = cabinPose?.door ?? 0;
      if (hinge)
        hinge.door.rotation.y =
          T.MathUtils.degToRad(hinge.angle) *
          (boarding?.shared !== undefined
            ? sharedDoor(normal, progress)
            : normal);
    }
    if (!balance.active) {
      ik.reset();
      if (!lift.riding) ik.releasePlatform();
    }
    const bus = life.wallet.ride;
    canvas.dataset.handset="stowed";
    const callPhase=phone.step(dt,keys.has("KeyN"),!bus && !current && !meal && !balance.active &&
      !displacement && !gear.item && !fight.engaged && !input.firstPerson && !life.props.held &&
      !custody.locked && !custody.launch && !lift.riding && !vault.active && !locals.dialogue &&
      !greeting && !reply && meeting.state==="none" && walkSpeed<2.8 && physics.primary.isGrounded);
    if(meal){
      animation.update(dt,0,true);
      animation.layer(dt,undefined);
      meal.pose(root);
    } else if (bus) {
      yaw += wrap(bus.yaw + Math.PI - yaw) * (1 - Math.exp(-dt * 4.5));
      // The live route rig is refreshed in life.draw below.
      if(!shuttle.busy)root.position.set(bus.x,elevation(bus.x,bus.z)+.34,bus.z);
    } else if (current) {
      const a = vehicleYaw(current.motor.body);
      const handling = current.motor.telemetry;
      const lead = reduced || boarding ? 0 : cornerLead(handling);
      const follow = 9.8 - 4 * Math.min(1, Math.abs(handling.slip) * 2);
      const pref=input.prefs??defaults;
      if(pref.recenter && performance.now()-(input.lastLook??-Infinity)>pref.delay*100)
        yaw += wrap(a + lead - yaw) * (1 - Math.exp(-dt * follow*pref.follow/8));
      const { driverSeat: cabin, rim } = current.rig;
      const steer = current.motor.telemetry.wheels[0]?.steer ?? 0;
      if (rim) rim.rotation.z = -T.MathUtils.clamp(steer * 1.55, -0.68, 0.68);
      const hinge = current.rig.doors.find(
        (d) => d.door.name === "door_front_left",
      );
      if (cabinPose && cabin) {
        const exit = !!boarding?.exit;
        animation.update(
          dt,
          0,
          true,
          cabinPose.inside > 0.4 ? "Sit" : undefined,
        );
        animation.layer(
          dt,
          cabinPose.grip > 0.5 ? "Steer" : undefined,
          steer / 0.5,
        );
        driverTake.apply(
          current.frame,
          cabin,
          cabin.hip,
          hinge?.door,
          takeTime,
          exit,
          boarding?.start ?? new T.Vector3(),
          boarding?.angle ?? 0,
          dt,
          true,
          steer,
          keys.has("KeyS"),
          boarding?.shared !== undefined,
          rim,
        );
        root.userData.motion =
          takeTime >= travelSeconds ? "Sit" : exit ? "Exit" : "Enter";
      }
      stopTravel();
    } else if (balance.active) {
      root.userData.motion = balance.state;
    } else if (displacement?.pair && !displacement.interrupted) {
      const { pair, time, ground } = displacement;
      animation.update(dt, 0, true);
      animation.layer(dt, undefined);
      if (ground !== undefined) pair.playerPose(time, ground);
      root.userData.motion = "Hijack";
    } else {
      root.position.copy(foot());
      root.position.y -= characterFootOffset;
      root.rotation.x = root.rotation.z = 0;
      const speaker = locals.speaker;
      const free =
        !(speaker && walkSpeed < 0.2) &&
        steering &&
        !custody.locked &&
        !lift.riding &&
        !vault.active;
      if (!free && !vault.active && vault.cooldown <= 0 && fight.strikeHeading === undefined) {
        const targetYaw = custody.locked
          ? custody.heading
          : input.firstPerson ? yaw : speaker
            ? facing(root.position, speaker)
            : fight.opponent &&
                fight.attention > 0
              ? facing(root.position, fight.opponent)
              : yaw;
        root.rotation.y += wrap(targetYaw-root.rotation.y) *
          (input.firstPerson && !custody.locked ? 1 : 1-Math.exp(-dt*(gear.aim>.1 || gear.shot ? 22:14)));
      }
      control.aim = gear.aim;
      // Visual recovery only. Combat, props and low poses have priority.
      control.hurt = gear.item || gear.low || life.props.held || input.firstPerson
        ? 0 : recoveryWeight(soreUntil - clock);
      const exiting = vault.route && vault.route.time >= vault.route.duration * .80;
      const strideInput = exiting
        ? { ...travel, control: { x: travel.x, z: travel.z, gaze: 0, aim: 0 } }
        : free ? { ...travel, control } : fight.strikeHeading === undefined ? travel : undefined;
      animation.update(
        dt,
        walkSpeed,
        // A planned crossing owns vertical motion. Keep the gait underneath
        // it ready to resume instead of triggering an unrelated fall clip.
        vault.active || lift.riding || physics.primary.isGrounded || clock - lastGround < 0.125,
        reply > 0 && walkSpeed < 0.2 && meeting.state === "none"
          ? reach
            ? "Reach"
            : "Nod"
          : undefined,
        walkSpeed > 0.3 && physics.primary.isGrounded ? feet.phase : undefined,
        false,
        strideInput,
      );
      animation.layer(
        dt,
        callPhase!==undefined ? "Call" : reply > 0 && !reach && walkSpeed < 0.2 && meeting.state === "none"
          ? locals.dialogue || reply>0 && !reach && !venue
            ? "Converse"
            : "Wave"
          : undefined,
        callPhase,
      );
      if (lift.riding)
        ik.ground(() => lift.base + lift.platform.position.y + 0.038, lift.platform);
      else if (!root.userData.stance && physics.primary.isGrounded && walkSpeed < 0.19)
        ik.ground(terrain);
      else if (free && !root.userData.sourceRun && clock - lastGround < 0.125 && walkSpeed > 2.2)
        ik.ground(terrain, undefined, true);
      life.props.pose(root, dt);
    }
    custody.draw(dt, patrols, terrain);
    vault.draw(root);
    const target = (
      current?.frame.position ??
      (balance.active ? balance.feet : root.position)
    ).clone();
    const pinWeight = custody.groundedPair ? 1 - (custody.hold?.lift ?? 0) : 0;
    cameraDip = T.MathUtils.damp(cameraDip, balance.active ? .5 : .5 * pinWeight, 5, dt);
    canvas.dataset.balance = balance.state;
    const { x, z } = target;
    if (target.y < -3) input.reset = true;
    const inside = inHotel(target) && (root.position.y<grandY+28.25 || Math.abs(x-grandX)<2 && z<grandZ-2 && z>grandZ-6);
    sheltered = inside || !!venue || havenInside || (!market && beachShelter(target)) || rooms.covered(target);
    if(input.audio && clock>=audioScan){
      audioScan=clock+.2;
      nearbyMotor=nearbyPlant=undefined;
      let nearestEngine=28;
      if(!market)for(const car of life.drivers){
        if(!car.enabled||car.speed<1)continue;
        const d=distance(target,car);
        if(d<nearestEngine){nearestEngine=d;nearbyMotor=car;}
      }
      if(market)nearbyPlant=havenStops[3];
      else if(venue?.category==="Industry"||venue?.category==="Food")nearbyPlant=venue.door;
      else if(building.near?.category==="Industry")nearbyPlant=building.near.door;
    }
    input.audio?.streetField(target,yaw,weather.rain,nearbyMotor,nearbyPlant,sheltered);
    input.audio?.island(
      input.volume ?? 0.72,
      sheltered,
      cycle.night > 0.22,
      current && !boarding?.exit && poseTime >= travelSeconds
        ? current.motor.telemetry
        : undefined,
      bus?.speed,
      hotel.windowControl.openness || rooms.windowControl?.openness || 0,
    );
    exterior.visible =
      !market;
    if (!market) {waterfront.update(target);district?.render(dt,target);}
    if(!market)localPolice?.render(dt,target);
    if (!market) pilot?.render(dt, target, pilotVehicle);
    if (exterior.visible) street.update(0, false, target);
    const wet = weather.rain>.12;
    for(const [mat,dry] of roadPaint) mat.color.copy(dry).multiplyScalar(1-.32*weather.water);
    effects.update(dt,weather,target,sheltered,current,life.drivers,(x,z)=>{
      const p = {x,z};
      if (inHotel(p) || rooms.covered(p) || (!market && beachShelter(p))) return;
      return terrain(x,z,elevation(x,z));
    });
    canvas.dataset.weather=[weather.mode,weather.rain.toFixed(2),weather.water.toFixed(2),...effects.stats()].join(",");
    lighting.prepare(cycle,weather.rain);
    exposureStep = dt;
    const stepping = !!input.audio && walkSpeed > .3 && physics.primary.isGrounded &&
      !current && !bus && !meal && !lift.riding && !balance.active && !custody.locked &&
      !vault.active && !displacement && !boarding;
    sampleShoes(dt, stepping, (hit, point) => input.audio?.footstep(hit,ground(point,sheltered)), walkSpeed);
    daylight.setMinutes(minute, sheltered);
    daylight.sky.material.uniforms.rain!.value = weather.rain;
    daylight.positionLights(target, []);
    if (market) haven?.night(daylight.lanterns);
    if (wet) {
      sun.intensity *= 1-.45*weather.rain;
      daylight.hemisphere.intensity *= 1-.14*weather.rain;
    }
    if (!gl) daylight.fog.density = 0.009;
    const activity = exterior.visible
      ? life.draw(dt, target, !!grading, cam, conditions, lighting.car,(r,w,h,l,s)=>signalsFX.car(r,w,h,l,1,s,false,0,false))
      : undefined;
    if(bus){
      const rig=life.shuttle(bus.id);
      if(rig)shuttle.pose(dt,rig,animation);
    }
    meeting.update(
      dt,
      !current && !bus && !lift.riding && exterior.visible,
      walkSpeed > 0.32 || clock - lastGround > 0.17,
    );
    for (const v of vehicles)
      v.frame.visible =
        (market || exterior.visible) &&
        v.frame.position.distanceToSquared(target) < (gl ? 180 : 78) ** 2;
    if (
      renderer instanceof T.WebGLRenderer &&
      (handover() ||
        ((market || activity) && clock >= nextShadow) ||
        lastShadow.distanceToSquared(target) > 0.0025)
    ) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow.copy(target);
      nextShadow = clock + (grading ? 0.08 : 0.16);
    }
    const standing = !meal && !custody.yielding && !custody.locked && !balance.active && !bus && !current &&
      !displacement && !lift.riding && !vault.active;
    const first=!!input.firstPerson && standing && !locals.dialogue && meeting.state==="none";
    target.y += current ? 1.24 : T.MathUtils.lerp(1.29 - cameraDip, .65, pinWeight);

    const level=T.MathUtils.clamp(Math.round((root.position.y-grandY)/3.15),0,9);
    const high = level>0;
    const cabin = inside && Math.abs(x - grandX) < 1.84 && z < grandZ - 2.1 && z>grandZ-6;
    lamp.intensity = venue
      ? 9
      : building.near
        ? cycle.night * 33
        : inside
          ? cabin
            ? 4.4
            : high
              ? 7.4
              : 15.2
          : 0;
    lamp.position.set(
      cabin ? grandX : x,
      target.y + (venue ? 1.22 : cabin ? 0.94 : high ? 1.16 : 2.5),
      cabin ? grandZ - 3.5 : z,
    );
    if (building.near && !venue)
      lamp.position.set(
        building.near.door.x + Math.sin(building.near.r) * 1.55,
        building.near.floor + 2.51,
        building.near.door.z + Math.cos(building.near.r) * 1.55,
      );
    const shared = boarding?.shared;
    const orbit =
      shared !== undefined
        ? 1 - T.MathUtils.smoothstep(progress, 0.6, 1)
        : cabinPose && boarding
          ? T.MathUtils.smoothstep(poseTime, 0, 0.38) *
            (1 - T.MathUtils.smoothstep(poseTime, 1.71, 2.21))
          : 0;
    if (displacement?.pair && !displacement.interrupted) {
      const { v, time } = displacement;
      target.lerp(
        v.frame.localToWorld(new T.Vector3(1.1, 0.92, 0)),
        T.MathUtils.smoothstep(time, 0, 0.58),
      );
    }
    const approach =
      shared !== undefined
        ? 0
        : boarding
          ? 1 - T.MathUtils.smoothstep(poseTime, 0, 0.46)
          : 0;
    if (current && boarding) {
      const driver = current.frame.localToWorld(new T.Vector3(1.1, 0.92, 0));
      target.lerp(driver, orbit);

      const initial = current.frame.localToWorld(boarding.start.clone());
      initial.y += 1.29;
      target.lerp(initial, approach);
    }
    const moving =
      current && !boarding && !reduced ? current.motor.telemetry : undefined;
    const pace = T.MathUtils.smoothstep(moving?.speed ?? 0, 1, 34);
    chaseLag = T.MathUtils.damp(
      chaseLag,
      T.MathUtils.clamp((moving?.acceleration ?? 0) * 0.035, -0.3, 0.22),
      6,
      dt,
    );
    const pref=input.prefs??defaults;
    const run=current||inside||venue||pref.reduced?0:T.MathUtils.smoothstep(walkSpeed,1,4.35);
    const newFov = T.MathUtils.damp(
      cam.fov,
      first ? 74-gear.aim*18 : pref.fov + (pref.reduced?0:pace * 8) + run*5 - gear.aim * 9 + (fight.rivals.size>1?8:0),
      5,
      dt,
    );
    if (Math.abs(newFov - cam.fov) > 0.0001) {
      cam.fov = newFov;
      cam.updateProjectionMatrix();
    }
    const distCam =
      !current && !custody.locked && gear.aim > 0.01
        ? 4.15 - gear.aim * 2.04
          : custody.locked && !venue
            ? custody.groundedPair ? 4.12 : 5
            : bus
              ? 8.3
              : current
                ? 7.7 + pace * 0.55 + chaseLag - 4.25 * orbit - 3.55 * approach
                : cabin
                  ? 1.54
                  : inside || venue
                    ? 2.74
                    : displacement?.pair
                      ? 4.15 -
                        0.7 * T.MathUtils.smoothstep(displacement.time, 0, 0.72)
                      : 4.15;
    cameraTurn = T.MathUtils.damp(
      cameraTurn,
      custody.groundedPair
        ? pinTurn * pinWeight : locals.dialogue ? 0.41 : 0,
      custody.groundedPair ? 5.6 : locals.dialogue ? 5 : 4,
      dt,
    );
    const rear=current && (keys.has("Backquote") || input.rearView || (pref.reverse && current.motor.telemetry.gear<0 && !keys.has("KeyW")));
    rearAngle=T.MathUtils.damp(rearAngle,rear?Math.PI:0,12,dt);
    const cameraYaw =
      yaw + rearAngle +
      (shared !== undefined ? 0.85 : 1.27) * orbit +
      cameraTurn;
    const dir = new T.Vector3(
      Math.sin(cameraYaw),
      T.MathUtils.lerp(input.pitch, .39, pinWeight) +
        (bus?.speed !== undefined
          ? 0.31
          : current
            ? 0.25 - 0.12 * orbit - 0.13 * approach
            : displacement?.pair
              ? 0.12 +
                0.14 *
                  T.MathUtils.smoothstep(displacement.time, 0, 1.15) *
                  (1 -
                    T.MathUtils.smoothstep(displacement.time, 2.95, releaseAt))
              : 0.12),
      Math.cos(cameraYaw),
    ).normalize();
    if(standing && !locals.dialogue && !first){
      const line=sight(root.position,yaw,input.pitch,first,gear.aim,gear.drop,
        (a,b,d)=>physics.firstFixedHit(a,b,d)!==undefined,gear.shoulder);
      target.copy(line.eye);
      dir.copy(line.look).negate();
    }
    const desired=current ? distCam+Math.max(0,current.data.dimensions.length-4.6)*.5+(Math.min(pref.view,2)-1)*2.05*(1-orbit)*(1-approach) :
      inside||venue||bus||custody.locked||gear.aim>.01 ? distCam : distCam*pref.distance/100+run*.7;
    zoomArm=T.MathUtils.damp(zoomArm,desired,10,dt);
    // Keep the collision sweep clear of the obstacle during traversal.
    // Follow the runner below low bars and look down over a cleared fence.
    const route = vault.route;
    const phase = route ? route.time / route.duration : 0;
    fenceLift = route?.kind === "Fence climb"
      ? T.MathUtils.smoothstep(phase, .53, .86)
      : T.MathUtils.damp(fenceLift, 0, 6, dt);
    if (route?.kind === "Slide") {
      const low = T.MathUtils.smoothstep(phase, 0, .2) *
        (1 - T.MathUtils.smoothstep(phase, .86, 1));
      target.y -= .76 * low;
      dir.y *= 1 - low;
      dir.normalize();
    } else if (fenceLift > .001 && !first && !current && !bus) {
      target.y += .23 * fenceLift;
      dir.y += .9 * fenceLift;
      dir.normalize();
    }
    const distanceToEye = first ? 0 : boom.reach(target, dir, zoomArm, dt,
      !!(custody.locked || bus || balance.active || displacement),current?.motor.body,
      !current && wanted.level > 0 ? pursuing : undefined);
    cam.position.copy(target).addScaledVector(dir,distanceToEye);
    if (cabin && (lift.riding || z < grandZ - 2.92)) {
      cam.position.x = T.MathUtils.clamp(
        cam.position.x,
        grandX - 1.5,
        grandX + 1.5,
      );
      cam.position.y = Math.min(
        cam.position.y,
        grandY + hotel.car.position.y + 2.48,
      );
      cam.position.z = T.MathUtils.clamp(
        cam.position.z,
        grandZ - 5.42,
        grandZ - 2.33,
      );
    }
    // Keep the view clear when backing against the rear of the cabin.
    root.visible =
      current !== undefined || cam.position.distanceToSquared(target) > 0.48;
    if (!root.visible) {
      cam.position.copy(target);
      cam.position.y += 0.24;
      target.copy(cam.position).sub(dir);
    }
    if (cameraDip > 0.01) {
      const h = terrain(cam.position.x, cam.position.z, target.y - 0.65);
      if (h !== undefined) cam.position.y = Math.max(cam.position.y, h + 0.32);
    }
    showArms(first);
    if(first){
      root.visible=true;
      const {eye,look}=sight(root.position,yaw,input.pitch,true,gear.aim,gear.drop,
        (a,b,d)=>physics.firstFixedHit(a,b,d)!==undefined,gear.shoulder);
      cam.position.copy(eye);
      target.copy(eye).add(look);
    }
    if(meal){
      const t=meal.time, end=meal.times.duration;
      const w=T.MathUtils.smoothstep(t,0,.84)*(1-T.MathUtils.smoothstep(t,end-.8,end));
      const cafe=meal.kind==="Cafe";
      const centre=meal.anchor.localToWorld(new T.Vector3(cafe ? .48:0,cafe?1.17:1.02,-.22));
      cam.position.lerp(meal.anchor.localToWorld(new T.Vector3(1.73,cafe?1.59:1.46,-1.32)),w);
      target.lerp(centre,w);
      root.visible=true;
    }
    // Anchor cabin views to the same seat transform used by the boarding animation.
    if(current && !handover() && pref.view>=3 && !rear && current.rig.driverSeat){
      const dims=current.data.dimensions,driver=pref.view===4;
      const seat=current.rig.driverSeat.hip;
      const point=driver?new T.Vector3(seat.x,Math.min(dims.height-.18,seat.y+.69),seat.z-.13):
        new T.Vector3(0,dims.height*.83,-dims.length*.30);
      cam.position.copy(current.frame.localToWorld(point));
      target.copy(cam.position).sub(new T.Vector3(Math.sin(yaw),input.pitch-.02,Math.cos(yaw)));
      root.visible=!driver;
    }
    cam.lookAt(target);
    if(!market)district?.camera(cam);
    canvas.dataset.meal=meal?.label??"";
    canvas.dataset.view=first?"first":"third";
    canvas.dataset.energy=String(gear.energy);
    canvas.dataset.crouch=String(gear.low);
    canvas.dataset.traversal=vault.label??"";
    const drawGear = () => gear.draw(dt, root, cam, standing, walkSpeed,travel,first,physics.primary.isGrounded);
    if (
      standing &&
      (gear.tool || fight.combo.evade > 0 || fight.combo.move==="Push") &&
      fight.guard > 0.002
    )
      fight.draw(root, drawGear);
    else {
      if (standing && !gear.item && callPhase===undefined) fight.draw(root);
      if(callPhase===undefined) drawGear();
      else {
        gear.draw(dt,root,cam,false,walkSpeed);
        phone.draw();
      }
    }
    canvas.dataset.handset=phone.prop.visible?"held":"stowed";
    const aspect =
      Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight);
    const w = Math.max(
      1,
      Math.floor(
        Math.min(
          gl ? (grading ? (compact ? 1280 : 1520) : 960) : 520,
          aspect * (gl ? 1000 : 720),
          canvas.clientWidth * (gl ? Math.min(devicePixelRatio, 1.45) : 1),
        ),
      ),
    );
    const h = Math.max(1, Math.floor(w / aspect));
    if (canvas.width !== w || canvas.height !== h) {
      renderer.setSize(w, h, false);
      cam.aspect = aspect;
      cam.updateProjectionMatrix();
    }
    if (!market) wave(clock);
    daylight.sky.position.copy(cam.position);
    atmosphere?.update(
      dt,
      cam,
      true,
      target,
      current?.motor.speed() ?? 0,
      haven?.bus ?? still,
      market ? (haven?.busSpeed ?? 0) : 0,
      reduced || wet || sheltered,
      market ? 61 : 156,
    );
    if (wet) {
      daylight.fog.density = Math.max(0.013*weather.rain, daylight.fog.density);
      daylight.fog.color.lerp(new T.Color(0x92aaba), daylight.daylight * 0.65*weather.rain);
    }
    (world.background as T.Color).copy(daylight.fog.color);
    sky(cam.position, clock, { ...cycle, sun: daylight.sunDirection }, wet);
    if (current && !current.wrecked) {
      const { width, height, length } = current.data.dimensions;
      lighting.car(current.frame, width, height, length, true);
    }
    signalsFX.end();
    lighting.draw(target, cam, current?.frame);
    debug?.update();
    present();
    if(panel&&district){
      panel.sample(now,previousFrame?now-previousFrame:0,cpu,renderer instanceof T.WebGLRenderer?renderer.info.render.calls:0,district.sim.state);
      previousFrame=now;
    }
    const carrier = current;
    input.radar = {
      x,
      z,
      market,
      heading: carrier
        ? vehicleYaw(carrier.motor.body)
        : bus
          ? bus.yaw + Math.PI
          : root.rotation.y,
      speed: Math.abs(bus?.speed ?? carrier?.motor.speed() ?? 0),
    };
    if (clock >= nextHud || fight.warning!==lastWarning) {
      lastWarning=fight.warning;
      nextHud = clock + (custody.contest ? .05 : .16);
      canvas.dataset.district = market ? "kalagun" : "west";
      const repair=workshop();
      const sale = market && !current ? stallAt(foot()) : undefined;
      let road = market ? "Kalagun · New Haven" : streetName(x,z)??"West Island";
      if(!market) for(const s of publicSpaces) if(Math.hypot(x-s.rect.x,z-s.rect.z)<10)road=s.name;
      if (Math.abs(x - 928) < 32 && Math.abs(z - 4119) < 24)
        road = "Kalos Grand";
      const destination = lift.prompt();
      if (inside) {
        road = cabin
          ? "Kalos Grand · Lift"
          : high
            ? "Kalos Grand · "+level+" / "+names[level]
            : "Kalos Grand · Lobby";
      }
      canvas.dataset.y = root.position.y.toFixed(2);
      const km = Math.round((bus?.speed ?? current?.motor.speed() ?? 0) * 3.6);
      const bay = !inside && !current && !bus ? life.atStop(foot()) : undefined;
      const shop =
        !inside && !current && !bus ? life.market(foot()) : undefined;
      const wallet = life.wallet;
      const snack=!market&&!current&&!bus&&!handover()&&!custody.locked?beachOrder(foot(),minute):undefined;
      const destinationStop = bus
        ? (wallet.requested ?? nextStop(bus.route, bus.s))
        : undefined;
      const rideHint = bus
        ? (bus.dwell ? "At " + stops[bus.stopId]!.name + " · " : "") +
          (wallet.requested ? "Stopping at " : "Next ") +
          destinationStop?.name
        : "";
      canvas.dataset.rearPassenger = rearPassenger?.state ?? "none";
      canvas.dataset.gesture = meeting.state;
      // Input diagnostics are camera-relative. Gait and body yaw are separate.
      const relative = localVelocity(travel, yaw);
      canvas.dataset.direction =
        current || bus
          ? "seated"
          : travelDirection(relative.right, relative.forward);
      canvas.dataset.facing = wrap(root.rotation.y - yaw).toFixed(3);
      canvas.dataset.cabin = "glb";
      canvas.dataset.passenger = passenger?.state ?? "none";
      canvas.dataset.personalZ = vehicles[0]!.motor.body.translation().z.toFixed(2);
      canvas.dataset.grounded = String(physics.primary.isGrounded);
      canvas.dataset.cash = String(wallet.balance);
      canvas.dataset.items = String(wallet.basket.length);
      canvas.dataset.vehicle = current?.id ?? displacement?.v.id ?? "";
      canvas.dataset.theft = String(wanted.reports);
      canvas.dataset.custody = custody.hold?.stage ?? custody.stage;
      canvas.dataset.wanted = String(wanted.level);
      canvas.dataset.dispatch = wanted.phase;
      canvas.dataset.cases = String(wanted.cases.length);
      canvas.dataset.contacts = String(interventions);
      canvas.dataset.emp = current?.wrecked ? "wrecked" : pulse.warning;
      canvas.dataset.medical = aid
        ? aid.wait
          ? "On scene"
          : "Responding"
        : "";
      canvas.dataset.posts = String(posts.length);
      canvas.dataset.units = String(patrols.filter((u) => u.active).length);
      canvas.dataset.control = displacement
        ? "yielding"
        : current?.taken
          ? "taken"
          : "normal";
      if(district&&!market){
       const duties=district.sim.state.duties;
       canvas.dataset.trips=JSON.stringify({duties,local:life.drivers.filter(c=>c.enabled&&!c.claimed&&Math.hypot(c.x-target.x,c.z-target.z)<65).slice(0,24).map(c=>traceDriver(c,duties))});
      }
      if (pilot) canvas.dataset.pilot = JSON.stringify({...pilot.view(),physical:!!pilotVehicle,instances:vehicles.filter(v=>v.id===pilot.carId).length});
      canvas.dataset.mode = bus
        ? "bus"
        : handover()
          ? "boarding"
          : current
            ? "drive"
            : "foot";
      canvas.dataset.x = x.toFixed(2);
      canvas.dataset.z = z.toFixed(2);
      canvas.dataset.footfalls = String(input.audio?.contacts ?? 0);
      canvas.dataset.rpm = String(
        Math.round(current?.motor.telemetry.rpm ?? 0),
      );
      canvas.dataset.motion = root.userData.motion;
      canvas.dataset.take = root.userData.cadenceTake || root.userData.motion;
      canvas.dataset.animationSet = root.userData.animationSet;
      canvas.dataset.motionTake = root.userData.motionTake;
      canvas.dataset.motionSource = root.userData.motionSource ?? "";
      canvas.dataset.motionLayer = root.userData.motionLayer ?? "";
      canvas.dataset.speed = String(km);
      canvas.dataset.steering = String(current?.motor.telemetry.raw ?? 0);
      canvas.dataset.braking = (current?.motor.telemetry.pressure ?? 0).toFixed(
        2,
      );
      canvas.dataset.handbrake = (current?.motor.telemetry.hand ?? 0).toFixed(
        2,
      );
      canvas.dataset.traffic = String(market ? 1 : (activity?.cars ?? 0));
      canvas.dataset.residents = String(
        market ? (haven?.crowd.count ?? 0) : (activity?.walkers ?? 0),
      );
      canvas.dataset.crossing = String(activity?.walking ?? 0);
      canvas.dataset.stopped = String(activity?.stopped ?? 0);
      canvas.dataset.density = density();
      const pin = input.needsBearing && input.pin
        ? destinations.find((p) => p.code === input.pin?.replace(/^bus-/, "stop-"))
        : undefined;
      const route = pin && pin !== venue ? input.route?.(pin.code) : undefined;
      const aimPoint = route?.points.find(p=>range(p,{x,z})>7) ?? route?.points.at(-1) ?? pin?.door;
      const bearing = aimPoint
        ? wrap(Math.atan2(x - aimPoint.x, z - aimPoint.z) - yaw)
        : 0;
      const direction = ["↑", "↖", "←", "↙", "↓", "↘", "→", "↗"][
        (8 + Math.round((bearing * 4) / Math.PI)) % 8
      ];
      canvas.dataset.time = cycle.label;
      canvas.dataset.occupants = String(locals.count);
      canvas.dataset.venue = venue?.code ?? "";
      canvas.dataset.visited = String(seen.size);
      const service=lift===grandLift?undefined:[...rooms.services].find(s=>s.lift===lift);
      hud({
        liftAt:lift.available()?lift.index:undefined,stops:service?.labels,liftName:service?.title,
        ride:!!bus,
        direction:current?(current.motor.telemetry.gear<0?"R":"D"+current.motor.telemetry.gear):undefined,
        daily:{health:Math.ceil(vitals.health),energy:Math.ceil(vitals.energy),
          stamina:Math.ceil(vitals.stamina),fuel:Math.ceil(vehicles[0]!.fuel*100),
          cash:life.wallet.balance,job:deliveries.save()},
        status:vitals.health<100||vitals.stamina<40||vitals.energy<35
          ? "Health "+Math.ceil(vitals.health)+" · Energy "+Math.ceil(vitals.energy)+" · Stamina "+Math.ceil(vitals.stamina)
          : undefined,
        fuel:current?.owner==="personal"?Math.ceil(current.fuel*100):undefined,
        panelHealth:current?Math.round(100*(1-current.condition.parts.body)):undefined,
        traverse:
          !current && !custody.locked ? vault.label : undefined,
        device:
          standing && gear.item
            ? gear.item.name + " · " + gear.status + " · " + gear.energy + "%"
            : undefined,
        ranged: !!gear.item && !gear.item.melee,
        chargeable: !!gear.item?.energy,
        aim: standing && gear.item && !gear.tool ? Math.max(first ? 0.85 : 0.58, gear.aim) : 0,
        spread: Math.round(7 + walkSpeed + gear.kick * 9),
        combat: fight.label,
        breakFree: custody.hold?.stage==="Struggle" ? {
          progress:custody.hold.effort.progress, seconds:3-custody.hold.effort.elapsed
        }:undefined,
        field: custody.locked
          ? custody.hold?.stage ?? custody.stage
          : custody.onFoot
            ? "Foot pursuit"
            : undefined,
        yieldNear: custody.near && !custody.locked,
        law: wanted.bulletin(
          patrols.filter((u) => u.active).map((u) => u.v.frame.position),
          patrols
            .filter((u) => !u.active && !u.v.taken)
            .map((u) => u.v.frame.position),
          aid?.v.frame.position,
          !!aid?.wait,
          ["Contact", "Intercept", "Contain"].find((t) =>
            patrols.some((u) => u.active && u.tactic === t),
          ) ?? "",
          block?.at,
          current?.wrecked ? "Vehicle destroyed · Exit" : pulse.warning,
        ),
        time: cycle.label,
        route,
        heading: yaw,
        guide: pin && venue !== pin
          ? direction + " " + pin.name + " · " + (route
            ? route.metres + " m" + (route.driving ? " to road access" : "")
            : "Bearing only · no clear route")
          : undefined,
        rearPassenger:
          current?.rig.rear && !handover() && current.motor.speed() < 0.22
            ? rearPassenger
              ? "Rear drop"
              : life.waiting(current.frame, current.rig.rear.offset)
                ? "Rear pickup"
                : undefined
            : undefined,
        passenger:
          current && !handover() && current.motor.speed() < 0.22
            ? passenger
              ? "Drop off"
              : life.waiting(current.frame)
                ? "Pick up"
                : undefined
            : undefined,
        market,
        road:
          market && Math.hypot(x - 236, z - 398) < 38
            ? "Kalagun · Road 8"
            : (venue?.name ?? road),
        cars: vehicles
          .filter(
            (v) =>
              !v.wrecked &&
              v.fleet !== "Tank" &&
              v !== aid?.v &&
              !patrols.some((u) => !u.v.taken && u.v === v),
          )
          .map((v) => [v.frame.position.x, v.frame.position.z]),
        mode: custody.locked
          ? "Marine Police · " + (custody.hold?.stage ?? custody.stage)
          : bus
            ? routes[bus.route]!.name + " danfo"
            : (current?.data.name ?? "Charles"),
        light: !gl,
        item:
          !current && !bus && !balance.active
            ? life.props.held
              ? "Place"
              : life.props.candidate(root)
                ? "Pick up"
                : undefined
            : undefined,
        dialogue: locals.dialogue,
        action: (snack?(snack.price?"Buy":"Closed"):"") || (!current&&(hotel.windowControl.label||rooms.windowControl?.label)) || (storey?"Info":"") || (meal ? "Finish" : venue && atTable(venue,foot()) && !locals.dialogue
          ? foodReady(venue) ? venue.kind==="Cafe" ? "Drink" : "Eat" : "Table 1"
          : custody.locked
          ? custody.hold?.stage ?? custody.stage
          : bus
            ? wallet.requested
              ? "Requested"
              : "Stop"
            : handover()
              ? boarding?.exit
                ? "Exiting"
                : passenger?.state === "leaving" ||
                    rearPassenger?.state === "leaving"
                  ? "Dropping off"
                  : "Boarding"
              : current
                ? "Exit"
                : nearExpress()
                  ? "Travel"
                  : market && !nearest
                    ? repair ? "Repair" : sale
                      ? "Buy"
                      : haven?.crowd.closest
                        ? "Greet"
                        : "Map"
                    : locals.dialogue
                      ? "End chat"
                      : locals.available
                        ? "Talk"
                        : venue
                          ? atCounter(venue, foot())
                            ? venue.kind === "police" && wanted.level
                              ? "Give statement"
                              : deliveries.offer(venue) ? "Delivery" : desk(venue.kind,venue.category) ? "Service" : venue.sale
                                ? "Order"
                                : "Enquire"
                            : "Map"
                          : destination ||
                            (trafficCar
                              ? "Hijack"
                              : nearest
                                ? accessAction(nearest.owner, nearest.taken)
                                : shop
                                  ? "Buy"
                                  : bay
                                    ? life.bus(bay)
                                      ? "Board"
                                      : "Wait"
                                    : !inside && life.closest(foot())
                                      ? "Greet"
                                      : "Find car")),
        speed: current || bus ? km + " km/h" : "On foot",
        hint: snack && until<=clock ? (snack.price ? snack.product+" · ₦"+snack.price : snack.product) : storey && venue ? floorGuide(venue) : meal ? meal.label : venue && foodReady(venue) && !locals.dialogue && until<=clock
          ? atTable(venue,foot()) ? "Table 1 · "+venue.sale![0] : tableGuide
          : until > clock
                ? alert
                : nearExpress()
                  ? market
                    ? "Express · West Island"
                    : "Express · Kalagun"
                  : market && !current && !nearest
                    ? repair ? repair.q.label+" · ₦"+repair.q.price : sale
                      ? sale[0] + " · ₦" + sale[1] + " / ₦" + wallet.balance
                      : (haven?.crowd.closest ??
                        "New Haven · ₦" + wallet.balance)
                    : venue
                      ? venue.sale
                        ? venue.sale[0] +
                          " · ₦" +
                          venue.sale[1] +
                          " / ₦" +
                          wallet.balance
                        : offer(venue) ?? (venue.code + " · Walk to the desk")
                      : building.near
                        ? "Entrance · " + building.near.name
                        : bus
                          ? rideHint
                          : shop
                            ? shop.product +
                              " · ₦" +
                              shop.price +
                              "  /  ₦" +
                              wallet.balance
                            : bay
                              ? bay.name +
                                " · ₦" +
                                fare +
                                "  /  ₦" +
                                wallet.balance
                              : inside
                                ? cabin
                                  ? lift.riding
                                    ? "Lift in motion"
                                    : "Select your destination"
                                  : high
                                    ? "East stairs · Lift in central gallery"
                                    : lift.moving
                                      ? "Lift called"
                                      : "Lift ahead · East stairs"
                                : current
                                  ? current.taken
                                    ? "Taken · " +
                                      current.id +
                                      (wanted.reports
                                        ? " · Reports " + wanted.reports
                                        : "")
                                    : ""
                                  : trafficCar
                                    ? "Stopped · " +
                                      platform(trafficCar.model).drive.name
                                    : nearest
                                      ? nearest.data.name
                                      : "Check marked parking bays and roadside spaces",
      });
    }
  }
  input.checkpoint = (restore) => {
    if (market || loading || !input.paused || current || life.wallet.ride || handover() || lift.riding ||
        vault.active || balance.active || wanted.level || custody.locked || life.props.held ||
        !physics.primary.isGrounded || input.suite || input.reset)
      throw Error("Stand on safe ground outside a vehicle, lift or pursuit first.");
    const store = caseStorage();
    if (!restore) {
      const { x,y,z } = foot();
      const personal = vehicles[0]!;
      const body = personal.motor.body;
      if (personal.motor.speed() > 0.5) throw Error("Wait for your car to stop.");
      const at = body.translation();
      observePilotVehicle();
      writeIsland(store, { version: 1, actor, x,y,z,yaw, minute,
        personalFuel:personal.fuel,delivery:deliveries.save(),vitals:{...vitals},personalWrecked:personal.wrecked,recovery:Math.max(0,soreUntil-clock),
        car: {id:"WI-P0", x:at.x,y:at.y,z:at.z,yaw:vehicleYaw(body),condition:personal.condition},
        rain: weather.rain>.12, climate:{...weather,mode:input.weather==="evening"?"day":input.weather??"auto"}, seen: [...seen], pin: input.pin ?? "",
        pilotWeek: pilot?.save(),
        neighbourhood:district?.sim.save(),
        response:localPolice?.sim.save(),
        pilotVehicle: pilot ? pilotDamage : undefined,
        ...relationships(life.people),
        wallet: life.wallet.snapshot() });
      return "West Island saved · " + skyState(minute).label;
    }
    const {data, recovered} = readIsland(store,actor);
    if(!deliveries.accepts(data.delivery))throw Error("Delivery address unavailable. Current session unchanged.");
    if(district&&data.neighbourhood?.registry&&district.sim.state.registry!==data.neighbourhood.registry)throw Error("Changed homes or stations. Current session unchanged.");
    const point = new T.Vector3(data.x,data.y,data.z);
    const floor = physics.firstFixedHit(point, down, characterFootOffset + 0.18);
    if (floor === undefined || Math.abs(floor-characterFootOffset) > 0.18)
      throw Error("Saved ground unavailable. Current session unchanged.");
    point.y += characterFootOffset + 0.02 - floor;
    if (!physics.canPlaceCharacter(point, physics.primary))
      throw Error("Saved spot blocked. Move the obstruction and try again.");
    data.pin = data.pin.replace(/^stop-/, "bus-");
    const ids = new Set([...places.map(p => p.code),...publicSpaces.map(s=>s.code)]);
    if (data.seen.some(id => !ids.has(id)) || (data.pin && !addresses[0]!.some(p=>p.code===data.pin)))
      throw Error("Saved location missing. Current session unchanged.");
    if (data.car) {
      const car = data.car;
      const personal = vehicles[0]!;
      const spot = new T.Vector3(car.x,car.y,car.z);
      const support = physics.firstFixedHit(spot, down, chassisHeight + 0.6);
      const relative = point.clone().sub(spot).applyAxisAngle(up, -car.yaw);
      const {width,length} = personal.data.dimensions;
      if (personal.id !== car.id || support === undefined ||
          (Math.abs(relative.y) < 2.4 && Math.abs(relative.x) < width/2+0.3 &&
            Math.abs(relative.z) < length/2+0.3) ||
          !personal.motor.parkAt(spot, car.yaw))
        throw Error("Saved parking space unavailable. Current session unchanged.");
      personal.condition = car.condition;
      personal.fuel=data.personalFuel??1;
      personal.wrecked=data.personalWrecked??false;
    }
    seen.clear();
    for (const id of data.seen) seen.add(id);
    input.pin = data.pin;
    Object.assign(weather,data.climate??{...climate(),mode:data.rain?"rain":"day",rain:data.rain?.68:0,water:data.rain?1:0});
    input.weather=weather.mode;
    minute = data.minute;
    clearPilotVehicle();
    pilotDamage=data.pilotVehicle??{condition:freshCondition(),wrecked:false};
    pilot?.restore(data.pilotWeek, minute);
    localPolice?.clear();localPolice?.sim.restore(data.response);
    district?.sim.restore(data.neighbourhood,data.pilotWeek?.time??minute);
    input.setMinute = undefined;
    deliveries.restore(data.delivery);
    Object.assign(vitals,data.vitals??newVitals());
    soreUntil=clock+(data.recovery??0);
    nextCrash=nextInjury=0;
    life.wallet.restore(data.wallet);
    recall(life.people,data);
    yaw = data.yaw;
    leave(point);
    animation.reset();
    return (recovered ? "Recovered previous save" : "West Island restored") + " · " + skyState(minute).label;
  };
  raf = requestAnimationFrame(frame);
  return () => {
    input.route = undefined;
    input.checkpoint = undefined;
    ended = true;
    cancelAnimationFrame(raf);
    haven?.dispose();
    custody.reset();
    releaseBlock();
    for (const u of patrols) retire(u);
    endAid();
    wanted.reset();
    balance.reset();
    life.crowd.reset();
    closeMeal();
    localPolice?.clear();solidsForPeople?.dispose();panel?.dispose();district?.dispose();
    pilot?.dispose();
    delete canvas.dataset.trips;delete canvas.dataset.pilot;
    signalsFX.dispose();
    locals.dispose();
    rooms.dispose();
    compounds.dispose();
    canvas.removeEventListener("inspect-citizens",inspectResidents);
    for (const c of movingHomes) c.occupant?.dispose();
    life.dispose();
    shuttle.clear();
    meeting.dispose();
    phone.dispose();
    animation.dispose();
    debug?.dispose();
    physics.dispose();
    street.dispose();
    removeGrain?.();
    optics?.dispose();
    floor?.dispose();
    atmosphere?.dispose();
    daylight.dispose();
    pulse.dispose();
    gear.dispose();
    showArms(false);
    disposeMeshScene(world);

    renderer.dispose();
  };
}
