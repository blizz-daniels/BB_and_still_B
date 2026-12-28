import { navigation, destinations, type Guide } from "./navigation";
import { cameraBoom, doorClear } from "./camera-clearance";
import { readIsland, writeIsland } from "./checkpoint";
import { collisionDebug } from "./collision-debug";
import { physicalBox, shoreBarrier, streetBox, type StreetBox } from "../collision";
import { bindings } from "./bindings";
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
import { stations, address } from "./places";
import { interiors } from "./interiors";
import { places, atCounter, visit, range, type Venue } from "./places";
import RAPIER from "@dimforge/rapier3d-compat";
import { cornerLead } from "../../vehicles/chase";
import { Balance } from "../../physics/balance";
import { landing, type Strike, type Planar } from "../../physics/impact";
import { stride } from "../../kalagun/cast/stride";
import { travelIntent, strideRate } from "../../kalagun/cast/direction";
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
import { freshCondition, applyImpact } from "../../vehicles/vehicle-condition";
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
import { tide } from "../models/marine";

import { footwell, boardingPose, boardSeconds, seatFade } from "./boarding";
import {
  islandLighting,
  warmInterior,
  streetFinish,
  coachwork,
} from "./lighting";
import { grand, grandX, grandY, grandZ, guestY, passengerLift } from "./grand";
const up = new T.Vector3(0, 1, 0);
const down = { x: 0, y: -1, z: 0 };
const spawn = () =>
  new T.Vector3(
    928.65,
    elevation(928, 4120) + characterFootOffset + 0.22,
    4120,
  );
