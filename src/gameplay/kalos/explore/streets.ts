import { driveTraffic, tyreState } from "./trafficTyres";
import { streetSpace } from "./socialSpace";
import {commuterSlots} from "./householdTravel";
import { mountPhone } from "./weapon-grip";
import {localTraffic} from "./local-traffic";
import {junctionTraffic} from "./junction-traffic";
import { fromExport, type VehicleSpec } from "../../vehicles/handling";
import { perceive } from "./minds";
import { fitShuttle, slide } from "./danfo";
import { PoseLayer, reach, restHands } from "./pose";
import { driverSide, transfer } from "./access";
import { physicalStreet } from "./physicalStreet";
import { crowdPhysics, type Walker } from "./crowdPhysics";
import { seatFade } from "./boarding";
import { fitStreet } from "./streetFurniture";
import { markets, trading } from "./economy";
import * as T from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";
import { createSkin, neighbourRecipe } from "../../kalagun/cast/model";
import { performResident as perform } from "../../kalagun/cast/performance";
import {look} from "./identity";
import { creatorRig, parked, platform } from "../models/creator";
import { elevation } from "../roads";
import { surface } from "../motor";
import { batch, cube, pole, stone } from "../street";
import {
  motorRoutes,
  giveWay,
  traffic,
  pose,
  signals,
  routes,
  stops,
  type Place,
  type Obstacle,
  type Driver,
  type Density,
} from "./flow";
import {
  advancePeople,
  closest,
  greet,
  population,
  resident,
  type Resident,
} from "./publicLife";

const distance = (a: Place, b: Place) =>
  Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);
function furniture(group: T.Group) {
  const b = batch(group),
    lights: { axis: number; red: T.Mesh; green: T.Mesh }[] = [];
  for (const [axis, j] of signals.entries())
    for (const dir of [-1, 1]) {
      const p = pose(j - 11 * dir, dir, axis === 0 ? 8.65 : 7.1);
      b.set(p.x, p.z, p.yaw + Math.PI);
      b.add(0, 1.9, 0, 0.15, 3.8, 0.15, "#334648", pole);
      b.add(0, 3.7, 0, 0.65, 1.43, 0.42, "#222531");
      const lamp = (y: number, color: string) => {
        const mesh = new T.Mesh(
          new T.CircleGeometry(0.227, 14),
          new T.MeshBasicMaterial({ color, toneMapped: false }),
        );
        b.attach(mesh, 0, y, 0.222);
        return mesh;
      };
      lights.push({
        axis,
        red: lamp(4, "#ff2416"),
        green: lamp(3.4, "#36ff97"),
      });
      const mark = pose(j - 10.1 * dir, dir, 2.55);
      b.set(mark.x, mark.z, mark.yaw, true);
      b.add(0, 0.05, 0, 4.8, 0.015, 0.24, "#fff2c5");
    }
  b.finish();
  return (axis: number) => {
    for (const l of lights) {
      l.green.visible = l.axis === axis;
      l.red.visible = !l.green.visible;
    }
  };
}
const paints = [
  "#a93928",
  "#184956",
  "#d1ceba",
  "#454150",
  "#70919b",
  "#b6aca1",
  "#2a3944",
];
const trafficPaint = (c: Driver) =>
  c.model === 8 || c.model === 9
    ? "#ffb412"
    : paints[(c.id * 5) % paints.length]!;
