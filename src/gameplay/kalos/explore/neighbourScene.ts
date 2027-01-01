import kit from "./islandKit.js";
import { byId, clusters, beachVisitors, type Spot } from "./coast";

import { sitAt } from "./pose";
import { watchPlay, prepareFood, shotPose, possession } from "./courtMotion";
import { look } from "./identity";
import { census, localStep } from "./westCensus";
import type { Traffic } from "./routeSafety";
import type { Footprint } from "./bodySpace";
import { activity } from "./community";
import { animateCar, passengerCar, rider } from "./boarding";
import * as T from "three";
import { createSkin, neighbourRecipe } from "../../kalagun/cast/model";
import { performResident as perform } from "../../kalagun/cast/performance";

import { neighbourhoodPlan } from "./neighbourPlan";
import { district, liveLocate, vehiclesAt } from "./neighbour";
import { worldPoint } from "./parcelPlan";
import { elevation } from "../roads";
import { places, address } from "./places";

function actor(p: {
  id: string;
  name: string;
  seed: number;
  role: string;
  look?: number;
}) {
  const profile = byId.get(p.id);
  const root = profile
    ? createSkin(kit.island(p.id, p.look ?? profile.look), p.name, kit.build)
        .root
    : createSkin(neighbourRecipe(look(p.id, p.role)), p.name).root;
  root.name = p.id;
  const pose = perform(root, (p.seed % 10) / 10);
  pose.reset();
  const item = new T.Mesh(
    new T.BoxGeometry(1, 1, 1),
    new T.MeshStandardMaterial(),
  );
  item.visible = false;
  const hand = root.getObjectByName("handR") ?? root;
  hand.add(item);
  const props: Record<string, [number, number, number, number]> = {
    file: [0.23, 0.025, 0.31, 0xd3ad69],
    linen: [0.32, 0.13, 0.27, 0xf3eeda],
    tray: [0.39, 0.025, 0.32, 0x999999],
    bowl: [0.17, 0.07, 0.17, 0xf2d8b1],
    crate: [0.34, 0.28, 0.32, 0x955322],
    board: [0.05, 0.58, 0.29, 0x568888],
  };

  return {
    root,
    pose,
    driver: rider(root),
    carry(name?: string) {
      const data = name ? props[name] : undefined;
      item.visible = !!data;
      if (!data) return;
      item.scale.set(data[0], data[1], data[2]);
      item.material.color.setHex(data[3]);
      item.position.set(0, -0.02, 0.04);
    },
    dispose() {
      item.geometry.dispose();
      item.material.dispose();
      root.removeFromParent();
      pose.dispose();
      root.traverse((o) => {
        if (o instanceof T.SkinnedMesh) {
          o.skeleton.dispose();
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    },
  };
}
export function neighbourScene(
  scene: T.Object3D,
  minute: number,
  canvas: HTMLCanvasElement,
) {
  const plan = neighbourhoodPlan(
      import.meta.env.DEV &&
        new URLSearchParams(location.search).get("lifts") === "off",
    ),
    sim = district(plan, minute);
  const directory = census(plan);

  const groups = new Map<string, ReturnType<typeof actor>>();
  let spots: Spot[] = [];
  let previous = -1;
  let visible: Traffic["visible"];
  function sees(
    a: T.Vector3Like,
    b: T.Vector3Like,
    reach: number,
    counter = false,
  ) {
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    return (
      d > 0.42 &&
      d < reach &&
      Math.abs(a.y - b.y) < 0.6 &&
      (!visible || visible(a, b, counter))
    );
  }
  let local: ReturnType<typeof localStep> = [];

  // Share one silent animated landscape across active TVs. Screens disappear
  // when the viewer leaves and cost no texture uploads while empty.
  const picture = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 v;uniform float clock;
    void main(){
      vec2 p=v*vec2(1.65,1.);
      vec3 c=mix(vec3(1.,.55,.22),vec3(.13,.39,.64),v.y);
      if(distance(p,vec2(1.16,.63))<.13)c=vec3(1.,.93,.64);
      if(v.y<.37+.095*sin(p.x*5.+clock*.38))c=vec3(.24,.31,.42);
      if(v.y<.19+.07*cos(p.x*8.+clock*.92))c=vec3(.06,.12,.18);
      gl_FragColor=vec4(c,1.);
    }`,
  });
  const panel = new T.PlaneGeometry(1, 1),
    screens: T.Mesh[] = [];
  const extras = new Map<string, ReturnType<typeof actor>>();
  const actors = new Map<string, ReturnType<typeof actor>>();
  const court = plan.court,
    hoop = worldPoint(court, 0, -3.95),
    height = elevation(hoop.x, hoop.z);
  const players = plan.residents.filter((p) => p.site === "court");
  const ball = new T.Mesh(
    new T.SphereGeometry(0.122, 12, 8),
    new T.MeshStandardMaterial({ color: 0xf57d27 }),
  );
  ball.visible = false;
  scene.add(ball);
  const gallery = places.find((v) => v.code === plan.sites.gallery)!;
  // Decorative panels set flush with the inside wall, outside the centre aisle.
  const panels = Array.from({ length: 6 }, (_, i) => {
    const mesh = new T.Mesh(
      new T.BoxGeometry(0.05, 1.5, 0.61),
      new T.MeshStandardMaterial({
        color: [0xce9449, 0x568888, 0x923f36][i % 3]!,
      }),
    );
    const at = address(gallery, -gallery.w / 2 + 0.18, (i - 2.5) * 0.65);
    mesh.position.set(at.x, gallery.floor + 1.6, at.z);
    mesh.rotation.y = gallery.r;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });
  const fleet = new Map([
    ["WI-DELIVERY-01", passengerCar(11, "#b86635")],
    ["WI-SHARE-01", passengerCar(1, "#396784")],
  ]);
  for (const [id, { frame: mesh }] of fleet) {
    mesh.name = id;
    mesh.visible = false;
    scene.add(mesh);
  }
  let release: { round: number; point: T.Vector3 } | undefined;
  let focus = "",
    next = 0;
  const inspect = () =>
    console.table(
      plan.residents.map((p) => ({
        id: p.id,
        name: p.name,
        home: p.home,
        duty: p.role,
        destination: p.code,
        ...liveLocate(p, sim.state.time, sim.state.motion),
        memory: sim.state.notes[p.id],
      })),
    );
  function sitWeight(id: string) {
    const t = sim.state.tickets.find(
      (o) => o.id === id && o.stage === "eating",
    );
    if (!t) return 0;
    const left = t.until - sim.state.time;
    return T.MathUtils.smoothstep(Math.min(left, 20 - left), 0, 1.65);
  }
  function position(p: (typeof plan.residents)[number]) {
    const s = sim.state,
      q = liveLocate(p, s.time, s.motion);
    if (
      q.state === "site" &&
      p.site === "court" &&
      s.match === "playing" &&
      s.life.sport.pair.includes(players.indexOf(p))
    ) {
      const player = players.indexOf(p);
      const movement = worldPoint(
        court,
        [-2, 2, 4.2][player]! + 0.36 * Math.sin(s.time * 1.1 + player),
        1 + 0.6 * Math.cos(s.time * 0.9 + player),
      );
      q.x = movement.x;
      q.z = movement.z;
      q.y = elevation(q.x, q.z) - 0.05;
    }
    if (p.dining && q.state === "site") {
      const w = sitWeight(p.id);
      q.x += (p.dining.x - q.x) * w;
      q.z += (p.dining.z - q.z) * w;
      q.yaw = p.dining.yaw - Math.PI;
    }
    return q;
  }
  const follow = (e: Event) => {
    const id = (e as CustomEvent).detail;
    focus = plan.residents.some((r) => r.id === id) ? id : "";
  };
  canvas.addEventListener("inspect-citizens", inspect);
  canvas.addEventListener("follow-resident", follow);
  return {
    sim,
    directory,
    plan,
    sample(delta: number, eye: T.Vector3, traffic: Traffic, rain = false, inVehicle?:ReadonlySet<string>) {
      visible = traffic.visible;
      const t = sim.state.time;
      if (t < previous || t - previous > 0.15) {
        const span = t - previous;
        previous = t;
        const old = spots;
        spots = clusters(
          t,
          rain,
          sim.state.life.hiring.until > t,
          sim.state.life.hiring.pending,
        )
          .concat(beachVisitors(t, rain, eye))
          .filter(
            (p) =>
              Math.hypot(p.x - eye.x, p.z - eye.z) < 72 &&
              Math.abs(p.y - eye.y) < 6,
          )
          .map((p) => {
            const prev = old.find((a) => a.id === p.id);
            // A room change (including shelter from rain) is a schedule cut.
            // Never interpolate through the walls, bed or reception desk.
            if (prev && p.id.startsWith("STAY-") && prev.task !== p.task &&
              [prev.task,p.task].some(t=>t==="Sleeping at hotel" || t==="In guest room")) return p;
            if (prev && span > 0 && span < 1) {
              const dx = p.x - prev.x,
                dz = p.z - prev.z;
              const d = Math.hypot(dx, dz),
                step = span * 1.38;
              if (d > step) {
                p.x = prev.x + dx * step;
                p.z = prev.z + dz * step;
                p.yaw = Math.atan2(-dx, -dz);
                p.action = "Stroll";
                p.speed = 1.8;
              }
            }
            if (
              prev &&
              p.speed &&
              traffic.sweep &&
              !traffic.sweep(p.id, prev, p, false)
            )
              return { ...prev, speed: 0 };
            return p;
          });
      }
      local = localStep(
        directory.people,
        sim.state.street,
        sim.state.time,
        delta,
        eye,
        {
          ...traffic,
          items: [
            ...traffic.items,
            ...sim.obstacles(),
            ...spots.map((p) => ({ ...p, radius: 0.38 })),
          ],
        },
        inVehicle,
      );
    },
    footprints(): Footprint[] {
      const s = sim.state;
      return [
        ...spots,

        ...plan.residents.map((p) => {
          const q = position(p);
          return { ...q, id: p.id, vehicle: q.driving };
        }),
        ...local.filter((r) => r.q.state !== "Sleeping").map((r) => r.q),
        ...vehiclesAt(plan, s.time, s.motion)
          .filter((c) => c.mode === "parked")
          .map((c) => ({
            ...c.pose,
            id: "parked/" + c.id,
            vehicle: true,
            driver: c.driver,
          })),
      ];
    },
    render(dt: number, eye: { x: number; z: number }) {
      const s = sim.state;
      const near = (p: { x: number; z: number }) =>
        Math.hypot(p.x - eye.x, p.z - eye.z);
      const trips = vehiclesAt(plan, s.time, s.motion);
      const line = (a: string, b: string) =>
        a < b === (Math.floor(s.time / 3.51) % 2 === 0);
      for (const car of trips) {
        const mesh = fleet.get(car.id)!.frame;
        mesh.visible = near(car.pose) < 115 || car.driver === focus;
        if (!mesh.visible) continue;
        mesh.position.set(car.pose.x, car.pose.y - 0.13, car.pose.z);
        const turn =
          car.pose.yaw + (car.mode === "drive" ? Math.PI : 0) - mesh.rotation.y;
        mesh.rotation.y +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-12 * dt));
        animateCar(fleet.get(car.id)!,dt,car.mode==="drive");
      }
      let spawned = false;

      for (const [id, a] of groups)
        if (!spots.some((q) => q.id === id)) {
          a.dispose();
          groups.delete(id);
        }
      for (const q of spots) {
        let a = groups.get(q.id);
        if (!a) {
          if (spawned) continue;
          const p = byId.get(q.id)!;
          a = actor(q.friday && p.role === "Employer" ? { ...p, look: 13 } : p);
          groups.set(q.id, a);
          scene.add(a.root);
          a.root.rotation.y = q.yaw;
          spawned = true;
        }
        const remote = q.task === "Interview call";
        const talking = q.action === "Talk" || q.task === "Catching up";
        const partner =
          talking && !remote
            ? spots.find(
                (o) =>
                  o !== q &&
                  groups.has(o.id) &&
                  o.task !== "Interview call" &&
                  (o.action === "Talk" ||
                    o.task === "Catching up" ||
                    o.task === "Packing lunch") &&
                  sees(q, o, 3.2, o.task !== q.task),
              )
            : undefined;
        const speaking =
          !!partner &&
          (partner.task === "Packing lunch" || line(q.id, partner.id));
        const turn =
          (partner && q.action !== "Sit"
            ? Math.atan2(q.x - partner.x, q.z - partner.z)
            : q.yaw) - a.root.rotation.y;
        a.root.rotation.y +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-7 * dt));
        a.root.position.set(q.x, q.y, q.z);
        a.root.userData.activity = q.task;
        if (q.task === "Sleeping at hotel") {
          a.pose.update(dt, 0, true);
          a.pose.layer(dt, undefined);
          a.root.rotation.set(Math.PI / 2, q.yaw, 0, "YXZ");
          continue;
        }
        a.root.rotation.x = 0;
        a.pose.update(
          dt,
          q.speed,
          true,
          q.action === "Talk" && !speaking && !remote ? "Formal" : q.action,
        );
        if (q.action === "Sit")
          sitAt(
            a.root,
            "bench",
            new T.Vector3(q.x, q.y - 0.045, q.z),
            s.time,
            q.task === "Catching up" && speaking,
          );
        a.pose.layer(
          dt,
          q.task === "Interview call"
            ? "Call"
            : q.action === "Talk" && speaking
              ? "Converse"
              : undefined,
        );
        if (q.action === "Sit") a.pose.speech(dt, speaking);
        a.carry(q.task === "Reviewing applications" ? "file" : undefined);
      }
      for (const p of plan.residents) {
        const q = position(p);
        let a = actors.get(p.id);
        if (near(q) > 86 && p.id !== focus) {
          if (a) {
            a.dispose();
            actors.delete(p.id);
          }
          continue;
        }
        if (!a) {
          if (spawned) continue;
          a = actor(p);
          actors.set(p.id, a);
          scene.add(a.root);
          spawned = true;
        }
        a.driver.reset(scene);
        a.root.visible = true;
        if ((q.driving || q.transfer) && p.motor) {
          a.carry();
          a.pose.update(dt, 0, true);
          a.pose.layer(dt, q.driving ? "Steer" : undefined);
          a.driver.sit(fleet.get(p.motor.car)!, dt, q.transfer);
          continue;
        }
        const walk = q.rate > 0.02 && (q.state === "back" || q.state === "out");
        const sport = q.state === "site" && p.site === "court";
        const resting = sport && s.round === 12 && s.time % 1440 < 835;

        const watching =
          sport &&
          s.match === "playing" &&
          !s.life.sport.pair.includes(players.indexOf(p));
        const focusPlayer = players[s.shooter];
        const target = watching && focusPlayer ? position(focusPlayer) : hoop;
        const duty = q.state === "site" ? activity(p, s) : undefined;
        const peer =
          duty?.pose === "Talk" || resting
            ? plan.residents
                .filter((o) => o !== p && o.site === p.site && actors.has(o.id))
                .map(position)
                .find((o) => o.state === "site" && sees(q, o, 3.6, true))
            : undefined;
        const turn =
          (peer
            ? Math.atan2(q.x - peer.x, q.z - peer.z)
            : sport
              ? Math.atan2(q.x - target.x, q.z - target.z)
              : q.yaw + Math.PI) - a.root.rotation.y;
        a.root.rotation.y +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-10 * dt));
        a.root.position.set(q.x, q.y + 0.025, q.z);
        const call =
          p.id === "WI-N305" && s.life.hiring.until > s.time && !q.driving;
        const playing =
          sport &&
          s.match === "playing" &&
          s.life.sport.pair.includes(players.indexOf(p));
        const reach = playing && s.shooter === players.indexOf(p);
        a.pose.update(
          dt,
          walk ? 1.55 * q.rate : playing && !reach ? 0.55 : 0,
          true,
          walk
            ? "Stroll"
            : watching
              ? undefined
              : reach
                ? "Reach"
                : duty?.pose === "Talk" && !peer
                  ? "Formal"
                  : (duty?.pose ?? "Formal"),
        );
        a.pose.layer(
          dt,
          call
            ? "Call"
            : sport || (!peer && duty?.pose === "Talk")
              ? undefined
              : duty?.layer,
        );
        if (p.dining && duty?.pose === "Sit") {
          a.root.rotation.y = p.dining.yaw;
          sitAt(
            a.root,
            "dining",
            new T.Vector3(q.x, q.y, q.z),
            s.time,
            false,
            sitWeight(p.id),
            true,
          );
        }
        if (watching) watchPlay(a.root, s.time);
        if (playing) shotPose(a.root, (s.time % 5) / 5, reach);
        a.carry(duty?.prop);
      }
      for (const [id, a] of extras)
        if (!local.some((r) => r.p.id === id)) {
          a.dispose();
          extras.delete(id);
        }
      let films = 0;
      picture.uniforms.clock!.value = s.time;
      for (const { p, q, m, friend } of local) {
        let a = extras.get(p.id);
        if (!a) {
          if (spawned) continue;
          spawned = true;
          a = actor(p);
          if (p.age < 18) a.root.scale.setScalar(0.69 + p.age * 0.015);
          extras.set(p.id, a);
          scene.add(a.root);
        }
        const greeting =
          m.reason === "Greeting" && friend && sees(q, friend, 2.6)
            ? friend
            : undefined;
        a.root.position.set(q.x, q.y + 0.02, q.z);
        if (q.state === "Sleeping") {
          a.pose.update(dt, 0, true, "Formal");
          a.pose.layer(dt, undefined);
          a.carry();
          a.root.rotation.set(Math.PI / 2, q.yaw, 0, "YXZ");
          continue;
        }
        a.root.rotation.x = 0;
        a.root.rotation.y = greeting
          ? Math.atan2(q.x - greeting.x, q.z - greeting.z)
          : q.yaw + Math.PI;
        const move =
          (q.state === "out" ||
            q.state === "back" ||
            q.state === "Moving indoors") &&
          !greeting &&
          m.rate > 0.01;
        const family =
          q.state === "Household chat" &&
          local.find(
            (o) =>
              o.p.home === p.home &&
              o.p.id !== p.id &&
              o.q.state === q.state &&
              sees(q, o.q, 4, true),
          );
        const conversation =
          family ||
          (q.state === "Hall conversation" &&
            local.find(
              (o) =>
                o.p.id === p.rooms?.partner &&
                o.q.state === q.state &&
                sees(q, o.q, 2.8),
            ));
        if (conversation && !family)
          a.root.rotation.y = Math.atan2(
            q.x - conversation.q.x,
            q.z - conversation.q.z,
          );
        const seated =
          (p.slot === 1 &&
            !["Moving indoors", "out", "back"].includes(q.state)) ||
          (!p.slot && q.state === "Household chat") ||
          ["Watching a film", "Lounging", "Eating", "Resting by bed"].includes(
            q.state,
          );
        const speaking = greeting
          ? line(p.id, greeting.id)
          : !!conversation && line(p.id, conversation.p.id);
        const preparing = q.state === "Preparing food";
        a.pose.update(
          dt,
          move ? m.rate * 1.4 : 0,
          true,
          move
            ? "Stroll"
            : speaking
              ? "Talk"
              : seated
                ? "Sit"
                : preparing
                  ? "Reach"
                  : "Formal",
        );
        a.carry(q.state === "Eating" ? "bowl" : undefined);
        if (preparing) prepareFood(a.root, s.time);
        if (seated && p.rooms) {
          const bed = q.state === "Resting by bed";

          const settle =
            "settle" in q && typeof q.settle === "number"
              ? T.MathUtils.smoothstep(q.settle, 0, 1)
              : 1;
          const gap = (bed ? 0.78 : p.rooms.gap) * settle;
          if (q.state === "Watching a film") {
            const screen = screens[films] ?? new T.Mesh(panel, picture);
            if (!screen.parent) {
              screens.push(screen);
              scene.add(screen);
            }
            const at = p.rooms.screen,
              wide = p.rooms.deep;
            screen.position.set(at.x, at.y + (wide ? 1.35 : 1.62), at.z);
            screen.rotation.y = p.rooms.angle + Math.PI;
            screen.scale.set(wide ? 1.8 : 1.2, wide ? 1.08 : 0.75, 1);
            screen.visible = true;
            films++;
          }
          const base = new T.Vector3(
            q.x - Math.sin(q.yaw) * gap,
            q.y,
            q.z - Math.cos(q.yaw) * gap,
          );
          sitAt(
            a.root,
            bed ? "bedside" : p.rooms.deep ? "deep" : "compact",
            base,
            s.time,
            !!family && speaking,
            settle,
            q.state === "Eating",
          );
        }
        if (family && seated) {
          const look =
            Math.atan2(q.x - family.q.x, q.z - family.q.z) - a.root.rotation.y;
          const head = a.root.getObjectByName("head");
          if (head)
            head.rotation.y += T.MathUtils.clamp(
              Math.atan2(Math.sin(look), Math.cos(look)),
              -0.52,
              0.52,
            );
        }
        a.pose.layer(
          dt,
          greeting ? "Greet" : q.state === "Phone call" ? "Call" : undefined,
        );
      }
      for (let i = films; i < screens.length; i++) screens[i]!.visible = false;
      ball.visible =
        s.life.sport.receiver >= 0 && s.shooter >= 0 && near(hoop) < 96;
      if (ball.visible) {
        const shooter = players[s.shooter]!;
        const nextIndex = s.life.sport.receiver;
        const receiver = players[nextIndex]!;
        const u = (s.time % 5) / 5;
        const hand = (player: typeof shooter) => {
          const root = actors.get(player.id)?.root;
          if (root)
            return root
              .getObjectByName("handR")!
              .getWorldPosition(new T.Vector3())
              .add(new T.Vector3(0, 0.04, 0));
          const at = player.station;
          const yaw = Math.atan2(hoop.x - at.x, hoop.z - at.z);
          return new T.Vector3(
            at.x + 0.5 * Math.sin(yaw),
            at.y + 1.23,
            at.z + 0.5 * Math.cos(yaw),
          );
        };
        const made = s.life.sport.hit;
        const rim = new T.Vector3(
          hoop.x + (made ? 0 : 0.48),
          height + 3.05,
          hoop.z,
        );
        const source = hand(shooter);
        const round = Math.floor(s.time / 5);
        if (u < 0.39 || release?.round !== round)
          release = { round, point: source.clone() };
        const pos = possession(
          u,
          u < 0.39 ? source : release.point,
          hand(receiver),
          rim,
          height,
        );
        ball.position.copy(pos);
        ball.rotation.x = 10 * s.time;
      }
      panels.forEach(
        (o, i) => (o.visible = i < s.panels && near(o.position) < 60),
      );
      next -= dt;
      if (next <= 0) {
        next = 0.35;
        canvas.dataset.neighbourhood = JSON.stringify({
          time: s.time,
          population: directory.local,
          visitors: directory.visitors,
          local: local.map(({ p, q, m }) => ({
            id: p.id,
            name: p.name,
            home: p.home,
            origin: p.origin,
            task: m.reason || q.state,
            household: p.household,
            role: p.role,
            contacts: p.contacts,
          })),
          active: actors.size + extras.size + groups.size,
          clusters: spots.map((q) => [q.id, q.task]),
          motion: s.motion,
          focus,
          served: s.served,
          approved: s.approved,
          panels: s.panels,
          room: s.room,
          score: s.score,
          match: s.match,
          last: s.events.at(-1),
          people: plan.residents.map((p) => {
            const q = position(p);
            return {
              id: p.id,
              name: p.name,
              role: p.role,
              home: p.home,
              station: p.resource,
              next: q.state === "home" || q.state === "out" ? p.start : p.end,
              transport: q.driving ? p.motor?.car : q.state,
              task: q.state === "site" ? activity(p, s).task : q.state,
              reason: q.reason,
              rendered: actors.get(p.id)?.root.visible ?? false,
              history: s.life.journal[p.id] ?? [],
              x: q.x,
              y: q.y,
              z: q.z,
            };
          }),
          life: s.life,
          files: s.tray,
          orders: s.tickets,
          claims: s.claims,
          work: {
            prep: s.prep,
            stock: s.stock,
            portions: s.portions,
            labor: s.labor,
            materials: s.materials,
            clean: s.clean,
          },
          trips,
        });
      }
    },
    camera(camera: T.Camera) {
      const a = actors.get(focus);
      if (!a) return;
      const p = a.root.getWorldPosition(new T.Vector3());
      if (Math.hypot(p.x - court.x, p.z - court.z) < 6) {
        const eye = worldPoint(court, 1.7, 8.8),
          target = worldPoint(court, 0.78, -0.87);
        camera.position.set(eye.x, height + 5.4, eye.z);
        camera.lookAt(target.x, height + 1.55, target.z);
        return;
      }
      camera.position.set(p.x + 3.2, p.y + 2.45, p.z + 4.6);
      camera.lookAt(p.x, p.y + 1, p.z);
    },
    dispose() {
      screens.forEach((screen) => screen.removeFromParent());
      picture.dispose();
      panel.dispose();
      for (const a of extras.values()) a.dispose();
      for (const a of actors.values()) a.dispose();

      for (const a of groups.values()) a.dispose();
      for (const car of fleet.values()) car.frame.removeFromParent();
      for (const o of [...panels, ball]) {
        o.removeFromParent();
        o.geometry.dispose();
        o.material.dispose();
      }
      canvas.removeEventListener("inspect-citizens", inspect);
      canvas.removeEventListener("follow-resident", follow);
      delete canvas.dataset.neighbourhood;
    },
  };
}
