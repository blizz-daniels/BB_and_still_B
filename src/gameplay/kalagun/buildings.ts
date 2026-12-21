import * as T from "three";
import { inShop, atHome, home, shop, works, placed, sites, local, distance, type Place } from "../../world/kalagun";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { powered, type Day, type Door } from "../../simulation/day";
import { batch, box, group, sign, solid, type Pack } from "./geometry";

export function buildings(scene: T.Scene, physics: PhysicsWorld, pack: Pack, d: Day) {
  const house = group(scene, home, home.yaw),
    market = group(scene, shop, shop.yaw),
    garage = group(scene, works, works.yaw);
  const hinges: { key: Door; update: (dt: number) => void }[] = [];
  const wall = (s: Place, x: number, z: number, w: number, l: number, h = 2.95, y = h / 2) =>
    solid(physics, placed(s, x, z), y, w, h, l, s.yaw);
  function door(
    key: Door,
    site: Place,
    x: number,
    z: number,
    width: number,
    height: number,
    color: number,
    dir: number,
  ) {
    const pivot = placed(site, x - width / 2, z);
    const frame = group(scene, pivot, site.yaw);
    const model = group(frame, { x: 0, z: 0 });
    box(model, color, width / 2, height / 2, 0, width, height, 0.09);
    for (const y of [0.15, height - 0.15]) box(model, 0xcda663, width / 2, y, 0, width, 0.09, 0.115);
    for (let u = 0.12; u < width; u += 0.22) box(model, 0x325654, u, height / 2, 0, 0.027, height, 0.115);
    box(model, 0xe6ba60, width - 0.16, 0.99, 0, 0.07, 0.24, 0.23);
    batch(model);
    let amount = Number(d.doors[key]);
    const body = wall(site, x, z, width, 0.09, height);
    function update(dt: number) {
      const target = Number(d.doors[key]);
      if (dt && target === amount) return;
      amount = T.MathUtils.clamp(amount + Math.sign(target - amount) * dt * 2.6, 0, 1);
      frame.rotation.y = site.yaw + dir * amount * Math.PI * 0.5;
      const center = placed({ ...pivot, yaw: frame.rotation.y }, width / 2, 0);
      body.setTranslation({ ...center, y: height / 2 }, true);
      body.setRotation(frame.quaternion, true);
    }
    update(0);
    hinges.push({ key, update });
  }
  // Parent-local property, already including the compound. Keep the original rooms, stock,
  // furnishing and fixtures. Replace the narrow lobby, obstructing stall and finished upstairs.
  function furnish(model: T.Group, base: T.Group, site: Place, isHome: boolean) {
    model.updateMatrixWorld(true);
    const bounds = new T.Box3(),
      center = new T.Vector3(),
      size = new T.Vector3();
    model.traverse((n) => {
      if (n instanceof T.Mesh || !n.name) return;
      bounds.setFromObject(n);
      bounds.getCenter(center);
      bounds.getSize(size);
      if (
        /^Upper_floor|^Standing_seam|^Lower_roof|^Concrete_stair|^Compound_gate|^Armchair|^Market_stall|^Interior_door|^Glass_storefront_door|^Potted_plant/.test(
          n.name,
        ) ||
        (isHome && /^Exterior_wall/.test(n.name) && center.z > 8.3) ||
        (/^Partition_wall/.test(n.name) && (isHome ? center.z > 3.53 : center.z > 2.4))
      )
        n.visible = false;
      if (
        n.visible &&
        center.y < 2 &&
        /^Double_bed|^Wardrobe_[a-f0-9]+$|^Refrigerator_[a-f0-9]+$|^Three_seater|^Coffee_table|^Television_stand_[a-f0-9]+$|^Kitchen_counter_[a-f0-9]+$|^Standing_fan_[a-f0-9]+$|^Display_shelves|^Chest_freezer_[a-f0-9]+$|^Storage_shelves|^Garden_bench|^Compound_wall/.test(
          n.name,
        )
      )
        wall(site, center.x, center.z, size.x, size.z, size.y, center.y);
    });
    base.add(model);
  }
  furnish(pack.flat, house, home, true);
  furnish(pack.grocer, market, shop, false);
  // Measured exterior corners, window sills, and door gaps. The source floor proxies
  // describe whole rooms; a solid proxy there would seal every entrance.
  for (const [s, w, l, x, gap] of [
    [home, pack.flatSize.width, pack.flatSize.depth, 6.25, 1.65],
    [shop, pack.shopSize.width, pack.shopSize.depth, 1.8, 1.62],
  ] as const) {
    wall(s, w / 2, 0, w, 0.2);
    for (const xx of [0, w]) wall(s, xx, l / 2, 0.2, l);
    const a = x - gap / 2,
      b = x + gap / 2;
    wall(s, a / 2, l, a, 0.2);
    wall(s, (b + w) / 2, l, w - b, 0.2);
    wall(s, x, l, gap, 0.2, 0.75, 2.575);
    if (s === home) {
      for (const [xx, ww] of [
        [a / 2, a],
        [(b + w) / 2, w - b],
      ] as const) {
        box(house, 0xd4a474, xx, 1.475, l, ww, 2.95, 0.22);
        box(house, 0x206559, xx, 0.41, l, ww, 0.82, 0.26);
        box(house, 0x274c53, xx, 1.68, l + 0.13, 1.83, 1.15, 0.1);
        for (let j = -3; j <= 3; j++) box(house, 0xdeb775, xx + j * 0.29, 1.68, l + 0.2, 0.045, 1.26, 0.04);
      }
      box(house, 0xe3bf8e, x, 2.575, l, gap, 0.75, 0.22);
    }
  }
  for (const [s, z, doors, w] of [
    [home, 3.52, [1.36, 5.61, 9.62], 12],
    [shop, 2.29, [2.69, 8.06], 10.75],
  ] as const) {
    let start = 0;
    for (const end of [...doors.map((x) => x - 0.45), w]) {
      wall(s, (start + end) / 2, z, end - start, 0.16);
      start = end + 0.9;
    }
  }
  for (const x of [4.25, 8.5]) wall(home, x, 1.76, 0.16, 3.52);
  wall(shop, 5.375, 1.15, 0.16, 2.29);
  for (const [x, z, w, l] of [
    [6, -1.87, 18, 0.16],
    [14.85, 5.3, 0.16, 14.5],
  ] as const) {
    box(house, 0xa98f71, x, 0.86, z, w, 1.72, l);
    wall(home, x, z, w, l, 1.72);
  }
  door("gate", home, 7.58, 12.48, 3, 1.86, 0x19574f, -1);
  door("door", home, 6.25, 8.5, 1.63, 2.19, 0x794526, -1);
  door("store", shop, 1.8, 8, 1.6, 2.19, 0x19574f, -1);
  // Slab void 1.44 x 4.36 m. The ramp top follows the tread noses.
  for (const [x, z, w, l] of [
    [3.63, 4.25, 7.26, 8.5],
    [10.35, 4.25, 3.3, 8.5],
    [7.98, 1.6, 1.44, 3.2],
    [7.98, 8.03, 1.44, 0.94],
  ] as const) {
    box(house, 0xa39586, x, 3.04, z, w, 0.18, l);
    wall(home, x, z, w, l, 0.18, 3.04);
  }
  const angle = Math.atan2(3.13, 4.36);
  solid(
    physics,
    atHome(7.98, 5.38),
    1.565 - 0.075 / Math.cos(angle),
    1.42,
    0.15,
    Math.hypot(4.36, 3.13),
    home.yaw,
    angle,
  );
  for (let i = 0; i < 20; i++) {
    const z = 7.56 - (i + 0.5) * 0.218,
      h = (i + 1) * 0.1565;
    box(house, i % 2 ? 0xb6a698 : 0xbbaa97, 7.98, h / 2, z, 1.42, h, 0.218);
    if (i % 3 === 0) box(house, 0x433933, 8.66, h + 0.45, z, 0.048, 0.9, 0.048);
  }
  box(house, 0x563928, 8.66, 2.55, 5.38, 0.065, 0.075, 5.41).rotateX(angle);
  for (const x of [7.23, 8.73]) {
    wall(home, x, 5.38, 0.065, 4.36, 0.94, 3.6);
    box(house, 0x635047, x, 4.02, 5.38, 0.08, 0.08, 4.36);
    for (let i = 0; i <= 4; i++) box(house, 0x66564e, x, 3.57, 3.2 + i * 1.09, 0.05, 0.9, 0.05);
  }
  for (const [x, z, w, l] of [
    [6, 0.08, 12, 0.16],
    [6, 8.42, 12, 0.16],
    [0.08, 4.25, 0.16, 8.5],
    [11.92, 4.25, 0.16, 8.5],
  ] as const) {
    wall(home, x, z, w, l, 1, 3.63);
    for (let i = 0; i < 4; i++) box(house, i % 2 ? 0x958677 : 0xab9781, x, 3.25 + i * 0.25, z, w, 0.234, l);
  }
  for (const x of [0.2, 5, 11.8])
    for (const z of [0.2, 8.3]) {
      box(house, 0x968676, x, 4.35, z, 0.28, 2.44, 0.3);
      for (const a of [-0.09, 0.09]) box(house, 0x85442e, x + a, 5.92, z, 0.03, 0.87, 0.03);
    }
  for (let i = 0; i < 18; i++)
    box(
      house,
      0x887969,
      1.1 + (i % 3) * 0.48,
      3.25 + Math.floor(i / 6) * 0.25,
      3 + (i % 6 > 2 ? 0.26 : 0),
      0.46,
      0.23,
      0.24,
    );
  const chair = group(scene, sites.chair, home.yaw);
  box(chair, 0xb66b33, 0, 0.24, 0, 0.72, 0.48, 0.76);
  box(chair, 0x925731, -0.31, 0.58, 0, 0.15, 0.51, 0.78);
  const seat = wall(home, 0.68, 6.2, 0.72, 0.76, 0.8);
  let lastChair: boolean | undefined;
  const lamp = new T.Mesh(new T.SphereGeometry(0.15, 10, 6), new T.MeshBasicMaterial());
  lamp.position.set(sites.lamp.x, 2.32, sites.lamp.z);
  scene.add(lamp);
  box(house, 0x645747, 3.9, 0.04, 10.8, 1.7, 0.08, 1.1);
  sign(scene, "K17", "GENERATOR BAY", atHome(3.9, 12.28).x, 1.05, atHome(3.9, 12.28).z, 1.8, home.yaw + Math.PI);
  sign(scene, "NEW HAVEN", "12    /    ROAD 8", atHome(4.48, 12.7).x, 1.25, atHome(4.48, 12.7).z, 2.5, home.yaw);
  const awning = group(scene, inShop(2.3, 8.9), shop.yaw);
  for (let i = 0; i < 14; i++)
    box(market, i % 2 ? 0xe89831 : 0xf5da98, 0.2 + i * 0.38, 2.81, 8.59, 0.38, 0.13, 1.4).rotateX(0.22);
  sign(awning, "MOMMY TWINS", "PROVISIONS   •   7 AM – 8 PM", 0.43, 3.48, 0.9, 5.6);
  for (let i = 0; i < 4; i++) {
    box(market, 0x8c532b, 5.8, 0.35 + i * 0.45, 7.38, 4, 0.095, 0.5);
    for (let j = 0; j < 18; j++)
      box(market, [0xc8442b, 0x478153, 0xf3b536][(i + j) % 3]!, 4 + j * 0.21, 0.55 + i * 0.45, 7.4, 0.17, 0.3, 0.28);
  }
  wall(shop, 5.8, 7.38, 4, 0.56, 2);
  box(market, 0xd4b386, 5.375, 3.04, 4, 10.75, 0.17, 8);
  wall(shop, 5.375, 4, 10.75, 8, 0.17, 3.04);
  for (let i = 0; i < 2; i++) {
    const x = i ? 4.55 : 1.08;
    box(market, 0x137455, x, 1.06, 2.59, 1.78, 2.12, 0.32);
    wall(shop, x, 2.59, 1.78, 0.65, 2.12);
    for (let r = 0; r < 4; r++) {
      box(market, 0xe5aa51, x, 0.29 + r * 0.45, 2.75, 1.75, 0.062, 0.42);
      for (let j = 0; j < 7; j++) {
        const u = x - 0.69 + j * 0.23,
          v = 0.48 + r * 0.45;
        box(market, [0xe14b22, 0xe6ae32, 0x378461, 0xaa3226][(r + j) % 4]!, u, v, 2.78, 0.19, 0.31, 0.17);
        box(market, 0xf8d994, u, v, 2.88, 0.18, 0.064, 0.01);
      }
    }
  }
  box(market, 0x237054, 3.78, 0.45, 6.23, 1.65, 0.9, 0.52);
  box(market, 0x995a33, 3.78, 0.93, 6.23, 1.75, 0.1, 0.61);
  wall(shop, 3.78, 6.23, 1.65, 0.54, 1);
  box(market, 0xa88e6b, 4.25, 1.12, 6.21, 0.48, 0.28, 0.35);
  box(market, 0xefd8a5, 4.25, 1.12, 6.21, 0.07, 0.29, 0.36);
  box(market, 0x484a42, 3.43, 1.04, 6.25, 0.37, 0.13, 0.31);
  box(market, 0x639584, 3.43, 1.14, 6.25, 0.24, 0.06, 0.15);
  for (const x of [-5, 5]) {
    box(garage, 0x948979, x, 1.68, 0, 0.2, 3.36, 8);
    wall(works, x, 0, 0.2, 8, 3.36);
    box(garage, 0xb85228, x, 0.65, 0, 0.25, 1.3, 8);
    box(garage, 0xdca453, x * 0.62, 1.67, -4, 3.8, 3.34, 0.19);
    wall(works, x * 0.62, -4, 3.8, 0.2, 3.34);
  }
  wall(works, 0, 4, 10, 0.18, 3.3);
  box(garage, 0xa58466, 0, 1.65, 4, 10, 3.3, 0.18);
  for (let i = 0; i < 52; i++) box(garage, 0x495854, -5.35 + i * 0.21, 3.37 + (i % 2) * 0.045, 0, 0.22, 0.12, 9);
  wall(works, 0, 0, 10, 8, 0.15, 3.35);
  box(garage, 0x57594f, 0, 0.47, 2.55, 8, 0.94, 0.85);
  wall(works, 0, 2.55, 8, 0.9, 0.95);
  for (let i = 0; i < 7; i++) box(garage, i % 2 ? 0xc86b32 : 0x194c42, i - 3, 1.15, 2.55, 0.7, 0.43, 0.54);
  sign(scene, "SODIQ & SONS", "GENERATOR REPAIRS    •    PETROL", 258, 3.06, 431.44, 6.7, Math.PI, "#993f22");
  door("repair", works, 0, -4, 2.4, 2.5, 0xa45325, 1);
  batch(house).material.name="Masonry";
  batch(market).material.name="Masonry";
  batch(garage).material.name="Masonry";
  const gen = group(scene, sites.pad);
  box(gen, 0x222526, 0, 0.19, 0, 0.72, 0.28, 0.54);
  box(gen, 0xbf4426, 0, 0.47, 0, 0.78, 0.24, 0.56);
  for (const x of [-0.4, 0.4]) for (const z of [-0.3, 0.3]) box(gen, 0x272b2d, x, 0.34, z, 0.046, 0.67, 0.046);
  box(gen, 0x292b2b, 0, 0.65, 0.3, 0.87, 0.05, 0.06);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) box(gen, 0x909795, -0.28 + i * 0.064, 0.21, side * 0.283, 0.033, 0.19, 0.025);
    box(gen, 0xe4be68, 0.205, 0.46, side * 0.282, 0.24, 0.075, 0.013);
    box(gen, 0xa59c84, side * 0.39, 0.18, 0, 0.042, 0.22, 0.34);
    box(gen, 0x222d2a, side * 0.418, 0.19, 0, 0.029, 0.135, 0.25);
    box(gen, 0x242927, 0, 0.63, side * 0.295, 0.83, 0.031, 0.034);
  }
  const cap = new T.Mesh(
    new T.CylinderGeometry(0.081, 0.081, 0.05, 12),
    new T.MeshLambertMaterial({ color: 0x373939 }),
  );
  cap.position.set(-0.16, 0.61, 0);
  gen.add(cap);
  batch(gen);
  const lead = group(scene, sites.pad, home.yaw);
  box(lead, 0x1c2121, 0, 0.055, -1.23, 0.038, 0.04, 2.1);
  box(lead, 0x1c2121, 0, 0.65, -2.16, 0.04, 1.3, 0.04);
  box(lead, 0x3b4b4d, 0, 1.23, -2.12, 0.35, 0.44, 0.13);
  batch(lead);
  const powerLED = new T.Mesh(new T.SphereGeometry(0.041, 8, 6), new T.MeshBasicMaterial({ color: 0xbbff67 }));
  powerLED.position.set(0, 1.3, -2.04);
  lead.add(powerLED);
  const wheels = group(scene, sites.pad);
  for (const x of [-0.39, 0.39]) {
    const wheel = new T.Mesh(
      new T.CylinderGeometry(0.145, 0.145, 0.07, 12),
      new T.MeshLambertMaterial({ color: 0x282524 }),
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.14, 0);
    wheels.add(wheel);
    box(wheels, 0x535852, x, 0.6, -0.25, 0.04, 1.06, 0.04).rotateX(-0.59);
  }
  box(wheels, 0x252f2b, 0, 1.04, -0.545, 0.84, 0.052, 0.052);
  batch(wheels);
  const motor = wall(home, 3.9, 10.8, 0.82, 0.6, 0.65);
  function update(dt: number) {
    for (const h of hinges) h.update(dt);
    if (lastChair !== d.chair) {
      lastChair = d.chair;
      const q = atHome(0.68, d.chair ? 5.24 : 6.2);
      chair.position.set(q.x, 0, q.z);
      seat.setTranslation({ ...q, y: 0.4 }, true);
    }
    const r = d.people.reggie;
    lead.visible = d.generator === "connected";
    powerLED.visible = d.running;
    wheels.visible = d.generator === "trolley";
    const p = wheels.visible
      ? placed({ x: r.x, z: r.z, yaw: r.heading }, 0, 0.77)
      : d.generator === "connected"
        ? sites.pad
        : placed(works, -1.58, -0.5);
    gen.position.set(p.x, wheels.visible ? r.y - 0.74 : d.generator === "connected" ? 0.08 : 0, p.z);
    gen.rotation.y = wheels.visible ? r.heading : home.yaw;
    wheels.position.copy(gen.position).y -= 0.1;
    wheels.rotation.y = r.heading;
    if (motor.isEnabled() === wheels.visible) motor.setEnabled(!wheels.visible);
    if (!wheels.visible && distance(p, motor.translation()) > 0.001) motor.setTranslation({ ...p, y: 0.35 }, false);
    lamp.material.color.set(powered(d) ? 0xffea91 : 0x635446);
  }
  update(0);
  function toggle(key: Door) {
    const site = key === "store" ? shop : key === "repair" ? works : home;
    for (const p of Object.values(d.people)) {
      const q = local({ ...sites[key], yaw: site.yaw }, p);
      if (p.y < 2 && Math.abs(q.z) < 0.41 && distance(p, sites[key]) < (key === "gate" ? 1.84 : 1.18))
        return "Step clear of the threshold first.";
    }
    d.doors[key] = !d.doors[key];
    return d.doors[key] ? "Opened" : "Closed";
  }
  function cull(p: Place | { x: number; z: number }, range: number) {
    house.visible = distance(p, home) < range + 16;
    market.visible = distance(p, shop) < range + 10;
    garage.visible = distance(p, works) < range + 10;
  }
  function alignTrolley(root: T.Group) {
    if (!wheels.visible) return;
    // Follow the presented pose between physics steps, including during a sharp turn.
    const yaw = root.rotation.y;
    gen.position.copy(root.position);
    gen.position.x += Math.sin(yaw) * .77;
    gen.position.y += .11;
    gen.position.z += Math.cos(yaw) * .77;
    gen.rotation.y = wheels.rotation.y = yaw;
    wheels.position.copy(gen.position).y -= .1;
  }
  return { update, toggle, cull, alignTrolley };
}