function vehicle(
  c: Driver,
  paint: string,
  distant: boolean,
  finish?: (root: T.Group) => void,
) {
  if (distant) {
    const root = new T.Group();
    const shell = parked(c.model, paint);
    shell.castShadow = false;
    root.add(shell);
    return { rig: { root, wheels: [] }, brakes: new T.Group(), used: false };
  }
  const service=c.model===8 && c.dir===-1;
  const rig = creatorRig(c.model,paint,true,undefined,service);
  if(service)fitShuttle(rig);
  finish?.(rig.root);
  const data = platform(c.model),
    [x, y, z] = data.drive.seat as [number, number, number];
  const driver = new T.Group();
  rig.root.add(driver);
  const brakes = new T.Group(),
    b = batch(driver);
  b.set(0, 0, 0, false, 0);
  b.add(x, y + 0.29, z, 0.43, 0.56, 0.32, "#3c5169", stone);
  b.add(x, y + 0.58, z + 0.03, 0.234, 0.294, 0.242, "#653922", stone);
  b.add(x, y + 0.67, z + 0.016, 0.244, 0.153, 0.25, "#201a1c", stone);
  for (const side of [-1, 1]) {
    if (c.model === 8 && (!service || side<0))
      for (const h of [0.83, 0.96])
        b.add(
          side * data.width * 0.5,
          h,
          0,
          0.022,
          0.08,
          data.length * 0.91,
          "#252326",
          cube,
        );
    const brake = new T.Mesh(
      new T.BoxGeometry(0.26, 0.11, 0.055),
      new T.MeshBasicMaterial({ color: "#ff3011", toneMapped: false }),
    );
    brake.position.set(
      data.width * 0.34 * side,
      data.height * 0.46,
      -data.length * 0.5,
    );
    brakes.add(brake);
  }
  b.finish();
  const shade = new T.Mesh(
    new T.PlaneGeometry(data.width * 1.06, data.length * 0.96).rotateX(
      -Math.PI / 2,
    ),
    new T.MeshBasicMaterial({
      color: "#191422",
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
  );
  shade.position.y = 0.04;
  rig.root.add(brakes, shade);
  return { rig, driver, brakes, used: false };
}
function actor(p: Resident) {
  const profile = look("WI-STREET-"+p.id,p.role);
  const { root } = createSkin(neighbourRecipe(profile), p.name),
    anim = perform(root, p.id * 0.23, seatFade);
  anim.reset();
  root.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = true;
  });
  const phone = new T.Mesh(
    new T.BoxGeometry(0.068, 0.137, 0.014),
    new T.MeshStandardMaterial({ color: 0x1d2932, roughness: 0.4 }),
  );
  phone.visible = false;
  mountPhone(root,phone);
  const bag=p.role==="shop"?new T.Mesh(new T.BoxGeometry(.245,.28,.15),new T.MeshLambertMaterial({color:0xd9b77a})):undefined;
  if(bag){root.add(bag);bag.visible=false;}
  const parcel =
    p.role === "porter"
      ? new T.Mesh(
          new T.BoxGeometry(0.49, 0.27, 0.31),
          new T.MeshStandardMaterial({ color: 0xb87942 }),
        )
      : undefined;
  if (parcel) {
    parcel.position.set(0, 0.98, -0.34);
    root.add(parcel);
  }
  return {
    root,
    anim,
    phone,
    bag,
    parcel,
    carry:parcel ? new PoseLayer() : undefined,
    elapsed: 0,
    alarm: false,
    seatTime: 0,
    lastX: p.x,
    lastZ: p.z,
    surface: new T.Vector3(Infinity, 0, Infinity),
  };
}
export function streets(
  exterior: T.Scene,
  physics: PhysicsWorld,
  paint?: (root: T.Group) => void,
) {
  const group = new T.Group();
  exterior.add(group);
  fitStreet(group);
  const props = physicalStreet(exterior, physics);
  const lights = furniture(group);
  const shuttles=new Map<number, ReturnType<typeof creatorRig>>();
  const models = new Map<string, ReturnType<typeof vehicle>[]>(),
    cast = new Map<number, ReturnType<typeof actor>>();
  // Only the immediate neighbourhood needs physics.
  const crowd = crowdPhysics(physics, cast);
  const social = streetSpace(physics);
  const tyres = new WeakMap<Driver, ReturnType<typeof tyreState>>();
  const bodies = new Map<number, RAPIER.RigidBody>();
  const rotation = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0);
  let junctions = junctionTraffic();
  let lines = motorRoutes.map((_, i) => commuterSlots(traffic("normal", i),i)),
    fleet = lines.flatMap((l) => l.cars),
    wallet = trading(),
    people = population(),
    first = true,
    time = 0;
  const deferred = motorRoutes.map(() => 0);
  function reset(density: Density) {
    for (const body of bodies.values()) physics.world.removeRigidBody(body);
    bodies.clear();
    crowd.reset();
    props.reset();
    for (const a of cast.values()) {
      a.root.visible = false;
      group.add(a.root);
      a.root.scale.setScalar(1);
      a.root.rotation.set(0, 0, 0);
      a.phone.visible = false;
      a.carry?.restore();
      a.surface.x = Infinity;
      a.seatTime = 0;
      a.anim.reset();
      a.elapsed = 0;
      a.alarm = false;
    }
    people = population();
    for (const [id, a] of cast)
      if (id >= people.length) {
        group.remove(a.root);
        a.anim.dispose();
        a.phone.geometry.dispose();
        a.phone.material.dispose();
        a.bag?.geometry.dispose();a.bag?.material.dispose();
        a.parcel?.geometry.dispose();
        a.parcel?.material.dispose();
        a.root.traverse((o) => {
          if (o instanceof T.SkinnedMesh) {
            o.skeleton.dispose();
            o.geometry.dispose();
            o.material.dispose();
          }
        });
        cast.delete(id);
      }
    lastNoise = -20;
    nextReaction = 0;
    away.clear();
    returned.clear();
    deferred.fill(0);
    junctions = junctionTraffic();
    lines = motorRoutes.map((_, i) => commuterSlots(traffic(density, i),i));
    fleet = lines.flatMap((l) => l.cars);
    wallet = trading();
    first = true;
    time = 0;
  }
  function nearby(
    id: number,
    p: Driver,
    focus: Place,
    dt: number,
    y: number,
    yaw: number,
    model: number,
    wet: number,
  ) {
    let body = bodies.get(id);
    if (distance(p, focus) > 48) {
      if (body) {
        physics.world.removeRigidBody(body);
        tyres.delete(p);
        bodies.delete(id);
      }
      return;
    }
    const pos = { x: p.x, y, z: p.z };
    rotation.setFromAxisAngle(up, yaw);
    if (!body) {
      body = physics.world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .enabledTranslations(true, false, true)
          .enabledRotations(false, true, false)
          .setCcdEnabled(true)
          .setLinvel(p.dx * p.speed, 0, p.dz * p.speed)
          .setTranslation(p.x, y, p.z)
          .setRotation(rotation),
      );
      const m = platform(model);
      physics.world.createCollider(
        RAPIER.ColliderDesc.cuboid(
          m.width * 0.48,
          m.height * 0.4,
          m.length * 0.49,
        )
          .setMass(fromExport(m.drive as VehicleSpec).mass)
          .setFriction(0.38)
          .setRestitution(0.12)
          .setSolverGroups(0x0004fff7),
        body,
      );
      bodies.set(id, body);
      tyres.set(p, { ...tyreState(), travel: p.travel });
    }
    const at = body.translation(),
      q = body.rotation(),
      state = tyres.get(p)!;
    const heading = 2 * Math.atan2(q.y, q.w);
    const dx = pos.x - at.x,
      dz = pos.z - at.z;
    const along = dx * p.dx + dz * p.dz;
    const route = motorRoutes[p.route]!;
    // Keep the cursor near the actual car when delayed or struck.
    if (!p.changingRoad && Math.abs(along) > 0.35)
      p.s = route.wrap(p.s - p.dir * T.MathUtils.clamp(along, -2, 2));
    const side = dx * p.dz - dz * p.dx;
    const desired =
      Math.atan2(p.dx, p.dz) + Math.atan2(side, 2.2 + 0.36 * p.speed);
    const error = Math.atan2(
      Math.sin(desired - heading),
      Math.cos(desired - heading),
    );
    body.setTranslation({ x: at.x, y, z: at.z }, true);
    driveTraffic(body, state, dt, heading, error, p.speed, p.half * 2, wet);
    p.travel = state.travel;
    p.steering = state.steer;
    if (state.settle > 0) {
      p.braking = true;
      p.speed = 0;
    }
    p.x = at.x;
    p.z = at.z;
    p.yaw = heading;
  }
  const ground = (c: Driver) =>
    elevation(c.x, c.z) + (!c.route && c.s < 275 ? surface(c.s) : 0.03);
  let lastNoise = -20,
    nextReaction = 0;
  const away = new Map<number, Resident>();
  const returned = new Map<number, Resident>();
  function notify(
    kind: string,
    at: Place,
    visible: (a: Place, b: Place) => boolean,
  ) {
    if (time - lastNoise < 0.45) return;
    lastNoise = time;
    const event = {
      x: at.x,
      z: at.z,
      kind,
      heard: false,
      strength:
        kind === "damage"
          ? 0.72
          : kind === "hijack" || kind === "pulse"
            ? 1.22
            : 1,
    };
    function sense(p: Resident | Driver, x: number, z: number) {
      const d = distance(p, at);
      if (d > 31) return;
      const dot = ((at.x - p.x) * x + (at.z - p.z) * z) / Math.max(0.01, d);
      perceive(p.brain, event, d, dot, () => visible(p, at));
    }
    for (const p of people)
      if (p.enabled && p.aboard < 0)
        sense(p, -Math.sin(p.yaw), -Math.cos(p.yaw));
    for (const c of fleet) if (c.enabled) sense(c, c.dx, c.dz);
  }
  function reactions(focus: Place, obstacles: Obstacle[]) {
    // A quiet street does no social scans. During an incident nearby agents
    // share warnings at 8 Hz. Keep checking anyone still away from their car.
    if (time < nextReaction || (time - lastNoise > 12 && !away.size)) return;
    nextReaction = time + 0.125;
    const locals = people.filter(
      (p) => p.enabled && p.aboard < 0 && distance(p, focus) < 65,
    );
    for (const p of locals) {
      const b = p.brain;
      if (
        !p.enabled ||
        p.aboard >= 0 ||
        b.warned ||
        (b.action !== "escape" && b.action !== "warn") ||
        b.memories[0]?.kind === "warn" ||
        crowd.held.has(p.id)
      )
        continue;
      b.warned = true;
      for (const q of locals)
        if (
          q.enabled &&
          q.aboard < 0 &&
          !q.brain.remaining &&
          distance(q, p) < 6
        )
          perceive(
            q.brain,
            { x: p.x, z: p.z, kind: "warn", strength: 0.72, heard: true },
            distance(q, p),
            1,
            () => true,
          );
    }
    for (const c of fleet) {
      if (c.evacuated >= 0) {
        const p = people[c.evacuated]!;
        if (!c.brain.remaining && !p.brain.remaining && !crowd.held.has(p.id)) {
          p.back = true;
          if (distance(p, p.a) < 0.24) {
            p.aboard = Number.MAX_SAFE_INTEGER;
            const view = cast.get(p.id);
            if (view) view.root.visible = false;
            away.delete(c.id);
            returned.set(c.id, p);
            c.evacuated = -1;
          }
        }
        continue;
      }
      if (
        !c.enabled ||
        c.model === 8 ||
        c.brain.action !== "evacuate" ||
        c.speed > 0.08 ||
        c.route !== 0 ||
        c.s < 12 ||
        c.s > 228 ||
        distance(c, focus) > 45
      )
        continue;
      const side = (d: number) => ({ x: c.x - c.dz * d, z: c.z + c.dx * d });
      const door = side(1.85);
      if (
        obstacles.some(
          (o) => distance(o, door) < (o.halfLength ?? o.radius) + 0.6,
        ) ||
        people.some((p) => p.enabled && p.aboard < 0 && distance(p, door) < 1)
      )
        continue;
      const previous = returned.get(c.id);
      const p = previous ?? resident(people.length, "walk", door, side(6));
      if (previous) {
        returned.delete(c.id);
        Object.assign(p, {
          ...door,
          a: door,
          b: side(6),
          back: false,
          aboard: -1,
          enabled: true,
        });
      }
      away.set(c.id, p);
      p.line = "Abeg, give me space!";
      p.brain = {
        ...c.brain,
        driving: false,
        action: "escape",
        memories: [...c.brain.memories],
      };
      c.evacuated = p.id;
      if (!previous) people.push(p);
    }
  }
  function step(
    dt: number,
    focus: Place,
    foot: Place | undefined,
    obstacles: Obstacle[],
    density: Density,
    weather: "day" | "rain" | "evening" = "day",
    walker?: Walker,
    minute = 780,
    visitors:Obstacle[]=[],
  ) {
    time += dt;
    obstacles.push(...visitors);
    const vehicles = fleet
      .filter((c) => c.enabled && c.speed > 0.08 && distance(c, focus) < 44)
      .map((c) => ({
        x: c.x,
        z: c.z,
        id: -1 - c.id,
        yaw: c.yaw,
        radius: 0.9,
        halfLength: c.half,
        vx: c.dx * c.speed,
        vz: c.dz * c.speed,
      }));
    reactions(focus, obstacles);
    const before=people.filter(p=>p.enabled&&p.aboard<0&&distance(p,focus)<58).map(p=>({p,x:p.x,z:p.z}));
    advancePeople(
      people,
      dt,
      focus,
      foot,
      [...obstacles, ...vehicles],
      lines.map((l) => l.walking),
      density,
      first,
      fleet.find((c) => c.dwell > 0 && distance(c, focus) < 20),
      weather,
      crowd.held,
      minute,
      social,
    );
    for(const {p,x,z} of before){
      const step=new T.Vector3(p.x-x,0,p.z-z),len=step.length();
      if(len<.0001||len>2)continue;
      const hit=physics.world.castShape({x,y:elevation(x,z)+1.04,z},new T.Quaternion(),step,new RAPIER.Capsule(.39,.29),0,1,false,RAPIER.QueryFilterFlags.EXCLUDE_SENSORS);
      if (hit) {
        p.x = x;
        p.z = z;
        p.pace = 0;
        // advancePeople resets its pedestrian timer on a proposed stride.
        // Keep physical stalls separate so an impassable route can turn back.
        p.stalled += dt;
        if (
          p.stalled > 2.6 &&
          p.role !== "cross" &&
          p.role !== "chat" &&
          !p.alarm
        ) {
          p.back = !p.back;
          p.stalled = 0;
        }
      } else p.stalled = 0;
    }
    const nearbyCars = [...obstacles, ...vehicles];
    const items = props.step(
      dt,
      focus,
      nearbyCars,
      walker?.down ? undefined : walker,
    );
    crowd.step(dt, people, focus, nearbyCars, walker, items);
    first = false;
    // One commuter takes the kerb seat on a leg. At the next stop
    // they walk back to the shelter before joining the new queue.
    for (const p of people)
      if (p.behind && !p.back && p.pause > 0 && distance(p, p.a) < 0.18) {
        p.behind = 0;
        p.role = "wait";
        p.back = false;
        p.b = routes[p.route]!.pose(stops[p.stop]!.s + 2, 1, -2);
        p.line = "I’m catching the next bus.";
      }
    for (const c of fleet) {
      if (!c.dwell) continue;
      const bay = stops[c.stopId]!;
      const seat = people.find((p) => p.aboard === c.id);
      if (seat && seat.stop !== bay.id && c.dwell > 0.42) {
        const r = routes[c.route]!;
        const start = r.pose(bay.s + 1.85, 1, -bay.curb - 0.64);
        seat.aboard = -1;
        seat.x = start.x;
        seat.z = start.z;
        seat.stop = bay.id;
        seat.a = start;
        seat.b = r.pose(bay.s + 8, 1, -bay.curb - 0.88);
        seat.back = false;
        seat.role = "walk";
        seat.behind = 1;
        seat.line = "Thanks, I’m getting off here.";
      } else if (!seat && c.dwell > 1.4 && c.dwell < 3.2) {
        const rider = people.find(
          (p) =>
            !crowd.held.has(p.id) &&
            p.stop === bay.id &&
            p.aboard < 0 &&
            p.role === "wait" &&
            !p.talk,
        );
        if (rider) rider.aboard = c.id;
      }
    }
    if (foot) obstacles.push({ ...foot, radius: 0.39 });
    // Human contact is solved once by the local crowd, not by infinite-mass capsules.
    for (const p of people)
      if (p.enabled && p.aboard < 0 && (p.walking || distance(p, focus) < 46))
        obstacles.push({
          x: p.x,
          z: p.z,
          radius: crowd.states.get(p.id)?.fall?.active ? 0.81 : 0.34,
        });
    localTraffic(lines,fleet,focus);
    const holds = giveWay(lines);
    junctions(lines, holds, obstacles, dt);
    for (const [index, line] of lines.entries()) {
      const local = index >= routes.length;
      const distant =
        local &&
        !line.cars.some(
          (c) => Math.abs(c.x - focus.x) < 170 && Math.abs(c.z - focus.z) < 170,
        );
      const interval = deferred[index]! + dt;
      if (distant && interval < 0.16) {
        deferred[index] = interval;
        continue;
      }
      deferred[index] = 0;
      line.update(
        interval,
        distant ? [] : obstacles,
        focus,
        density,
        !local && people.some((p) => p.route === index && p.walking),
        holds[index],
        weather === "rain" ? 1 : 0,
      );
    }
    for (const c of fleet)
      if (!c.enabled && bodies.has(c.id)) {
        physics.world.removeRigidBody(bodies.get(c.id)!);
        bodies.delete(c.id);
      } else if (c.enabled && (bodies.has(c.id) || distance(c, focus) < 48))
        nearby(
          c.id,
          c,
          focus,
          dt,
          ground(c) + platform(c.model).height * 0.54,
          c.yaw,
          c.model,
          weather === "rain" ? 1 : 0,
        );
  }
  const view = new T.Frustum(),
    matrix = new T.Matrix4(),
    bounds = new T.Sphere(new T.Vector3(), 1.9);
  function draw(
    dt: number,
    focus: Place,
    high: boolean,
    camera?: T.Camera,
    weather = "day",
    headlights?: (
      root: T.Group,
      width: number,
      height: number,
      length: number,
    ) => void,
    signals?: (root:T.Group,w:number,h:number,l:number,turn:number)=>void,
  ) {
    if (camera) {
      camera.updateMatrixWorld();
      view.setFromProjectionMatrix(
        matrix.multiplyMatrices(
          camera.projectionMatrix,
          camera.matrixWorldInverse,
        ),
      );
    }
    let cars = 0,
      walkers = 0;
    lights(lines[0]!.green);
    shuttles.clear();
    for (const pool of models.values())
      for (const m of pool) {
        m.used = false;
        m.rig.root.visible = false;
      }
    for (const c of fleet) {
      if (!c.enabled) continue;
      const range = distance(c, focus);
      if (range > (high ? 150 : 96)) continue;
      if (camera && range > 32) {
        bounds.center.set(c.x, ground(c) + 1, c.z);
        bounds.radius = 5.5;
        const visible = view.intersectsSphere(bounds);
        bounds.radius = 1.9;
        if (!visible) continue;
      }
      const distant = range > (high ? 88 : 54);
      const paintId = trafficPaint(c);
      const key = c.model + paintId + (distant ? "far" : c.model===8 && c.dir<0 ? "route":"");
      let pool = models.get(key);
      if (!pool) {
        pool = [];
        models.set(key, pool);
      }
      let m = pool.find((m) => !m.used);
      if (!m) {
        m = vehicle(c, paintId, distant, paint);
        pool.push(m);
        group.add(m.rig.root);
      }
      cars++;
      m.used = true;
      if(c.model===8 && c.dir<0 && "cabin" in m.rig){
        shuttles.set(c.id,m.rig);
        for(const {door} of m.rig.doors)if(door.name==="door_rear_right" && wallet.ride!==c)slide(door,0);
      }
      const { root, wheels } = m.rig;
      root.visible = true;
      root.position.set(c.x, ground(c), c.z);
      const { pose } = motorRoutes[c.route]!;
      const front = pose(c.s + 2 * c.dir, c.dir),
        back = pose(c.s - 2 * c.dir, c.dir);
      const steer = Math.max(-0.64, Math.min(0.64, c.steering));
      root.rotation.set(
        (tyres.get(c)?.pitch ?? 0) -
          Math.atan(
            (elevation(front.x, front.z) - elevation(back.x, back.z)) / 4,
          ),
        c.yaw,
        tyres.get(c)?.roll ?? -steer * Math.min(0.09, c.speed * 0.013),
        "YXZ",
      );
      for (const w of wheels) {
        if (w.end === 1)
          w.mount.rotation.y =
            steer;
        w.wheel.rotation.x = c.travel / w.radius;
      }
      if (m.driver) m.driver.visible = c.evacuated < 0;
      m.brakes.visible = c.braking;
      const dims = platform(c.model);
      headlights?.(root, dims.width, dims.height, dims.length);
      if(range<48)signals?.(root,dims.width,dims.height,dims.length,c.changingRoad||c.passing||Math.abs(steer)>.25?steer:0);
    }
    for (const p of people) {
      if (p.aboard === Number.MAX_SAFE_INTEGER) continue;
      cast.get(p.id)?.carry?.restore();
      if (crowd.states.get(p.id)?.fall?.active) {
        const a = cast.get(p.id)!;
        a.root.visible = true;
        a.phone.visible = false;
        if(a.bag)a.bag.visible=false;
        if (a.parcel) a.parcel.visible = false;
        walkers++;
        continue;
      }
      const bus =
        p.aboard < 0 ? undefined : fleet.find((c) => c.id === p.aboard);
      const range = distance(bus ?? p, focus);
      let a = cast.get(p.id);
      if (!p.enabled || range > (high ? 78 : 54)) {
        if (a) {
          a.root.visible = false;
          if (range > 104) {
            group.remove(a.root);
            a.anim.dispose();
            a.phone.geometry.dispose();
            a.phone.material.dispose();
            a.bag?.geometry.dispose();a.bag?.material.dispose();
            a.parcel?.geometry.dispose();
            a.parcel?.material.dispose();
            a.root.traverse((o) => {
              if (o instanceof T.SkinnedMesh) {
                o.skeleton.dispose();
                o.geometry.dispose();
                o.material.dispose();
              }
            });
            cast.delete(p.id);
          }
        }
        continue;
      }
      walkers++;
      if (!a && camera && range > 25 && !bus && !p.alarm && !p.talk) {
        bounds.center.set(p.x, elevation(p.x, p.z) + 0.9, p.z);
        if (!view.intersectsSphere(bounds)) continue;
      }
      if (!a) {
        a = actor(p);
        cast.set(p.id, a);
        group.add(a.root);
      }
      const { root, anim } = a;
      if(a.bag){
        const hand=root.getObjectByName("handL");
        a.bag.visible=!!hand && !bus && p.shopping && !p.talk && !p.alarm;
        if(a.bag.visible){
          root.worldToLocal(hand!.getWorldPosition(a.bag.position));
          a.bag.position.y-=.16;
          a.bag.position.x+=Math.sign(a.bag.position.x)*.075;
        }
      }
      root.visible = true;
      if (bus) {
        a.phone.visible = false;
        a.seatTime += dt;
        const sit = T.MathUtils.smoothstep(a.seatTime, 0, 1.25);
        root.position.set(
          bus.x + 0.43 * bus.dz - 0.55 * bus.dx,
          ground(bus) + 0.31,
          bus.z - 0.43 * bus.dx - 0.55 * bus.dz,
        );
        root.position.lerp(
          new T.Vector3(p.x, elevation(p.x, p.z), p.z),
          1 - sit,
        );
        root.rotation.y = bus.yaw + Math.PI;
        anim.update(
          dt,
          sit < 0.66 ? 1.8 : 0,
          true,
          sit < 0.66 ? "Stroll" : "Sit",
        );
        anim.layer(dt, undefined);
        if (sit >= .66) restHands(root);
        continue;
      }
      const h = elevation(p.x, p.z);
      bounds.center.set(p.x, h + 0.9, p.z);
      if (
        camera &&
        range > 22 &&
        !a.seatTime &&
        !p.talk &&
        !p.alarm &&
        !view.intersectsSphere(bounds)
      ) {
        a.elapsed = Math.min(0.28, a.elapsed + dt);
        root.visible = false;
        continue;
      }
      // Fixed surfaces do not change under idle residents. Re-sample every
      // step close up and every 35 cm for distant moving residents.
      if (
        Math.abs(a.surface.x - p.x) + Math.abs(a.surface.z - p.z) >
        (range < 20 ? 0.001 : 0.35)
      ) {
        const hit = physics.firstFixedHit(
          { x: p.x, y: h + 0.48, z: p.z },
          { x: 0, y: -1, z: 0 },
          1.1,
        );
        a.surface.set(p.x, hit === undefined ? h : h + 0.485 - hit, p.z);
      }
      const groundY = a.surface.y;
      if (a.seatTime > 0) {
        a.seatTime = Math.max(0, Math.min(a.seatTime, 1.25) - dt);
        root.position.lerp(
          new T.Vector3(p.x, groundY, p.z),
          Math.min(1, dt / Math.max(dt, a.seatTime)),
        );
        anim.update(dt, 1.5, true, "Stroll");
        anim.layer(dt);
        continue;
      }
      root.position.set(p.x, groundY, p.z);
      root.rotation.y = p.yaw;
      if (p.alarm > 0 && !a.alarm) {
        const reactions = [
          "Flinch",
          "FlinchLeft",
          "Brace",
          "Recoil",
          "Stagger",
        ] as const;
        anim.react(reactions[p.id % reactions.length]!);
      }
      a.alarm = p.alarm > 0;
      a.elapsed += dt;
      if (
        range < 19 ||
        p.talk ||
        p.alarm ||
        a.elapsed > (range > 42 ? 0.16 : 0.084)
      ) {
        const chat =
          p.role === "chat" &&
          p.speaking &&
          !p.pace &&
          !p.alarm &&
          !!p.socialTarget &&
          (!camera || range < 54) &&
          Math.cos(
            p.yaw - Math.atan2(p.x - p.socialTarget.x, p.z - p.socialTarget.z),
          ) > 0.65;
        // Split an unscripted greeting between the two walkers. A listener
        // keeps looking at the other actor and acknowledges the end of a line.
        const paired = p.talk > 0 && p.partner >= 0;
        const speaking =
          chat ||
          (p.talk > 0 && (!paired || p.id < p.partner === p.talk > 1.2));
        const listening = !speaking && (paired || !!p.socialTarget) && !p.pace;
        const nod =
          listening &&
          (paired ? p.talk < 0.84 : (time + p.id * 0.3) % 5.2 < 0.9);
        const cycle = (time + p.id * 3.73) % (18 + (p.id % 7));
        const callLength =
          weather === "evening" ? 8 : weather === "rain" ? 2 : 6.5;
        const phone =
          p.brain.action === "call" ||
          ((p.role === "wait" ||
            (!!p.storefront && p.role === "walk" && !!p.pause)) &&
            cycle < callLength &&
            !p.talk &&
            !p.alarm &&
            !p.attention);
        const hail = p.role === "wait" && cycle > 12 && cycle < 13.4;
        const work =
          (p.role === "sell" && cycle % 5 < 1.35) ||
          (!!p.storefront &&
            p.role === "porter" &&
            p.back &&
            p.pause > 0 &&
            p.pause < 1.6 &&
            !p.talk);
        a.phone.visible = phone;
        if (a.parcel)
          a.parcel.visible =
            !p.alarm &&
            !p.talk &&
            !work &&
            p.role === "porter" &&
            (!p.storefront || !p.back);
        const layer = p.alarm
          ? "Startled"
          : p.attention
            ? "Observe"
            : speaking && !paired && p.visits > 0 && p.talk > 1.35
              ? "Greet"
              : speaking
                ? "Converse"
                : phone
                  ? "Call"
                  : hail
                    ? "Wave"
                    : (p.storefront && p.pause) ||
                        (p.role === "cross" && !p.walking) ||
                        (p.role === "wait" && cycle < 9)
                      ? "Observe"
                      : undefined;
        const dx = p.x - a.lastX,
          dz = p.z - a.lastZ;
        const speed = Math.hypot(dx, dz) / a.elapsed;
        // Keep the close view in step through course changes. Ignore
        // discontinuities when an actor is streamed in or leaves a bus.
        const measured = range < 12 && speed < 6 && p.pace > 0;
        // Keep the gait clock running when a resident leaves the view.
        // Reserve the additional leg solves for nearby actors and visible
        // course changes. Straight travel already has a captured stride.
        const solveFeet =
          measured &&
          (range < 5 ||
            p.alarm ||
            p.talk ||
            ((!camera || view.intersectsSphere(bounds)) &&
              -(dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) <
                speed * a.elapsed * 0.97));
        const travel = solveFeet
          ? { x: dx / a.elapsed, z: dz / a.elapsed }
          : undefined;
        a.lastX = p.x;
        a.lastZ = p.z;
        anim.update(
          a.elapsed,
          measured ? speed : p.pace,
          true,
          p.alarm
            ? undefined
            : work || (p.role === "sell" && p.talk > 1.3 && !speaking)
              ? "Reach"
              : a.parcel?.visible
                ? "Carry"
                : nod ||
                    (!speaking &&
                      p.role === "wait" &&
                      !p.pace &&
                      Math.floor(time + p.id) % 12 === 0)
                  ? "Nod"
                  : speaking
                    ? "Talk"
                    : p.pace > 0
                      ? p.role === "run"
                        ? undefined
                        : "Stroll"
                      : p.role === "door"
                        ? "Formal"
                        : p.role === "wait" && cycle < 10
                          ? "Fold"
                          : undefined,
          undefined,
          false,
          travel,
        );
        anim.layer(
          a.elapsed,
          work && !p.alarm ? undefined : layer,
          phone ? cycle / callLength : undefined,
        );
        if (p.socialTarget && !p.alarm && !p.pace && !p.talk && range < 22) {
          const head = root.getObjectByName("head");
          const turn =
            Math.atan2(p.x - p.socialTarget.x, p.z - p.socialTarget.z) - p.yaw;
          if (head)
            head.rotation.y += T.MathUtils.clamp(
              Math.atan2(Math.sin(turn), Math.cos(turn)) * 0.5,
              -0.34,
              0.34,
            );
        }
        a.elapsed = 0;
      }
      if(a.parcel?.visible && a.carry && range<18){
        // The crate follows the spine, leaving both palms against its
        // underside throughout a walking turn. Restore before the next sample.
        const spine=root.worldToLocal(root.getObjectByName("chest")!.getWorldPosition(new T.Vector3()));
        a.parcel.position.set(spine.x*.65,spine.y-.186,spine.z-.345);
        a.carry.arms(root);
        for(const sign of [-1,1]){
          const handle=a.parcel.localToWorld(new T.Vector3(sign*.24,-.083,.066));
          reach(root,sign>0?"R":"L",handle,1);
        }
      }
    }
    return {
      cars,
      walkers,
      walking: people.filter((p) => p.walking).length,
      stopped: fleet.filter(
        (c) => c.enabled && c.speed < 0.2 && distance(c, focus) < 70,
      ).length,
    };
  }
  return {
    props,
    notify,
    get drivers() {
      return fleet;
    },
    inspect(at: Place) {
      const nearby = [...people.filter((p) => p.aboard < 0), ...fleet].filter(
        (p) => p.enabled && distance(p, at) < 32,
      );
      return nearby
        .sort((a, b) => distance(a, at) - distance(b, at))
        .slice(0, 12)
        .map((p) => ({
          name: "name" in p ? p.name : "Driver " + p.id,
          tier: p.brain.tier,
          activity:
            "duty" in p
              ? p.duty.activity
              : p.model === 8
                ? "Bus service"
                : "Driving",
          action: p.brain.action,
          reason: p.brain.memories[0]?.kind ?? "schedule",
          fear: Math.round(100 * p.brain.fear),
          destination:
            "destination" in p
              ? motorRoutes[p.route]!.pose(p.destination, p.dir)
              : p.back
                ? p.a
                : p.b,
        }));
    },
    crowd,
    stopped(p: Place) {
      return fleet.find(
        (c) =>
          Math.abs(c.x - p.x) < 5 &&
          Math.abs(c.z - p.z) < 5 &&
          c.evacuated < 0 &&
          driverSide(c, p),
      );
    },
    take(c: Driver) {
      if (!transfer(c)) return;
      const body = bodies.get(c.id);
      if (body) physics.world.removeRigidBody(body);
      bodies.delete(c.id);
      // A simulated commuter is never left attached to a retired bus ID.
      for (const rider of people)
        if (rider.aboard === c.id) {
          rider.aboard = -1;
          rider.x = c.x + c.dz * 1.94;
          rider.z = c.z - c.dx * 1.94;
          rider.role = "walk";
          rider.pause = 0.8;
          rider.alarm = 0.65;
        }
      const driver = resident(people.length, "walk", c, {
        x: c.x + c.dx * 6,
        z: c.z + c.dz * 6,
      });
      driver.brain = { ...c.brain, driving: false };
      driver.aboard = Number.MAX_SAFE_INTEGER;
      driver.route = c.route;
      people.push(driver);
      const view = actor(driver);
      view.anim.reset();
      cast.set(driver.id, view);
      return { driver, view, paint: trafficPaint(c), road: ground(c) };
    },
    occupied(p: Place) {
      return fleet.some((c) => c.enabled && distance(c, p) < c.half + 3);
    },
    shuttle: (id: number) => shuttles.get(id),
    get people() {
      return people;
    },
    reset,
    step,
    draw,
    horn(pos: Place) {
      for (const p of people)
        if (
          p.enabled &&
          p.aboard < 0 &&
          distance(p, pos) < 10 + 4 * p.temperament
        ) {
          p.notice = { x: pos.x, z: pos.z };
          p.attention = 1 + p.temperament;
          if (distance(p, pos) < 4.2) p.alarm = 0.55 + 0.23 * p.temperament;
        }
    },
    actorFor: (p: Resident) => cast.get(p.id)?.root,
    seller: (market: number) =>
      people.find((p) => p.role === "sell" && p.market === market),
    waiting(frame: T.Group, offset = 0) {
      let best = 6,
        person: Resident | undefined;
      for (const p of people) {
        if (
          !p.enabled ||
          crowd.held.has(p.id) ||
          p.role !== "wait" ||
          p.aboard >= 0 ||
          p.talk ||
          p.alarm ||
          !cast.has(p.id)
        )
          continue;
        const local = frame.worldToLocal(
          new T.Vector3(p.x, frame.position.y, p.z),
        );
        const d = Math.hypot(local.x + 1.6, local.z - offset);
        if (local.x < -1.2 && d < best) {
          person = p;
          best = d;
        }
      }
      return person;
    },
    reserve(p: Resident) {
      const a = cast.get(p.id)!;
      p.aboard = Number.MAX_SAFE_INTEGER;
      if (a.parcel) a.parcel.visible = false;
      a.phone.visible = false;
      return a;
    },
    release(p: Resident, at: T.Vector3, forward: T.Vector3) {
      const a = cast.get(p.id)!;
      group.attach(a.root);
      a.root.scale.setScalar(1);
      p.x = at.x;
      p.z = at.z;
      p.b = { x: p.x + forward.z * 6, z: p.z - forward.x * 6 };
      p.a = { x: p.b.x + forward.x * 4, z: p.b.z + forward.z * 4 };
      p.role = "walk";
      p.pause = 1.2;
      p.talk = 1;
      p.aboard = -1;
      p.back = false;
      p.yaw = new T.Euler().setFromQuaternion(a.root.quaternion, "YXZ").y;
      a.root.rotation.set(0, p.yaw, 0);
      p.line = "Thanks for the lift, Charles!";
    },
    closest: (p: Place) => {
      const candidate = closest(people, p, social.sight);
      return candidate && crowd.held.has(candidate.id) ? undefined : candidate;
    },
    get wallet() {
      return wallet;
    },
    atStop: (p: Place) => stops.find((b) => distance(p, b) < 3.4),
    bus: (b: (typeof stops)[number]) =>
      fleet.find(
        (c) =>
          c.stopId === b.id && c.dwell > 0 && c.dwell < 4.1 && c.speed < 0.25,
      ),
    market: (p: Place) =>
      markets.find(
        (m) =>
          !props.closed(m.id) &&
          distance(p, m.customer) < 1.95 &&
          distance(p, m) > 1.1 &&
          social.sight(p, m, true),
      ),
    buy: (m: (typeof markets)[number]) => {
      const seller = people.find(
        (p) => p.market === m.id && p.role === "sell",
      )!;
      seller.partner = -1;
      seller.talk = 2.65;
      return wallet.buy(m);
    },
    greet,
    dispose: () => {
      for (const a of cast.values()) a.anim.dispose();
    },
  };
}