const wrap = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
export type Controls = {
  route?: (id:string) => Guide | undefined;
  checkpoint?: (restore: boolean) => string;
  keys: Set<string> & { sampled?(): void };
  stick?: { right: number; forward: number };
  look: number;
  pitch: number;
  action: boolean;
  item?: "pick" | "drop" | "throw";
  passenger?: boolean;
  rearPassenger?: boolean;
  pin?: string;
  setMinute?: number;
  weather?: "day" | "rain" | "evening";
  audio?: StreetSound;
  volume?: number;
  horn?: boolean;
  surrender?: boolean;
  bond?: boolean;
  tone?: (hz: number) => void;
  jump: boolean;
  reset: boolean;
  suite?: boolean;
  highGraphics?: boolean;
  physicsQuality?: "low" | "high";
  density?: Density;
  paused: boolean;
};
export type Display = {
  device?: string;
  ranged?: boolean;
  aim?: number;
  spread?: number;
  combat?: string;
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
  const fog = new T.FogExp2("#f6ddc0", 0.0054);
  world.fog = fog;
  const sun = new T.DirectionalLight("#ffdaa3", 3.27);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(compact ? 1024 : 1536);
  Object.assign(sun.shadow.camera, {
    left: -38,
    right: 38,
    top: 38,
    bottom: -38,
    near: 1,
    far: 165,
  });
  sun.shadow.normalBias = 0.045;
  sun.shadow.bias = -0.00015;
  if (renderer instanceof T.WebGLRenderer) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.shadowMap.type = T.PCFShadowMap;
  }
  const hemi = new T.HemisphereLight(0xd6eaff, 0xf6b480, 1.83);
  world.add(hemi, sun, sun.target);
  // Keep island physics live while the closed hotel occludes the exterior.
  const exterior = new T.Scene();
  world.add(exterior);
  const sky = gl ? skyAndWater(exterior, 630, true) : () => {};
  const street = createStreet(exterior, true);
  street.update(0, false, spawn());
  const wave = tide(exterior);
  const rainPoints = new T.BufferGeometry();
  const rainPos = new Float32Array(900 * 3);
  for (let i = 0; i < rainPos.length; i++)
    rainPos[i] =
      ((Math.sin((i + 53) * 12.9898) * 43758.5453) % 1) *
      (i % 3 === 1 ? 6 : 16);
  rainPoints.setAttribute("position", new T.BufferAttribute(rainPos, 3));
  const rain = new T.Points(
    rainPoints,
    new T.PointsMaterial({
      color: 0xcce6fd,
      size: 0.045,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
    }),
  );
  exterior.add(rain);
  let lastHorn = -2;
  const physics = new PhysicsWorld(spawn());
  const boom = cameraBoom(physics,cam);
  const vault = new Traversal(physics);
  const debug = import.meta.env?.DEV ? collisionDebug(world, physics, vault) : undefined;
  const materials = solids(exterior, physics);
  const rooms = interiors(exterior, physics);
  let venue: Venue | undefined;
  const seen = new Set<string>();
  const hotel = grand(world, physics),
    lift = passengerLift(hotel, physics);
  const removeGrain = gl ? streetFinish(exterior) : undefined;
  const paintCar = coachwork();
  if (gl) warmInterior(hotel.root);
  canvas.dataset.graphics = gl ? "balanced" : "light";
  let grading: ReturnType<typeof islandLighting> | undefined;
  function updateQuality() {
    if (
      !(renderer instanceof T.WebGLRenderer) ||
      Boolean(grading) === input.highGraphics
    )
      return;
    grading?.dispose();
    grading = input.highGraphics
      ? islandLighting(renderer, world, cam)
      : undefined;
    const resolution = grading ? 1536 : 1024;
    if (sun.shadow.mapSize.x !== resolution) {
      sun.shadow.mapSize.setScalar(resolution);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    renderer.shadowMap.needsUpdate = true;
    canvas.dataset.graphics = grading ? "high" : "balanced";
  }
  const present = () =>
    grading ? grading.render() : renderer.render(world, cam);
  const lamp = new T.PointLight(0xffdfaf, 0, 9, 1.6);
  world.add(lamp);
  const lead = createLead("charles", defaultWardrobe.charles),
    root = lead.root,
    animation = perform(root, 0, seatFade),
    legs = footwell(root),
    driverTake = carTake(root),
    ik = contacts(root);
  root.rotation.y = Math.PI;
  const meeting = encounters(world, root);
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
  const originalParking = parking.length;
  // The service forecourts use the same Creator platforms as their guided counterparts.
  for (const p of stations)
    for (const sign of p.kind === "fire" ? [-1] : [-1, 1]) {
      const { x, z } = address(p, sign * p.w * 0.28, p.l / 2 + 4.25);
      parking.push([
        p.kind === "fire" ? 12 : p.kind === "hospital" ? 11 : 2,
        x,
        z,
        p.kind === "hospital" ? "#fff5df" : p.accent,
        p.r + Math.PI,
        elevation(x, z) + 0.02,
      ]);
    }
  function spawnVehicle(
    [n, x, z, paint, angle, ground]: (typeof parking)[number],
    owner: Authority,
    id: string,
  ) {
    const data = platform(n).drive,
      profile = fromExport(data as VehicleSpec);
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
          (blocksRoad(x, z, 0.25) ? "asphalt" : "grass");
        if (input.weather !== "rain") return { surface };
        return surface === "asphalt"
          ? { surface: "wet" }
          : { surface, wetness: 0.65 };
      },
    );
    const rig = creatorRig(n, paint, !!gl, undefined, true),
      frame = new T.Group();
    if (gl) paintCar(rig.root);
    rig.root.rotation.y = Math.PI;
    // Passenger-compatible shells lift the liner to fit the seated skeleton.
    // Measure once in vehicle space so the beacon clears the finished roof.
    const roof =
      owner === "service"
        ? new T.Box3().setFromObject(rig.root, true).max.y
        : data.dimensions.height;
    frame.add(rig.root);
    world.add(frame);
    frame.name = id;
    frame.rotation.y = angle;
    frame.position.set(x, ground, z);
    if (owner === "service") {
      const trim = batch(frame);
      trim.set(0, 0, 0, false, 0);
      const { height, width, length } = data.dimensions;
      const c = n === 11 ? "#097572" : n === 12 ? "#ffc53b" : "#f7eccc";
      for (const side of [-1, 1]) {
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
          -length * 0.14,
          0.55,
          0.12,
          0.23,
          side === 1 ? "#d63725" : "#2479db",
        );
      }
      trim.add(0, roof, -length * 0.14, 1.2, 0.06, 0.26, "#233743");
      trim.sign(
        n === 11 ? "AMBULANCE" : n === 12 ? "FIRE" : "POLICE",
        0,
        height * 0.58,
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
  const balance = new Balance(physics, root);
  physics.primary.yieldToCars();
  const life = streets(exterior, physics, gl ? paintCar : undefined);
  const lighting = cityLights(world, hemi, sun, fog, life.props.pieces);
  let minute = 15 * 60;
  let conditions: Controls["weather"] = "day";
  const density = () => input.density ?? "normal";
  life.reset(density());
  let nextShadow = 0;
  const keys = input.keys;
  let passenger: ReturnType<typeof rideAlong> | undefined;
  let rearPassenger: typeof passenger;
  const momentum = stride(animation.react);
  const terrain = (x: number, z: number, y: number) => {
    const h = physics.firstFixedHit({ x, z, y: y + 0.32 }, down, 0.82);
    return h === undefined ? undefined : y + 0.32 - h;
  };
  const travel = { x: 0, z: 0, terrain };
  function stopTravel() {
    momentum.reset();
    travel.x = travel.z = walkSpeed = 0;
  }
  let boarding:
    | {
        time: number;
        start: T.Vector3;
        seat: T.Vector3;
        angle: number;
        exit?: T.Vector3;
        shared?: number;
      }
    | undefined;
  type ActiveCar = (typeof vehicles)[number];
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
  }[] = [];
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
  );
  const gear = new Arsenal(
    world,
    physics,
    fight,
    vehicles,
    (p) => (p ? fight.report(p) : report("pulse", undefined, foot())),
    (hz) => input.tone?.(hz),
  );
  function report(
    kind: Offence,
    v: ActiveCar | undefined,
    at: Planar,
    source?: { name: string; quality: number },
    subject = "",
  ) {
    const witnesses = accounts(
      life.people,
      at,
      skyState(minute).night > 0.35,
      conditions === "rain",
      clearView,
    );
    if (source && !witnesses.some((w) => w.name === source.name))
      witnesses.unshift(source);
    if (
      patrols.some(
        (u) =>
          u.active &&
          distance(u.v.frame.position, at) < 35 &&
          clearView(u.v.frame.position, at),
      )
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
    const was = custody.locked;
    if (input.bond) {
      input.bond = false;
      custody.postBond(life.wallet.postBond);
    }
    const walking =
      !current &&
      !life.wallet.ride &&
      !handover() &&
      !balance.active &&
      !lift.riding &&
      meeting.state === "none" &&
      !life.props.held;
    custody.tick(dt, patrols, vehicles, walking, !!input.surrender, clearView);
    if (custody.locked) {
      input.surrender = false;
      input.stick = undefined;
      keys.clear();
      input.jump = false;
      for (const u of patrols) {
        u.active = u.v === custody.car;
        u.lamps.forEach(
          (l, i) =>
            (l.visible =
              u.active &&
              custody.stage === "Transport" &&
              Math.floor(clock * 5) % 2 === i),
        );
        if (u.active) orders.set(u.v, custody.steer);
      }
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
      dispatch = plan = 0;
      return;
    }
    const goal = wanted.last;
    plan -= dt;
    dispatch -= dt;
    let count = wanted.ready ? teamSize(wanted.level) : 0;
    const deployed: Planar[] = [];
    // Keep inactive cruisers parked and accessible. A stolen unit loses AI control.
    for (const u of patrols) {
      u.active =
        !u.v.taken &&
        count > 0 &&
        distance(u.v.motor.body.translation(), goal!) < 240;
      if (u.active) {
        count--;
        deployed.push(u.v.frame.position);
      } else {
        u.stuck = u.reverse = 0;
        u.seen = false;
      }
    }
    if (goal && count && dispatch <= 0 && !wanted.custody) {
      dispatch = 1.25;
      roads ??= new PatrolRoads();
      const start = roads.dispatch(
        goal,
        (p) =>
          distance(p, at) > 42 &&
          !life.occupied(p) &&
          vehicles.every((v) => distance(v.frame.position, p) > 6),
        deployed,
      );
      if (start) {
        const { x, z, yaw } = start;
        const idle = patrols.find(
          (u) =>
            !u.active &&
            !u.crew.parked &&
            !u.v.taken &&
            distance(u.v.frame.position, at) > 205,
        );
        if (idle) {
          if (
            idle.v.motor.parkAt(
              { x, z, y: elevation(x, z) + chassisHeight + 0.12 },
              yaw,
            )
          ) {
            idle.active = true;
            idle.aim = goal;
            idle.v.condition = freshCondition();
          }
        } else if (patrols.length < 12) {
          const v = spawnVehicle(
            [2, x, z, "#174576", yaw, elevation(x, z)],
            "service",
            "WI-R" + (patrols.length + 1),
          );
          vehicles.push(v);
          const { length } = v.data.dimensions;
          const lamps = [-1, 1].map((side) => {
            const mesh = new T.Mesh(
              cube,
              new T.MeshBasicMaterial({
                color: side === 1 ? "#ff5038" : "#55ccff",
                toneMapped: false,
              }),
            );
            mesh.scale.set(0.56, 0.135, 0.24);
            mesh.position.set(side * 0.31, v.roof + 0.09, -length * 0.14);
            v.frame.add(mesh);
            return mesh;
          });
          const crew = new Crew(physics, world, v, patrols.length);
          patrols.push({
            v,
            lamps,
            crew,
            active: true,
            aim: goal,
            seen: false,
            stuck: 0,
            reverse: 0,
          });
        }
        plan = 0;
      }
    }
    let nearestSeen = Infinity;
    if (plan <= 0 && roads && goal && wanted.ready) roads.route(goal);
    for (const u of patrols) {
      u.lamps.forEach(
        (lamp, i) =>
          (lamp.visible =
            u.active && !wanted.custody && Math.floor(clock * 5) % 2 === i),
      );
      if (!u.active || !goal || wanted.custody) continue;
      const m = u.v.motor,
        body = m.body,
        p = body.translation(),
        yaw = vehicleYaw(body),
        range = distance(p, at);
      if (plan <= 0) {
        u.seen =
          !venue &&
          !lift.riding &&
          !(Math.abs(at.x - grandX) < 21 && Math.abs(at.z - grandZ) < 13) &&
          range < (conditions === "day" ? 74 : 49) &&
          (range < 18 || Math.cos(facing(p, at) - yaw) > -0.25) &&
          wanted.matches(plate, range) &&
          clearView(p, at);
        u.aim = roads!.aim(p, u.seen ? at : goal, m.speed(), u.seen);
      }
      if (u.seen) nearestSeen = Math.min(nearestSeen, range);
      const d = u.seen ? range : distance(p, goal);
      if (m.speed() < 0.55 && d > 12 && !u.reverse) u.stuck += dt;
      else u.stuck = 0;
      if (u.stuck > 1.8) {
        u.reverse = 1;
        u.stuck = 0;
      }
      u.reverse = Math.max(0, u.reverse - dt);
      if (u.crew.parked) continue;
      orders.set(
        u.v,
        pursuitInput(
          p,
          yaw,
          m.speed(),
          u.aim,
          d,
          m.speed() - (u.seen ? speed : 0),
          u.reverse > 0,
        ),
      );
    }
    if (plan <= 0) plan = 0.16;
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
    if (msg) {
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
  let yaw = Math.PI,
    clock = 0,
    last = performance.now(),
    raf = 0,
    nextHud = 0,
    walkSpeed = 0,
    alert = "",
    until = 0;
  const say = (message: string) => {
    alert = message;
    until = clock + 2;
    nextHud = 0;
  };
  const custody = new Custody(
    physics,
    world,
    { root, anim: animation },
    wanted,
    say,
  );
  const foot = () => new T.Vector3().copy(physics.probe.translation());
  const feet = new FootfallClock();
  let air = 0, lastGround = 0;
  const inHotel = ({x,z}: {x:number; z:number}) =>
    Math.abs(x - grandX) < 21 && z > grandZ - 13 && z < grandZ + 13;
  function ground(p: T.Vector3): Ground {
    if (!inHotel(p)) return input.weather === "rain" ? "wet" : "stone";
    if (Math.abs(p.x - grandX) < 1.84 && p.z < grandZ - 2.1) return "metal";
    if (p.y > grandY + guestY) return Math.abs(p.z - grandZ) < 2 ? "soft" : "board";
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
    reach = false,
    entry = 0,
    origin = new T.Vector3();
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
    const seat = new T.Vector3(
      data.seat[0]!,
      data.seat[1]! - 0.977,
      -data.seat[2]! + 0.085,
    );
    const ride = rideAlong(
      life,
      person,
      frame,
      hinge.door,
      hinge.angle,
      row?.seat ?? seat,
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
  function interact() {
    greeting = undefined;
    const wallet = life.wallet;
    if (wallet.ride) {
      const to = wallet.request();
      return say("Stop requested · " + to?.name);
    }
    if (lift.riding || handover() || meeting.state !== "none") return;
    if (!current && lift.board()) {
      input.stick = undefined;
      stopTravel();
      nextHud = 0;
      return;
    }
    if (current) {
      const { motor } = current;
      if (passenger || rearPassenger)
        return say("Drop off your passenger first");
      if (motor.speed() > 0.65) return say("Stop before getting out");
      for (const offset of [-0.38, 0.12, -0.73]) {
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
            seat: root.position.clone(),
            angle: driverTake ? 0 : 1.43,
            exit: p,
          };
          motor.rebalance(0);
          nextHud = 0;
          return;
        }
      }
      return say("Move to a clearer spot");
    }
    if (venue) {
      if (!atCounter(venue, foot()))
        return say("Approach the counter · " + venue.name);
      reply = 1.4;
      reach = true;
      yaw = venue.r;
      if (venue.kind === "police") {
        if (wanted.volunteer())
          return say("Marine patrol · Statement in progress");
        const refund = life.wallet.collectBond();
        if (refund) return say("Bond returned · ₦" + refund);
        const recent = wanted.cases[0];
        return say(
          recent
            ? "Case #" + recent.id + " · " + recent.status
            : "Marine patrol · No reports on file",
        );
      }
      return say(venue.sale ? wallet.order(...venue.sale) : visit(venue));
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
        if (wallet.basket.length > before) input.audio?.interact("cash");
        const seller = life.seller(shop.id);
        if (seller && wallet.basket.length > before)
          meeting.start(seller, life.actorFor(seller), "purchase");
        return say(message);
      }
      if (bay) {
        const bus = life.bus(bay);
        if (!bus)
          return say("Wait for the yellow " + routes[bay.route]!.name + " bus");
        if (!wallet.board(bus)) return say("Fare · ₦" + fare);
        origin = root.position.clone();
        input.audio?.board(true);
        entry = 0.78;
        physics.primary.setSeated(true, origin);
        return say("Fare paid · ₦" + wallet.balance + " left");
      }
      const neighbour = life.closest(foot());
      if (neighbour) {
        yaw = Math.atan2(foot().x - neighbour.x, foot().z - neighbour.z);
        reply = 1.48;
        const actor = life.actorFor(neighbour);
        const delta = new T.Vector3(
          neighbour.x - foot().x,
          0,
          neighbour.z - foot().z,
        );
        const distance = delta.length();
        if (
          distance > 0.01 &&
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
    const seat = new T.Vector3(
      -data.seat[0]!,
      data.seat[1]! - 0.977,
      -data.seat[2]! + 0.085,
    );
    boarding = {
      time: 0,
      start,
      seat,
      angle: wrap(root.rotation.y - vehicleYaw(motor.body)),
    };
    physics.primary.setSeated(true, motor.body.translation());
    yaw = vehicleYaw(motor.body);
    frame.attach(root);
    nextHud = 0;
  }
  let chaseLag = 0;
  let cameraDip = 0,
    cameraTurn = 0;
  const recoil = new T.Vector3();
  function impactActor(hit: Strike) {
    if (current || life.wallet.ride || lift.riding) return;
    if (hit.strength >= 3.55) {
      if (!balance.active) root.position.copy(foot()).y -= characterFootOffset;
      life.props.drop(root, false, true);
      meeting.clear();
      reply = 0;
      balance.hit(hit, new T.Vector3(travel.x, 0, travel.z));
      stopTravel();
      recoil.setScalar(0);
      physics.primary.suspend(true);
    } else if (!balance.active && hit.strength > 0.12) {
      if (hit.strength > 0.45)
        animation.react(hit.strength > 2.15 ? "Brace" : "Flinch");
      recoil.set(hit.x, 0, hit.z).multiplyScalar(hit.strength * 0.68);
    }
  }
  function consumeInput() {
    nearest = undefined;
    const at = foot();
    let dist = 3.85;
    for (const v of vehicles) {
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
    yaw += input.look;
    input.look = 0;
  }
  function step(dt: number) {
    clock += dt;
    minute = advanceClock(minute, dt);
    consumeInput();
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
    entry = Math.max(0, entry - dt);
    const forward = Number(keys.has("KeyW")) - Number(keys.has("KeyS"));
    const strafe = Number(keys.has(bindings.right)) - Number(keys.has(bindings.left));
    let motion = { x: 0, z: 0, jump: input.jump && !current };
    input.jump = false;
    if (lift.update(dt)) {
      input.audio?.interact("switch");
      yaw = Math.PI;
      say(
        hotel.car.position.y > 0
          ? "Floor 6 · Room 601 to your left"
          : "Lobby · Grand Court ahead",
      );
    }
    const start = foot();
    response(
      dt,
      bus ?? current?.motor.body.translation() ?? start,
      current?.motor.speed() ?? walkSpeed,
    );
    if (lift.riding || displacement || wanted.custody) motion.jump = false;
    if (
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
        keys.has("KeyC"),
        keys.has("ShiftLeft") || keys.has("ShiftRight"),
      );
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
      const climbing =
        !life.props.held &&
        meeting.state === "none" &&
        vault.tick(
          dt,
          yaw,
          walkSpeed,
          motion.jump,
          strafe + (input.stick?.right ?? 0),
          forward < 0 || keys.has("KeyX"),
        );
      if (climbing) motion.jump = false;
      gear.tick(
        dt,
        keys,
        !climbing && !life.props.held && !greeting && meeting.state === "none",
      );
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
          (keys.has(bindings.dodge) || fight.combo.evade > 0)
        ) {
          fight.opponent = undefined;
          fight.tick(
            dt,
            new Set([...keys].filter((k) => k === bindings.dodge || k === bindings.left)),
            start,
            yaw,
            walkSpeed,
            goal,
          );
        } else if (fight.attention > 0 || fight.guard > 0.001) fight.reset();
      } else if (fight.attention > 0) fight.reset();
      motion = momentum.advance(
        dt,
        { ...goal, jump: motion.jump },
        physics.primary.isGrounded || clock - lastGround < 0.09,
      );
    } else {
      gear.tick(dt, keys, false);
      stopTravel();
      if (fight.attention > 0 || fight.guard > 0.001) fight.reset();
    }
    gear.update(dt);
    if (gear.shot || gear.tool) {
      gear.fire(new T.Vector3(start.x, start.y - characterFootOffset, start.z),
        yaw, input.pitch, walkSpeed);
    }
    for (const v of vehicles) {
      v.motor.prepare(
        dt,
        gear.emp.has(v)
          ? parked
          : v === current && !handover() && !wanted.custody
            ? {
                forward,
                strafe: Math.max(
                  -1,
                  Math.min(
                    1,
                    strafe +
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
        1,
      );
    }
    keys.sampled?.();
    const focus = bus ?? current?.motor.body.translation() ?? start;
    motion.x += recoil.x;
    motion.z += recoil.z;
    recoil.multiplyScalar(Math.exp(-dt * 6.5));
    life.step(
      dt,
      focus,
      current || bus ? undefined : start,
      vehicles.map((v, id) => {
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
      }),
      density(),
      conditions,
      vault.active || custody.locked || current || bus || lift.riding
        ? undefined
        : { p: start, v: motion, hit: impactActor, down: balance.active },
      (input.physicsQuality ?? (compact ? "low" : "high")) === "high" ? 3 : 1,
    );
    if (balance.active) {
      balance.step(dt);
      physics.primary.move(
        balance.feet.clone().add(new T.Vector3(0, characterFootOffset, 0)),
      );
      if (!balance.active) {
        physics.primary.suspend(false);
        animation.reset();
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
      if (next) say("Pavement blocked · Trying " + next.name + " at no extra fare");
      const bay = wallet.requested;
      if (bay && bus.stopId === bay.id && bus.dwell > 0 && entry <= 0) {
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
          if (wallet.alight(physics.canPlaceCharacter(p, physics.primary))) {
            input.audio?.board(true);
            leave(p);
            say(bay.name + " · Mind the traffic");
            break;
          }
        }
      }
    }
    if (custody.locked) motion = { ...custody.order, jump: false };
    physics.step(dt, motion);
    if (motion.jump && !bus) lastGround = -1;
    if (physics.primary.isGrounded) lastGround = clock;
    if (!current && !bus && !lift.riding && !balance.active) {
      const p = foot();
      travel.x = (p.x - start.x) / dt;
      travel.z = (p.z - start.z) / dt;
      walkSpeed = Math.hypot(travel.x, travel.z);
      momentum.resolved(travel.x, travel.z, physics.primary.isGrounded);
      if (
        physics.primary.landingSpeed > 4.3 &&
        physics.primary.landingSpeed < 8.2 &&
        walkSpeed > 3.5 &&
        !custody.locked &&
        !life.props.held &&
        vault.tick(dt, yaw, walkSpeed, false, 0, false, false, true)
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
          strength: landing(physics.primary.landingSpeed, normal?.y),
        });
      }
    }
    const walking = !current && !bus && !lift.riding && !balance.active && !custody.locked;
    if (walking && !physics.primary.isGrounded) air += dt;
    else {
      if (walking && air > 0.24) input.audio?.land(air);
      air = 0;
    }
    if (walking && physics.primary.isGrounded && walkSpeed > 0.3) {
      const gait = strideGait(walkSpeed);
      const hit = feet.advance(gait, dt, walkSpeed / (gait === "sprint" ? 5.3 : gait === "walk" ? 1.5 : 2.7), strideRate(walkSpeed));
      if (hit) input.audio?.footstep(hit, ground(foot()));
    } else feet.stop();
    for (const v of vehicles) {
      const { motor, frame } = v;
      frame.quaternion.copy(motor.body.rotation());
      frame.position
        .set(0, -chassisHeight, 0)
        .applyQuaternion(frame.quaternion)
        .add(motor.body.translation());
      const impact = v.motor.impact();
      if (impact) v.condition = applyImpact(v.condition, impact);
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
        clip?.restore();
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
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.12, (now - last) / 1000));
    last = now;
    if (input.paused) {
      simulation.reset();
      return;
    }
    updateQuality();
    if (input.weather === "evening") {
      input.setMinute = 18 * 60;
      input.weather = "day";
    }
    minute = input.setMinute ?? minute;
    input.setMinute = undefined;
    const cycle = skyState(minute);
    conditions =
      input.weather === "rain"
        ? "rain"
        : cycle.night > 0.22
          ? "evening"
          : "day";

    life.props.clearPose();
    meeting.restore();
    custody.restore();
    vault.layer.restore();
    gear.layer.restore();
    fight.layer.restore();
    displacement?.pair?.restore();
    driverTake?.restore();
    if (input.reset || input.suite) {
      vault.reset();
      gear.reset();
      fight.reset();
      greeting = undefined;
      balance.reset();
      physics.primary.suspend(false);
      recoil.setScalar(0);
      cameraTurn = cameraDip = 0;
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
      displacement?.clip?.restore();
      displacement = undefined;
      custody.reset();
      for (const u of patrols) u.crew.dispose();
      wanted.reset();
      wanted.reports = 0;
      dispatch = plan = 0;
      orders.clear();
      for (const u of patrols)
        for (const lamp of u.lamps) (lamp.material as T.Material).dispose();
      patrols.length = 0;
      input.bond = false;
      input.surrender = false;
      life.reset(density());
      entry = reply = 0;
      const suite = input.suite;
      input.suite = false;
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
      for (const extra of vehicles.splice(parking.length)) {
        extra.motor.dispose();
        world.remove(extra.frame);
        extra.frame.traverse((o) => {
          if (o instanceof T.InstancedMesh) o.dispose();
        });
      }
      root.rotation.y = yaw = Math.PI;
      animation.reset();
      input.stick = undefined;
      for (const v of vehicles) {
        v.motor.body.setTranslation(v.at, true);
        v.motor.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        v.motor.parkAt(v.at, v.angle);
        v.condition = freshCondition();
        v.taken = false;
      }
      say(suite ? "Room 601 · Lift to your right" : "Kalos Grand");
    }
    const building = rooms.update(
      current?.frame.position ?? foot(),
      dt,
      cycle.night,
    );
    venue = building.inside;
    if (venue && !seen.has(venue.code)) {
      seen.add(venue.code);
      say("Discovered · " + venue.name);
    }
    simulation.advance(dt, step);
    for (const v of vehicles) {
      const { motor, rig } = v;
      v.brakes.visible = motor.telemetry.braking > 200;
      for (const { mount, wheel, base, index } of v.wheels) {
        const w = motor.telemetry.wheels[index]!;
        mount.position.y = base + w.compression;
        mount.rotation.y = w.steer;
        wheel.rotation.x = w.spin;
      }
      v.door = Math.max(0, v.door - dt);
      const door = rig.doors.find((d) => d.door.name === "door_front_left");
      if (door && v !== current && v !== displacement?.v)
        door.door.rotation.y =
          Math.sin((v.door / 0.55) * Math.PI) *
          T.MathUtils.degToRad(door.angle);
    }
    // Draw only the portion of the exit still in progress.
    if (displacement) {
      const d = displacement,
        { v, person, clip, exit } = d,
        { root: driver, anim } = person.view;
      const duration = d.pair ? releaseAt : travelSeconds;
      const phase = takeoverPhase(d.time);
      clip?.restore();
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
      let seatRoot: T.Vector3 | undefined;
      if (clip && hinge && v.rig.cabin) {
        clip.apply(
          v.frame,
          v.rig.cabin,
          v.rig.cabin.hip,
          hinge.door,
          d.pair ? (travelSeconds * phase.source) / 5.8 : d.time,
          true,
          exit,
          0,
          dt,
          true,
          0,
          false,
          !!d.pair,
        );
      } else {
        const seat = v.data.seat;
        seatRoot = new T.Vector3(
          -seat[0]!,
          seat[1]! - 0.977,
          -seat[2]! + 0.085,
        );
        if (!d.pair) {
          const pose = boardingPose(
            boardSeconds * (1 - t),
            exit,
            seatRoot,
            v.data.dimensions.width,
          );
          driver.position.copy(pose.pos);
          driver.rotation.set(pose.lean, pose.yaw, 0);
        }
      }
      d.pair?.driverPose(d.time, seatRoot);
    }
    // Recompute the new seat pose in the same frame as the transfer.
    const progress = boarding ? boarding.time / travelSeconds : 1;
    const poseTime = boardSeconds * (boarding?.exit ? 1 - progress : progress);
    const takeTime = boarding?.time ?? travelSeconds;
    const cabinPose =
      driverTake && current?.rig.cabin
        ? doorTravel(takeTime, !!boarding?.exit)
        : undefined;
    const pose =
      boarding && current
        ? boardingPose(
            poseTime,
            boarding.start,
            boarding.seat,
            current.data.dimensions.width,
          )
        : undefined;
    if (current) {
      const hinge = current.rig.doors.find(
        (d) => d.door.name === "door_front_left",
      );
      const normal = cabinPose?.door ?? pose?.door ?? 0;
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
      legs.reset();
    }
    const bus = life.wallet.ride;
    if (bus) {
      yaw += wrap(bus.yaw + Math.PI - yaw) * (1 - Math.exp(-dt * 4.5));
      root.position.set(
        bus.x - 0.43 * bus.dz - 0.5 * bus.dx,
        elevation(bus.x, bus.z) + 0.32,
        bus.z + 0.43 * bus.dx - 0.5 * bus.dz,
      );
      root.position.lerp(origin, T.MathUtils.smoothstep(entry, 0, 0.78));
      root.rotation.y = bus.yaw + Math.PI;
      animation.update(
        dt,
        entry > 0.3 ? 1.65 : 0,
        true,
        entry > 0.3 ? "Stroll" : "Sit",
      );
    } else if (current) {
      const a = vehicleYaw(current.motor.body);
      const handling = current.motor.telemetry;
      const lead = reduced || boarding ? 0 : cornerLead(handling);
      const follow = 9.8 - 4 * Math.min(1, Math.abs(handling.slip) * 2);
      yaw += wrap(a + lead - yaw) * (1 - Math.exp(-dt * follow));
      const { cabin, rim } = current.rig;
      const steer = current.motor.telemetry.wheels[0]?.steer ?? 0;
      if (rim) rim.rotation.z = -T.MathUtils.clamp(steer * 1.55, -0.68, 0.68);
      const hinge = current.rig.doors.find(
        (d) => d.door.name === "door_front_left",
      );
      if (driverTake && cabinPose && cabin && hinge) {
        const exit = !!boarding?.exit;
        animation.update(
          dt,
          0,
          true,
          cabinPose.inside > 0.4 ? "Sit" : undefined,
        );
        animation.layer(dt, cabinPose.grip > 0.5 ? "Steer" : undefined);
        driverTake.apply(
          current.frame,
          cabin,
          cabin.hip,
          hinge.door,
          takeTime,
          exit,
          boarding?.start ?? new T.Vector3(),
          boarding?.angle ?? 0,
          dt,
          true,
          steer,
          keys.has("KeyS"),
          boarding?.shared !== undefined,
        );
        root.userData.motion =
          takeTime >= travelSeconds ? "Sit" : exit ? "Exit" : "Enter";
      } else {
        if (pose && boarding) {
          root.position.copy(pose.pos);
          root.rotation.set(
            pose.lean,
            pose.yaw +
              wrap(boarding.angle - 1.43) *
                (1 - T.MathUtils.smoothstep(poseTime, 0, 0.48)),
            0,
            "YXZ",
          );
          root.scale.setScalar(1 - 0.04 * pose.blend);
          animation.update(
            dt,
            poseTime < 0.32 ? 1.4 : 0,
            true,
            pose.seated ? "Sit" : poseTime > 0.32 ? "Reach" : undefined,
          );
        } else animation.update(dt, 0, true, "Sit");

        const seated = poseTime >= boardSeconds;
        animation.layer(
          dt,
          seated ? "Steer" : boarding?.exit ? "Exit" : "Enter",
          seated
            ? undefined
            : boarding?.exit
              ? 1 - poseTime / boardSeconds
              : poseTime / boardSeconds,
        );
        legs.fit(poseTime);
        const data = current.data;
        ik.vehicle(
          current.frame,
          new T.Vector3(
            -data.seat[0]!,
            data.seat[1]! - 0.977,
            -data.seat[2]! + 0.085,
          ),
          hinge?.door,
          poseTime,
          current.motor.telemetry.wheels[0]?.steer ?? 0,
          keys.has("KeyS"),
          dt,
        );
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
      const dy = wrap(
        (custody.locked
          ? custody.heading
          : fight.opponent &&
              fight.attention > 0 &&
              Math.abs(wrap(facing(root.position, fight.opponent) - yaw)) < 1.48
            ? facing(root.position, fight.opponent)
            : yaw) - root.rotation.y,
      );
      root.rotation.y += dy * (1 - Math.exp(-dt * 14));
      if (walkSpeed < 0.1 && !reply && Math.abs(dy) > 0.22)
        animation.react(dy > 0 ? "TurnL" : "TurnR");
      animation.update(
        dt,
        walkSpeed,
        lift.riding || physics.primary.isGrounded || clock - lastGround < 0.125,
        reply > 0 && walkSpeed < 0.2 && meeting.state === "none"
          ? reach
            ? "Reach"
            : "Nod"
          : undefined,
        walkSpeed > 0.3 && physics.primary.isGrounded ? feet.phase : undefined,
        false,
        travel,
      );
      animation.layer(
        dt,
        reply > 0 && !reach && walkSpeed < 0.2 && meeting.state === "none"
          ? "Wave"
          : undefined,
      );
      if (lift.riding)
        ik.ground(() => grandY + hotel.car.position.y + 0.038, hotel.car);
      else if (physics.primary.isGrounded && walkSpeed < 0.19)
        ik.ground(terrain);
      life.props.pose(root, dt);
    }
    custody.draw(dt, patrols, terrain);
    vault.draw(root);
    if (custody.riding && custody.car)
      yaw +=
        wrap(vehicleYaw(custody.car.motor.body) - yaw) *
        (1 - Math.exp(-dt * 3));
    const target = (
      (custody.stage === "Transport"
        ? custody.car?.frame.position
        : undefined) ??
      current?.frame.position ??
      (balance.active ? balance.feet : root.position)
    ).clone();
    cameraDip = T.MathUtils.damp(cameraDip, balance.active ? 0.5 : 0, 5, dt);
    canvas.dataset.balance = balance.state;
    const { x, z } = target;
    if (target.y < -3) input.reset = true;
    const inside = inHotel(target);
    input.audio?.island(input.volume ?? 0.72, inside, cycle.night > 0.22,
      current && !boarding?.exit && poseTime >= boardSeconds ? current.motor.telemetry : undefined,
      bus?.speed);
    exterior.visible = !inside || (target.y < grandY + 4 && z > grandZ + 5);
    if (exterior.visible) street.update(0, false, target);
    const wet = input.weather === "rain";
    rain.visible = wet && !inside && !venue;
    if (wet) {
      rain.position.set(x, target.y + 3, z);
      for (let i = 1; i < rainPos.length; i += 3)
        rainPos[i] = ((rainPos[i]! + 18 - dt * 8) % 12) - 6;
      rainPoints.attributes.position!.needsUpdate = true;
    }
    lighting.prepare(cycle, target, wet);
    const activity = exterior.visible
      ? life.draw(dt, target, !!grading, cam, conditions, lighting.car)
      : undefined;
    meeting.update(
      dt,
      !current && !bus && !lift.riding && exterior.visible,
      walkSpeed > 0.32 || clock - lastGround > 0.17,
    );
    for (const v of vehicles)
      v.frame.visible =
        exterior.visible &&
        v.frame.position.distanceToSquared(target) < (gl ? 180 : 78) ** 2;
    if (
      renderer instanceof T.WebGLRenderer &&
      (handover() ||
        (activity && clock >= nextShadow) ||
        lastShadow.distanceToSquared(target) > 0.0025)
    ) {
      renderer.shadowMap.needsUpdate = true;
      lastShadow.copy(target);
      nextShadow = clock + (grading ? 0.08 : 0.16);
    }
    target.y += current ? 1.24 : 1.29 - cameraDip;

    const high = target.y > grandY + guestY;
    const cabin = inside && Math.abs(x - grandX) < 1.84 && z < grandZ - 2.1;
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
          : (pose?.camera ?? 0);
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
          ? 1 - T.MathUtils.smoothstep(poseTime, 0, cabinPose ? 0.38 : 0.72)
          : 0;
    if (current && pose) {
      const driver = current.frame.localToWorld(new T.Vector3(1.1, 0.92, 0));
      target.lerp(driver, orbit);

      const initial = current.frame.localToWorld(boarding!.start.clone());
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
    const newFov = T.MathUtils.damp(
      cam.fov,
      57 + pace * 8 - gear.aim * 9,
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
        : custody.stage === "Transport"
          ? 8.2
          : custody.locked && !venue
            ? 5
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
    cameraTurn = T.MathUtils.damp(cameraTurn, 0, 4, dt);
    const cameraYaw =
      (custody.stage === "Apprehend" ||
      custody.stage === "Restrain" ||
      custody.stage === "Surrender"
        ? custody.angle + 1.15
        : yaw) +
      (shared !== undefined ? 0.85 : 1.27) * orbit +
      cameraTurn;
    const dir = new T.Vector3(
      Math.sin(cameraYaw),
      input.pitch +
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
    if (!current && !custody.locked && gear.aim > 0.01) {
      const offset = new T.Vector3(0.59, 0.24, 0)
        .applyAxisAngle(new T.Vector3(0, 1, 0), yaw)
        .multiplyScalar(gear.aim);
      if (
        physics.firstFixedHit(
          target,
          offset.clone().normalize(),
          offset.length(),
        ) === undefined
      )
        target.add(offset);
    }
    const distanceToEye = boom.reach(target, dir, distCam, dt,
      !!(custody.locked || bus || balance.active || displacement),current?.motor.body);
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
    cam.lookAt(target);
    const standing =
      !custody.locked &&
      !balance.active &&
      !bus &&
      !current &&
      !displacement &&
      !lift.riding;
    const drawGear = () => gear.draw(dt, root, cam, standing, walkSpeed);
    if (
      standing &&
      !vault.active &&
      (gear.tool || fight.combo.evade > 0) &&
      fight.guard > 0.002
    )
      fight.draw(root, drawGear);
    else {
      if (standing && !vault.active && !gear.item) fight.draw(root);
      drawGear();
    }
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
    wave(clock);
    sky(cam.position, clock, cycle, wet);
    if (current) {
      const { width, height, length } = current.data.dimensions;
      lighting.car(current.frame, width, height, length, true);
    }
    lighting.draw(target, cam, current?.frame);
    debug?.update();
    present();
    if (clock >= nextHud) {
      nextHud = clock + 0.16;
      let road = "West Island",
        d = 50;
      for (const r of networks)
        if (r.district === "west")
          for (const [u, v] of r.v) {
            const a = Math.hypot(x - u, z - v);
            if (a < d) {
              d = a;
              road = r.name;
            }
          }
      if (Math.abs(x - 928) < 32 && Math.abs(z - 4119) < 24)
        road = "Kalos Grand";
      const destination = lift.prompt();
      if (inside) {
        road = cabin
          ? "Kalos Grand · Lift"
          : high
            ? "Kalos Grand · Floor 6"
            : "Kalos Grand · Lobby";
      }
      canvas.dataset.y = root.position.y.toFixed(2);
      const km = Math.round((bus?.speed ?? current?.motor.speed() ?? 0) * 3.6);
      const bay = !inside && !current && !bus ? life.atStop(foot()) : undefined;
      const shop =
        !inside && !current && !bus ? life.market(foot()) : undefined;
      const wallet = life.wallet;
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
      canvas.dataset.direction =
        current || bus ? "seated" : (root.userData.direction ?? "idle");
      canvas.dataset.cabin = driverTake ? "fbx" : "standard";
      canvas.dataset.passenger = passenger?.state ?? "none";
      canvas.dataset.personalZ = vehicles[0]!.motor.body.translation().z.toFixed(2);
      canvas.dataset.grounded = String(physics.primary.isGrounded);
      canvas.dataset.cash = String(wallet.balance);
      canvas.dataset.items = String(wallet.basket.length);
      canvas.dataset.vehicle = current?.id ?? displacement?.v.id ?? "";
      canvas.dataset.theft = String(wanted.reports);
      canvas.dataset.custody = custody.stage;
      canvas.dataset.wanted = String(wanted.level);
      canvas.dataset.dispatch = wanted.phase;
      canvas.dataset.cases = String(wanted.cases.length);
      canvas.dataset.units = String(patrols.filter((u) => u.active).length);
      canvas.dataset.control = displacement
        ? "yielding"
        : current?.taken
          ? "taken"
          : "normal";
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
      canvas.dataset.rpm = String(Math.round(current?.motor.telemetry.rpm ?? 0));
      canvas.dataset.motion = root.userData.motion;
      canvas.dataset.speed = String(km);
      canvas.dataset.steering = String(current?.motor.telemetry.raw ?? 0);
      canvas.dataset.braking = (current?.motor.telemetry.pressure ?? 0).toFixed(
        2,
      );
      canvas.dataset.handbrake = (current?.motor.telemetry.hand ?? 0).toFixed(
        2,
      );
      canvas.dataset.traffic = String(activity?.cars ?? 0);
      canvas.dataset.residents = String(activity?.walkers ?? 0);
      canvas.dataset.crossing = String(activity?.walking ?? 0);
      canvas.dataset.stopped = String(activity?.stopped ?? 0);
      canvas.dataset.density = density();
      const pin = input.pin
        ? destinations.find((p) => p.code === input.pin)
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
      canvas.dataset.venue = venue?.code ?? "";
      canvas.dataset.visited = String(seen.size);
      hud({
        traverse:
          !current && !custody.locked ? (vault.label ?? vault.hint) : undefined,
        device:
          standing && gear.item
            ? gear.item.name + " · " + gear.status + " · " + gear.energy + "%"
            : undefined,
        ranged: !!gear.item && !gear.item.melee,
        aim: standing ? gear.aim : 0,
        spread: Math.round(7 + walkSpeed + gear.kick * 9),
        combat: fight.label,
        field: custody.locked
          ? custody.stage
          : custody.onFoot
            ? "Foot pursuit"
            : undefined,
        yieldNear: custody.near && !custody.locked,
        law: wanted.bulletin(
          patrols.filter((u) => u.active).map((u) => u.v.frame.position),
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
        road: venue?.name ?? road,
        cars: vehicles
          .filter((v) => !patrols.some((u) => u.active && u.v === v))
          .map((v) => [v.frame.position.x, v.frame.position.z]),
        mode: custody.locked
          ? "Marine Police · " + custody.stage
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
        action: custody.locked
          ? custody.stage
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
                : venue
                  ? atCounter(venue, foot())
                    ? venue.kind === "police" && wanted.level
                      ? "Give statement"
                      : venue.sale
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
                              : "Find car"),
        speed: current || bus ? km + " km/h" : "On foot",
        hint:
          custody.stage === "Detention"
            ? "Release in " +
              Math.ceil(12 - custody.time) +
              "s · Wait free or post refundable bail"
            : custody.locked && until <= clock
              ? "Case #" +
                wanted.cases[0]?.id +
                " · " +
                (custody.stage === "Transport"
                  ? "In transit"
                  : custody.stage === "Release"
                    ? "Pending review"
                    : "In custody")
              : until > clock
                ? alert
                : venue
                  ? venue.sale
                    ? venue.sale[0] +
                      " · ₦" +
                      venue.sale[1] +
                      " / ₦" +
                      wallet.balance
                    : venue.code + " · Walk to the desk"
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
                          ? bay.name + " · ₦" + fare + "  /  ₦" + wallet.balance
                          : inside
                            ? cabin
                              ? lift.riding
                                ? "Lift in motion"
                                : "Select your destination"
                              : high
                                ? "Room 601 · Follow the runner to the lift"
                                : lift.moving
                                  ? "Lift called"
                                  : "Lift to floor 6 · Grand Court outside"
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
                                  : "Cars at Kalos Grand · " +
                                    Math.round(Math.hypot(928 - x, 4121 - z)) +
                                    " m",
      });
    }
  }
  input.checkpoint = (restore) => {
    if (!input.paused || current || life.wallet.ride || handover() || lift.riding ||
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
      writeIsland(store, { version: 1, actor: "charles", x,y,z,yaw, minute,
        car: {id:"WI-P0", x:at.x,y:at.y,z:at.z,yaw:vehicleYaw(body),condition:personal.condition},
        rain: input.weather === "rain", seen: [...seen], pin: input.pin ?? "",
        wallet: life.wallet.snapshot() });
      return "West Island saved · " + skyState(minute).label;
    }
    const {data, recovered} = readIsland(store);
    const point = new T.Vector3(data.x,data.y,data.z);
    const floor = physics.firstFixedHit(point, down, characterFootOffset + 0.18);
    if (floor === undefined || Math.abs(floor-characterFootOffset) > 0.18)
      throw Error("Saved ground unavailable. Current session unchanged.");
    point.y += characterFootOffset + 0.02 - floor;
    if (!physics.canPlaceCharacter(point, physics.primary))
      throw Error("Saved spot blocked. Move the obstruction and try again.");
    const ids = new Set(places.map(p => p.code));
    if (data.seen.some(id => !ids.has(id)) || (data.pin && !destinations.some(p=>p.code===data.pin)))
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
    }
    seen.clear();
    for (const id of data.seen) seen.add(id);
    input.pin = data.pin;
    input.weather = data.rain ? "rain" : "day";
    minute = data.minute;
    input.setMinute = undefined;
    life.wallet.restore(data.wallet);
    yaw = data.yaw;
    leave(point);
    animation.reset();
    return (recovered ? "Recovered previous save" : "West Island restored") + " · " + skyState(minute).label;
  };
  raf = requestAnimationFrame(frame);
  return () => {
    input.route = undefined;
    input.checkpoint = undefined;
    cancelAnimationFrame(raf);
    custody.reset();
    for (const u of patrols) u.crew.dispose();
    wanted.reset();
    balance.reset();
    life.crowd.reset();
    rooms.dispose();
    life.dispose();
    animation.dispose();
    debug?.dispose();
    physics.dispose();
    street.dispose();
    removeGrain?.();
    grading?.dispose();
    gear.dispose();
    disposeMeshScene(world);
    sun.shadow.dispose();
    renderer.dispose();
  };
}
