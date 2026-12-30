import { currentOrder } from "../../simulation/day";
import { canDrive } from "../vehicles/vehicle-condition";
import { kalagunRoad } from "../vehicles/roads";
import { inGarage } from "./journey";
import { lighting } from "./light";
import { air } from "./air";
import { richness, pitches } from "./streetscape";
import * as T from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { createDistrictRuntime, type DistrictOptions } from "../district-runtime";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import { graphicsPresets } from "../../engine/rendering/graphics-presets";
import { cameraRelativeMovement } from "../../engine/input/scene-input";
import { TerrainStream } from "../../engine/tyron/terrain-stream";
import { DayNight } from "../../engine/tyron/day-night";
import { strideRate } from "./cast/direction";
import { FootfallClock, strideGait } from "../../engine/tyron/FootfallClock";
import { StreetSound } from "../../engine/tyron/sound";
import type { PoseCue } from "../characters/protagonist-party";
import { advance, other, transact, powered, type Actor, type Action, type Day } from "../../simulation/day";
import { Checkpoints } from "../../simulation/checkpoints";
import { lines, supper } from "../../simulation/supper";
import { atFlat, atHome, distance, elevation, home, local, sites, type XZ } from "../../world/kalagun";
import { buildings } from "./buildings";
import { dressDistrict } from "./streetscape";
import { quarter, sheltered, mindful } from "./quarter";
import { street, palms } from "./street";
import { streetLife } from "./crowd";
import { residents } from "./people";
import { transport } from "./transport";
import { solid, type Pack } from "./geometry";
import { remaining, route, targets, type Destination, type Panel, type Target } from "./journey";

