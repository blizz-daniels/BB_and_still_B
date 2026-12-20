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

export function residents(scene: T.Scene, physics: PhysicsWorld, d: Day) {
  const roster = new Map<string, { root: T.Group; motion: ResidentMotion }>();
  type Plan = [string, XZ, number, CitizenAppearance["style"], number, [number, number][]];
  const defs: Plan[] = [
    ["mommy", sites.mommy, 0xd65233, "headwrap", 2.7, []],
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
  function update(dt: number, player: T.Vector3) {
    for (const [name, at, shirt, style, yaw, path] of defs) {
      let person = roster.get(name);
      const far = distance(person?.root.position ?? at, player);
      const working = trading(d.minute) || name === "dispatch" || name === "Ola";
      if (!person && far < 40 && working) {
        const citizen = createCitizen(
          {
            name,
            appearance: {
              shirt,
              style,
              skin: style === "cap" ? 0x75462d : 0x5b3122,
              hair: style === "headwrap" ? 0xf3b630 : 0x211a15,
              trim: 0xf1bc4e,
              trousers: 0x293848,
              height: style === "headwrap" ? 0.96 : 1,
            },
          },
          at.x % 1,
        );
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
  const cargo = new T.Mesh(new T.BoxGeometry(0.42, 0.29, 0.31), new T.MeshLambertMaterial({ color: 0xc88a47 }));
  parcel.add(cargo);
  const band = new T.Mesh(new T.BoxGeometry(0.06, 0.3, 0.32), new T.MeshLambertMaterial({ color: 0xeac79a }));
  parcel.add(band);
  return {
    update,
    talk: (key: string, p: T.Vector3) => roster.get(key)?.motion.talk(p),
    carry() {
      parcel.visible = d.delivery === "carrying" && d.bus.passenger !== d.courier && d.car.driver !== d.courier;
      if (d.courier && parcel.visible) {
        const p = d.people[d.courier];
        parcel.position.set(p.x + 0.26 * Math.sin(p.heading), p.y + 0.32, p.z + 0.26 * Math.cos(p.heading));
        parcel.rotation.y = p.heading;
      }
    },
    walkers: () => Array.from(roster.values(), (o) => o.root.position),
    dispose: () => {
      for (const o of roster.values()) o.motion.dispose();
      roster.clear();
    },
  };
}
