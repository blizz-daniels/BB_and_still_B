import { currentOrder } from "../../simulation/day";
import { yieldContact } from "../physics/impact";
import * as T from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { ResidentMotion } from "../../engine/tyron/ResidentMotion";
import { createCitizen } from "../kalagos/citizen-model";
import type { CitizenAppearance } from "../kalagos/residents";
import { distance, sites, type XZ } from "../../world/kalagun";
import { trading, type Day } from "../../simulation/day";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import { group } from "./geometry";

export const road8Driver = {
  name: "Road 8 driver",
  appearance: {
    style: "cap",
    skin: 0x64361b,
    shirt: 0xe19537,
    trim: 0x723a14,
    hair: 0x243131,
    trousers: 0x233753,
    height: 1,
  },
} satisfies { name: string; appearance: CitizenAppearance };

type Plan = [string, XZ, number, CitizenAppearance["style"], number, [number, number][]];
export const defs: Plan[] = [
  [
    "mommy",
    sites.mommy,
    0xd65233,
    "headwrap",
    Math.atan2(sites.mommy.x - sites.store.x, sites.mommy.z - sites.store.z),
    [],
  ],
  ["sodiq", sites.sodiq, 0x286175, "cap", 0.8, []],
  ["dispatch", sites.dispatch, 0x368255, "twists", Math.PI, []],
  [
    "Ada",
    { x: 227, z: 391.9 },
    0x9a3857,
    "headwrap",
    0,
    [
      [238, 390.7],
      [244, 388.9],
      [244, 401],
      [238, 404],
      [227, 404],
    ],
  ],
  [
    "Yemi",
    { x: 233, z: 402 },
    0xf19527,
    "crop",
    1.3,
    [
      [246, 400],
      [255, 408],
    ],
  ],
  [
    "Segun",
    { x: 249, z: 386 },
    0x226759,
    "cap",
    1.4,
    [
      [234, 388],
      [225, 387],
    ],
  ],
  [
    "Joy",
    { x: 260, z: 425 },
    0xb04132,
    "twists",
    0,
    [
      [252, 411],
      [261, 406],
    ],
  ],
  [
    "Nneka",
    { x: 320, z: 356 },
    0xe79535,
    "headwrap",
    Math.PI,
    [
      [328, 353],
      [328, 359],
    ],
  ],
  ["John", { x: 311, z: 351 }, 0x36648e, "cap", Math.PI, [[318, 352]]],
  [
    "Dayo",
    { x: 244, z: 401 },
    0xd78056,
    "cap",
    Math.PI,
    [
      [254, 401],
      [255, 413],
      [244, 412],
    ],
  ],
  [
    "Ola",
    { x: 245, z: 380 },
    0x49836f,
    "crop",
    0,
    [
      [238, 380],
      [234, 387],
    ],
  ],
];

export function streetIdentity(name: string, shirt: number, style: CitizenAppearance["style"]) {
  const shade = [...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  return {
    name,
    appearance: {
      shirt,
      style,
      skin: [0x75462d, 0x6b3e2c, 0x915236, 0x573023, 0x804431][shade % 5]!,
      hair: style === "headwrap" ? (name === "mommy" ? 0xf2ad33 : 0x943855) : style === "cap" ? 0x263836 : 0x211919,
      trim: name === "sodiq" ? 0xffb946 : name === "dispatch" ? 0xffbf4c : 0xf1deb4,
      trousers: [0x293848, 0x48342f, 0x233c40][shade % 3]!,
      height: style === "headwrap" ? 0.955 : name === "sodiq" ? 1.02 : 0.94 + (shade % 7) / 100,
    },
  };
}
export function residents(scene: T.Scene, physics: PhysicsWorld, d: Day) {
  const roster = new Map<string, { root: T.Group; motion: ResidentMotion }>();
  function update(dt: number, player: T.Vector3) {
    for (const [name, at, shirt, style, yaw, path] of defs) {
      let person = roster.get(name);
      const far = distance(person?.root.position ?? at, player);
      const working = trading(d.minute) || name === "dispatch" || name === "Ola";
      if (!person && far < 40 && working) {
        const citizen = createCitizen(streetIdentity(name, shirt, style), (at.x % 1) + name.length * 0.12);
        const root = citizen.root;
        root.position.set(at.x, 0, at.z);
        root.rotation.y = yaw;
        const contact = new T.Mesh(
          new T.CircleGeometry(0.31, 12),
          new T.MeshBasicMaterial({ color: 0x22170c, transparent: true, opacity: 0.29, depthWrite: false }),
        );
        contact.position.y = 0.045;
        contact.rotation.x = -Math.PI * 0.5;
        root.add(contact);
        scene.add(root);
        const motion = new ResidentMotion(citizen, 1.15, physics.world, RAPIER, path);
        motion.yieldToPedestrians();
        person = { root, motion };
        roster.set(name, person);
      }
      if (!person) continue;
      if (far > 52 || (!working && far > 12)) {
        person.motion.dispose();
        scene.remove(person.root);
        disposeMeshScene(person.root);
        roster.delete(name);
      } else person.motion.update(dt, player);
    }
  }
  const parcel = group(scene, sites.mommy);
  const cargo = new T.Mesh(new T.BoxGeometry(0.372, 0.235, 0.26), new T.MeshLambertMaterial({ color: 0xc88a47 }));
  parcel.add(cargo);
  const band = new T.Mesh(new T.BoxGeometry(0.055, 0.24, 0.267), new T.MeshLambertMaterial({ color: 0xeac79a }));
  parcel.add(band);
  return {
    update,
    contact(p: XZ & { y: number }, v: XZ, dt: number) {
      for (const { root, motion } of roster.values()) {
        const push = yieldContact(p, v, root.position, dt);
        if (push) motion.displace(push.x, push.z);
      }
    },
    location: (key: string) => roster.get(key)?.root.position,
    pose: (key: string) => roster.get(key)?.root.userData.motion,
    talk: (key: string, p: T.Vector3) => roster.get(key)?.motion.talk(p),
    speak(key: string, dt: number) {
      roster.get(key)?.motion.character.animate(dt, 0, true);
    },
    carry(roots: T.Group[]) {
      parcel.visible = currentOrder(d).delivery === "carrying" && d.bus.passenger !== currentOrder(d).courier && d.car.driver !== currentOrder(d).courier;
      if (currentOrder(d).courier && parcel.visible) {
        const actor = roots[currentOrder(d).courier === "charles" ? 0 : 1]!;
        const onCart = currentOrder(d).courier === "reggie" && d.generator === "trolley";
        if (onCart) parcel.position.set(0, 0.92, 0.77);
        else parcel.position.set(0, 1.135, -0.358);
        actor.localToWorld(parcel.position);
        parcel.rotation.y = actor.rotation.y;
      }
    },
    walkers: () => Array.from(roster.values(), (o) => o.root.position),
    dispose: () => {
      for (const o of roster.values()) o.motion.dispose();
      roster.clear();
    },
  };
}