export type View = {
  day: Day;
  notice: string;
  error: string;
  panel?: Panel;
  line: number;
  neighbour?: string;
  heading: number;
  destination?: Destination;
  bus: XZ;
};
export function play(
  canvas: HTMLCanvasElement,
  options: DistrictOptions,
  d: Day,
  pack: Pack,
  slots: Checkpoints,
  publish: (view: View) => void,
  loss: () => void,
  recovered = false,
) {
  const vec = (p: { x: number; y: number; z: number }) => new T.Vector3(p.x, p.y, p.z);
  const a = d.people.charles,
    b = d.people.reggie;
  const runtime = createDistrictRuntime(
    canvas,
    { id: "kalagun", spawn: { charles: vec(a), reggie: vec(b), yaw: d.people[d.active].heading } },
    d.wardrobe,
    options,
    loss,
  );
  const { camera, party, physics, renderer, simulation, input, listeners } = runtime;
  const scene = new T.Scene();
  const sky = new DayNight(scene, d.minute / 1440);
  const preset = graphicsPresets[options.preset];
  const light = scene.children.find((n) => n instanceof T.DirectionalLight) as T.DirectionalLight;
  // Scope the new sun budget to Kalagun. Other districts retain their existing shadow costs.
  const shadowSize = { Potato: 0, Low: 512, Medium: 1024, High: 1536, Ultra: 2048 }[options.preset];
  renderer.shadowMap.enabled = shadowSize > 0;
  light.shadow.mapSize.setScalar(shadowSize || 512);
  const sound = new StreetSound();
  const clock = new FootfallClock();
  const crowd = streetLife(scene, d, options.preset, physics, (...args) => sound.passerby(...args));
  const people = residents(scene, physics, d);
  const stream: TerrainStream = street(scene, physics, richness[options.preset]);
  const district = dressDistrict(scene, options.preset, [], palms, false, physics);
  const town = quarter(scene, physics, d);
  const optics = lighting(scene, renderer, camera.view, light, richness[options.preset], sky);
  const weather = air(scene, sky, richness[options.preset], optics.csm);
  let disposed = false;
  function dispose() {
    if (disposed) return;
    disposed = true;
    renderer.setAnimationLoop(null);
    sound.dispose();
    town.dispose();
    crowd.dispose();
    people.dispose();
    cars?.dispose();
    stream.dispose();
    weather.dispose();
    optics.dispose();
    sky.dispose();
    disposeMeshScene(scene);
    runtime.dispose();
  }
  let build: ReturnType<typeof buildings>, cars: ReturnType<typeof transport>;
  try {
    for (const id of ["charles", "reggie"] as const) party.motor(id).useStairRamps();
    party.seat("charles", false, vec(a), a.heading);
    party.seat("reggie", false, vec(b), b.heading);
    party.select(d.active);
    scene.add(...party.roots);
    stream.update([a, b, d.car]);
    build = buildings(scene, physics, pack, d);
    for (const hinge of [...build.hinges, ...town.houses.flatMap((h) => h.doors)])
      hinge.listen((...args) => sound.door(...args));
    cars = transport(scene, physics, pack, party, d);
    for (const [x, z] of pitches) solid(physics, { x, z }, elevation(x, z) + 0.46, 2.28, 0.92, 1.1);

    weather.refresh();
  } catch (err) {
    dispose();
    throw err;
  }
  const prints = party.roots.map(() => {
    const shadow = new T.Mesh(
      new T.CircleGeometry(0.31, 16),
      new T.MeshBasicMaterial({ color: 0x351d13, transparent: true, opacity: 0.32, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);
    return shadow;
  });
  const diamond = new T.Mesh(
    new T.OctahedronGeometry(0.23),
    new T.MeshBasicMaterial({ color: 0xffcf48, toneMapped: false }),
  );
  scene.add(diamond);
  const reach = { charles: 0, reggie: 0 };
  let last = 0,
    report = 0,
    age = 0,
    notice = "",
    error = recovered ? "Recovered the previous valid save." : "",
    line = 0;
  let panel: Panel | undefined = d.recap ? "recap" : undefined;
  let destination: Destination | undefined;
  const personal: Partial<Record<Actor, Destination>> = {};
  let savedAt = 0,
    dirty = true,
    lastSaveMs = 0,
    ticks = 0;
  const actor = () => d.people[d.active];
  function emit() {
    if (!disposed)
      publish({
        day: d,
        neighbour: cars.riding(d.active) ? undefined : crowd.closest,
        notice,
        error,
        panel,
        line,
        heading: camera.yaw,
        destination,
        bus: { x: cars.busPosition.x, z: cars.busPosition.z },
      });
  }
  function tell(text: string) {
    notice = text;
    age = 5;
    emit();
  }
  async function save(silent = false) {
    const start = performance.now();
    try {
      await slots.save(d);
      lastSaveMs = performance.now() - start;
      error = "";
      if (!silent) tell("Saved • Day " + (1 + Math.floor(d.minute / 1440)));
      emit();
      return true;
    } catch (e) {
      error =
        "Unsaved • " + (e instanceof Error ? e.message : "Storage unavailable") + ". Keep this tab open and retry.";
      emit();
      return false;
    }
  }
  function open(which?: Panel) {
    if (which === "supper" || which === "mommy" || which === "sodiq" || which === "dispatch") notice = "";
    if (panel === "supper") void sound.speak();
    panel = which;
    line = 0;
    simulation.reset();
    last = 0;
    dirty = true;
    if (!which) {
      canvas.focus();
      sound.unlock();
    } else {
      canvas.blur();
      if (which === "supper") void sound.speak(supper(d)[0]);
      if (["mommy", "sodiq", "dispatch"].includes(which)) people.talk(which, vec(actor()));
    }
    sound.pause(which === "pause" || which === "journal" || which === "map");
    emit();
  }
  function change(action: Action) {
    const cash = d.entries.length,
      delivery = currentOrder(d).delivery,
      light = d.lamp,
      chair = d.chair;
    const result = transact(d, action);
    if (d.entries.length !== cash) sound.interact("cash");
    else if (light !== d.lamp) sound.interact("switch");
    else if (chair !== d.chair) sound.interact("land");
    else if (delivery !== currentOrder(d).delivery) sound.interact("cloth");
    build.update(0);
    notice = result;
    age = 6;
    dirty = true;
    if (
      action === "finish" ||
      action === "place" ||
      action === "deliver" ||
      action === "pickup" ||
      action === "collect" ||
      (action === "rice" && d.food) ||
      (action === "stew" && d.food)
    )
      open();
    if (action === "decline") open();
    if (action !== "decline") void save(true);
    emit();
  }
  function choose(t: Target) {
    if (panel || party.down) return;
    sound.unlock();
    if (t.panel) {
      open(t.panel);
      return;
    }
    if (t.fixture) {
      reach[d.active] = 0.82;
      change(t.fixture);
    } else if (t.key === "F") {
      const riding = cars.riding(d.active),
        shuttle = d.bus.passenger === d.active;
      tell(cars.action());
      if (riding !== cars.riding(d.active)) sound.board(shuttle || d.bus.passenger === d.active);
      copyActors();
      void save(true);
    }
    canvas.focus();
  }
  function greet() {
    if (panel || party.down || cars.riding(d.active)) return;
    const greeting = crowd.greet();
    if (greeting) {
      tell(greeting);
      canvas.focus();
      void save(true);
    }
  }
  function swap() {
    if (panel) return;
    if (d.car.driver === d.active && cars.speed > 0.65) {
      tell("Stop the car before switching.");
      return;
    }
    cut = distance(actor(), d.people[other(d.active)]) > 8;
    personal[d.active] = destination;
    d.active = other(d.active);
    party.toggle();
    destination = personal[d.active];
    camera.frame(actor().heading, 0.19, 4.15);
    clock.stop();
    airtime = 0;
    tell("Now playing • " + (d.active === "charles" ? "Charles" : "Reggie"));
    canvas.focus();
    void save(true);
  }
  function nextLine() {
    dirty = true;
    if (++line >= supper(d).length) {
      change("finish");
      return;
    }
    void sound.speak(supper(d)[line]);
    emit();
  }
  function begin() {
    d.recap = false;
    open();
    void save(true);
  }
  function copyActors() {
    const s = party.sample();
    for (const id of ["charles", "reggie"] as const) {
      const { x, y, z, heading } = s.actors[id];
      Object.assign(d.people[id], { x, y, z, heading });
    }
  }
  const { signal } = listeners;
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.repeat) return;
      if (e.code === "Escape") {
        e.preventDefault();
        if (panel === "recap") return;
        open(panel ? undefined : "pause");
        return;
      }
      if (panel) {
        if (panel === "map" && e.code === "KeyM") {
          open();
          return;
        }
        if (e.code === "Enter" && document.activeElement?.tagName !== "BUTTON") {
          if (panel === "recap") begin();
          else if (panel === "supper") nextLine();
        }
        return;
      }
      if (document.activeElement !== canvas) return;
      sound.unlock();
      switch (e.code) {
        case "KeyQ":
          swap();
          break;
        case "KeyM":
          open("map");
          break;
        case "KeyJ":
          open("journal");
          break;
        case "KeyP":
          void save();
          break;
        case "KeyH":
          if (d.car.driver === d.active) sound.horn();
          break;
        case "KeyN":
          camera.frame(0, 0.2, 4.1);
          break;
        case "KeyE":
        case "KeyF":
        case "KeyT": {
          const t = targets(d).find((t) => t.key === e.code.slice(-1));
          if (t) choose(t);
          else if (e.code === "KeyT" && crowd.closest && !cars.riding(d.active)) greet();
          else
            tell(
              e.code === "KeyF"
                ? "Find the shuttle sign or the compact."
                : currentOrder(d).delivery === "carrying"
                  ? "Bisi signs orders at motor park dispatch."
                  : "Move closer to interact.",
            );
          break;
        }
      }
    },
    { signal },
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      simulation.reset();
      last = 0;
      if (document.hidden) {
        sound.pause(true);
        if (!d.recap) void save(true);
      } else if (!panel || panel === "supper") sound.pause(false);
    },
    { signal },
  );
  window.addEventListener(
    "pagehide",
    () => {
      if (!d.recap) void save(true);
    },
    { signal },
  );
  let airtime = 0;
  function groundAt(p: Day["people"]["charles"]) {
    const q = local(home, p);
    if (atFlat(p)) {
      if (
        (Math.abs(q.x - 4.9) < 1.425 && Math.abs(q.z - 6.44) < 1.115) ||
        (Math.abs(q.x - 1.6) < 1.175 && Math.abs(q.z - 4.6) < 0.53)
      )
        return "soft";
      if (Math.abs(q.x - 7.98) < 0.73 && q.z > 3.15 && q.z < 7.55) return "stone";
      return q.z < 4 ? "board" : "tile";
    }
    if (Math.abs(q.x - 7.58) < 1.48 && Math.abs(q.z - 12.47) < 0.67) return "metal";
    if (sheltered(p)) return inGarage(p) ? "stone" : "tile";
    if (inYardGround(p)) return "stone";
    const { surface } = kalagunRoad(p.x, p.z);
    if (surface === "grass" || surface === "wet" || surface === "mud") return surface;
    if (surface === "sand") return "sand";
    if (surface === "broken" || surface === "gravel" || surface === "pothole") return "grit";
    return "stone";
  }
  function step(dt: number) {
    ticks++;
    for (const id of ["charles", "reggie"] as const) reach[id] = Math.max(0, reach[id] - dt);
    const p = actor(),
      oldX = p.x,
      oldZ = p.z;
    const event = advance(d, dt * 0.5);
    if (event) tell(event);
    if (age > 0 && (age -= dt) <= 0) notice = "";
    build.update(dt);
    town.step(dt);
    people.update(dt, vec(p));
    const intent = input.movement();
    const boarded = cars.riding(d.active),
      cart = d.active === "reggie" && d.generator === "trolley";
    const movement = boarded
      ? { x: 0, z: 0, jump: false }
      : cameraRelativeMovement(intent, camera.yaw, input.walkHeld ? 1.5 : 2.7, cart ? 3.5 : 5.3);
    if (cart) movement.jump = false;
    if (!boarded) {
      mindful(p, physics, movement, intent.sprint);
      if (!party.down) {
        crowd.contact(p, movement, dt);
        people.contact(p, movement, dt);
      }
    }
    const outside = (["charles", "reggie"] as const).flatMap((id) => (cars.riding(id) ? [] : [d.people[id]]));
    cars.before(dt, intent, [...people.walkers(), ...outside]);
    party.step(dt, movement);
    cars.after(dt);
    copyActors();
    const speed = Math.hypot(oldX - p.x, oldZ - p.z) / dt;
    if (!boarded && !party.activeMotor.isGrounded) airtime += dt;
    else {
      if (!boarded && airtime > 0.24) sound.land(airtime);
      airtime = 0;
    }
    if (!boarded && speed > 0.3 && party.activeMotor.isGrounded) {
      const gait = strideGait(speed);
      const reference = gait === "sprint" ? 5.3 : gait === "walk" ? 1.5 : 2.7;
      const foot = clock.advance(gait, dt, speed / reference, strideRate(speed, d.active === "reggie"));
      if (foot) sound.footstep(foot, groundAt(p));
    } else clock.stop();
  }
  function inYardGround(p: XZ) {
    const q = local(home, p);
    return q.x > -3 && q.x < 15 && q.z > -2 && q.z < 13;
  }
  const probe = new RAPIER.Ball(0.16);
  const identity = new T.Quaternion();
  const obstruct = (origin: T.Vector3, direction: T.Vector3, length: number) => {
    const hit = physics.world.castShape(
      origin,
      identity,
      direction,
      probe,
      0.025,
      length,
      false,
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      undefined,
      cars.riding(d.active) ? (c) => !!c.parent()?.isFixed() : cars.obstacle,
    );
    return hit?.time_of_impact;
  };
  const fixtures = [sites.lamp, sites.mommy, sites.sodiq, sites.dispatch, sites.stop].map(
    (p) => new T.Vector3(p.x, 2.35, p.z),
  );
  let framed = false,
    cut = true;
  // Stage a two-shot inside the actual flat. Only render transforms change while the simulation is paused.
  function cue(id: Actor, conversation: boolean): PoseCue {
    if (panel === "supper") {
      const speaker = lines[supper(d)[line]!][0];
      const speaking = (id === "charles") === (speaker === "Charles");
      return { gesture: speaking ? "Talk" : id === "reggie" ? "Fold" : "Nod" };
    }
    if (d.car.driver === id) return { grip: "wheel" };
    if (cars.riding(id)) return {};
    const phase = id === d.active ? clock.phase : undefined;
    if (id === "reggie" && d.generator === "trolley") return { grip: "cart", phase };
    if (currentOrder(d).delivery === "carrying" && currentOrder(d).courier === id) return { gesture: "Carry", grip: "parcel", phase };
    if (conversation && id === d.active) return { gesture: "Nod" };
    if (reach[id] > 0) return { gesture: "Reach" };
    return { phase };
  }
  function tableScene() {
    for (const [i, root] of party.roots.entries()) {
      const spot = atHome(i ? 5.99 : 4.52, 5.64);
      root.position.set(spot.x, 0, spot.z);
      root.visible = true;
      root.rotation.y = home.yaw + Math.PI + (i ? -0.89 : 0.89);
      prints[i]!.visible = false;
    }
    diamond.visible = false;
    const eye = atHome(5.25, 7.84),
      focus = atHome(5.25, 5.64);
    camera.view.position.set(eye.x, 1.58, eye.z);
    camera.view.fov = 43;
    camera.view.updateProjectionMatrix();
    camera.view.lookAt(focus.x, 1.23, focus.z);
  }
  function frameSpeaker(key: string) {
    const at = people.location(key);
    if (!at) return;
    const p = actor();
    const yaw = Math.atan2(p.x - at.x, p.z - at.z);
    party.activeRoot.rotation.y = yaw;
    // Keep the speaker to the right of the dialogue panel. Shoot from just beside
    // the player's shoulder, with a tighter field of view than the walking camera.
    const angle = yaw + 0.46;
    const direction = new T.Vector3(Math.sin(angle), 0, Math.cos(angle));
    const start = new T.Vector3(at.x, 1.55, at.z).addScaledVector(direction, 0.57);
    const hit = physics.world.castShape(
      start,
      identity,
      direction,
      probe,
      0.025,
      1.36,
      false,
      RAPIER.QueryFilterFlags.ONLY_FIXED,
    );
    const r = hit ? 0.57 + hit.time_of_impact : 1.93;
    const eye = camera.view.position;
    eye.set(at.x + r * Math.sin(angle), 1.55, at.z + r * Math.cos(angle));
    camera.view.fov = Math.min(72, (40 * 1.93) / r);
    camera.view.updateProjectionMatrix();
    camera.view.lookAt(at.x - 0.36 * Math.cos(angle), 1.23, at.z + 0.36 * Math.sin(angle));
    diamond.visible = false;
  }
  function render(now: number) {
    if (disposed || document.hidden) return;
    const trading = panel === "mommy" || panel === "sodiq" || panel === "dispatch";
    if ((panel === "supper" || trading) && !dirty && !options.reducedMotion) {
      if (now - last < 1000 / 24) return;
    } else if (panel && !dirty) {
      last = 0;
      return;
    }
    dirty = false;
    const elapsed = last ? (now - last) / 1000 : 1 / 60,
      seconds = Math.min(0.1, elapsed);
    if (!panel && last) runtime.adapt(elapsed);
    last = now;
    const p = actor();
    stream.update([
      { ...p, radius: preset.viewDistance > 50 ? 3 : 2 },
      d.people[other(d.active)],
      d.car,
      cars.busPosition,
    ]);
    camera.orbit(input.orbit(seconds), d.sensitivity);
    const alpha = panel ? 1 : simulation.advance(elapsed, step);
    if (!panel) crowd.update(seconds, p);
    const rider = cars.riding(d.active),
      indoor = atFlat(p) || sheltered(p);
    if (trading && panel) people.speak(panel, seconds);
    const subject = party.draw(alpha, seconds, options.reducedMotion || cut, {
      charles: cue("charles", trading),
      reggie: cue("reggie", trading),
    });
    if (rider !== framed) {
      framed = rider;
      cut = true;
      camera.frame(p.heading, rider ? 0.32 : 0.21, rider ? 7.8 : 4.2);
    }
    if (rider) {
      const yaw =
        d.car.driver === d.active
          ? d.car.yaw + (options.reducedMotion ? 0 : cars.telemetry.steer * 0.38 - cars.telemetry.slip * 0.24)
          : actor().heading;
      if ((d.car.driver === d.active && cars.speed > 0.5) || d.bus.passenger === d.active) {
        camera.yaw +=
          Math.atan2(Math.sin(yaw - camera.yaw), Math.cos(yaw - camera.yaw)) * (1 - Math.exp(-seconds * 4));
      }
      subject.y += 1.2;
    }
    camera.view.far = preset.viewDistance + 102;
    camera.view.fov =
      d.fov + (d.car.driver === d.active && !options.reducedMotion ? Math.min(11, cars.speed * 0.42) : 0);
    camera.view.near = 0.065;
    camera.view.updateProjectionMatrix();
    camera.place(
      subject,
      seconds,
      rider ? 0 : indoor ? 0.18 : 0.48,
      options.reducedMotion || cut,
      obstruct,
      indoor ? 2.35 : Infinity,
    );
    cut = false;
    for (const [i, id] of (["charles", "reggie"] as const).entries()) {
      const root = party.roots[i]!,
        at = d.people[id],
        seated = cars.riding(id);
      root.visible = seated || distance(at, camera.view.position) > 1.02;
      const print = prints[i]!;
      print.visible = !seated && party.motor(id).isGrounded && root.visible;
      print.position.copy(root.position).y += 0.049;
    }
    sky.setMinutes(d.minute, trading || panel === "supper");
    sky.positionLights(
      camera.view.position,
      fixtures.filter((_, i) => (i === 0 ? powered(d) : d.grid)),
    );
    cars.night(sky.lanterns);
    weather.update(
      seconds,
      camera.view,
      d.grid,
      d.car,
      cars.speed,
      cars.busPosition,
      cars.busSpeed,
      options.reducedMotion,
    );
    town.display(p, seconds, preset.viewDistance);
    district.update(p, preset.viewDistance);
    build.cull(p, preset.viewDistance + 14);
    if (Array.isArray(destination) && !panel) {
      const left = remaining(destination, p);
      if (left !== destination) tell(left.length ? "Next • " + left[0]!.label : "Route complete");
      destination = left.length ? left : undefined;
    } else if (typeof destination === "string" && route(d, destination).metres < 2.1) destination = undefined;
    const waypoint = route(d, destination).path[0]!;
    diamond.position.set(waypoint.x, elevation(waypoint.x, waypoint.z) + 1.95, waypoint.z);
    diamond.visible = !rider && (!d.finished || currentOrder(d).courier === d.active && currentOrder(d).delivery !== "done" || !!destination) && distance(waypoint, p) > 2.1;
    diamond.scale.setScalar(Math.min(2, distance(waypoint, p) / 12 + 0.38));
    diamond.rotation.y = d.minute;
    sound.update(
      p,
      camera.yaw,
      indoor,
      d.volume,
      d.running ? sites.pad : undefined,
      cars.busPosition,
      cars.busSpeed,
      d.car,
      cars.telemetry,
      !!d.car.driver && canDrive(d.car.condition, d.car.fuel),
      d.minute,
      sites.mommy,
      sites.sodiq,
    );
    if (panel === "supper") tableScene();
    else if (trading && panel) frameSpeaker(panel);
    people.carry(party.roots);
    build.alignTrolley(party.roots[1]!);
    optics.render(seconds, indoor, options.reducedMotion);
    canvas.dataset.pose = JSON.stringify({ x: p.x, y: p.y, z: p.z, yaw: camera.yaw, id: d.active });
    if (now - report > 125 || (panel && panel !== "supper" && !trading)) {
      report = now;
      canvas.dataset.stats = JSON.stringify({
        draws: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        bodies: physics.world.bodies.len(),
        actors: people.walkers().length + 2 + crowd.count,
        neighbours: crowd.count,
        rigs: party.roots.map((r) => r.userData.rig),
        motions: party.roots.map((r) => r.userData.motion),
        speaker: panel && trading ? people.pose(panel) : undefined,
        chunks: stream.keys,
        steps: sound.contacts,
        sources: sound.sources,
        daylight: sky.daylight,
        lamp: powered(d),
        running: d.running,
        minute: d.minute,
        ticks,
        lastSaveMs,
        waiting: d.bus.wait,
        travel: d.bus.distance,
      });
      emit();
    }
    if (!panel && now - savedAt > 20000) {
      savedAt = now;
      void save(true);
    }
  }
  physics.world.step(); // Populate query structures before the first paused camera cast.
  emit();
  if (!panel) canvas.focus();
  renderer.setAnimationLoop(render);
  return {
    dispose,
    open,
    change,
    choose,
    greet,
    swap,
    save,
    begin,
    nextLine,
    navigate(to?: Destination) {
      destination = to;
      open();
    },
    async leave() {
      if (await save(true)) location.hash = "";
    },
    resume() {
      if (!panel) canvas.focus();
    },
  };
}
