import * as T from "three";
import { batch, type VehicleData } from "../kalagun/geometry";
import type { Motor } from "./vehicle-physics";
import { chassisHeight } from "./vehicle-physics";
import { createCitizen } from "../kalagos/citizen-model";
import { road8Driver } from "../kalagun/people";
export function driverModel(scene: T.Scene, model: T.Group, spec: VehicleData, motor: Motor) {
  const frame = new T.Group();
  scene.add(frame);
  frame.add(model);
  model.rotation.y = Math.PI;
  frame.updateMatrixWorld(true);
  const wheels = spec.wheels.map((w) => {
    const rim = model.getObjectByName(w.nodeName)!;
    model.attach(rim);
    model.remove(rim);
    batch(rim);
    return { rim, base: rim.position.y };
  });
  const panes = new T.Group(),
    glass: T.Mesh[] = [];
  model.traverse((o) => {
    if (o instanceof T.Mesh && o.material.transparent && o.material.opacity < 0.45) glass.push(o);
  });
  model.add(panes);
  for (const o of glass) {
    panes.attach(o);
    o.material = new T.MeshLambertMaterial({ color: 0xffffff });
  }
  model.remove(panes);
  const shell = batch(model);
  shell.material.dispose();
  const coat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.31, metalness: 0.16, side: T.DoubleSide });
  (shell as T.Mesh).material = coat;
  if (glass.length) {
    const pane = batch(panes);
    pane.material.dispose();
    (pane as T.Mesh).material = new T.MeshPhongMaterial({
      color: 0x91cddd,
      transparent: true,
      opacity: 0.205,
      depthWrite: false,
      side: T.DoubleSide,
      specular: 0xffefe0,
      shininess: 65,
    });
    pane.castShadow = false;
    model.add(panes);
  }
  for (const w of wheels) model.add(w.rim);
  const { length: l, width: b, height } = spec.dimensions;
  const contact = new T.Mesh(
    new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x20150e, transparent: true, opacity: 0.48, depthWrite: false }),
  );
  contact.scale.set(b * 0.616, 1, l * 0.535);
  contact.position.y = 0.038;
  frame.add(contact);
  const brakes = new T.Group();
  frame.add(brakes);
  for (const s of [-1, 1]) {
    const led = new T.Mesh(new T.BoxGeometry(b * 0.18, 0.065, 0.029), new T.MeshBasicMaterial({ color: 0xff2711 }));
    led.position.set(s * b * 0.338, height * 0.477, l * 0.5 + 0.065);
    brakes.add(led);
  }
  const { body, telemetry: h } = motor;
  const seat = (root: T.Object3D, i: number) => {
    const [x, y, z] = spec.seats[i]!.occupantPosition;
    if (root.parent !== frame) frame.add(root);
    root.scale.setScalar(spec.platform === "coupe" ? 0.89 : 0.97);
    root.position.set(-x, y - (spec.platform === "coupe" ? 1.132 : 1.018) * root.scale.y, -z + 0.085);
    // Bend the legs toward the pedals inside a low footwell.
    if (spec.platform === "coupe")
      for (const side of ["L", "R"]) {
        root.getObjectByName("hip" + side)?.rotation.set(1.99, 0, side === "R" ? 0.1 : -0.1);
        root.getObjectByName("knee" + side)?.rotation.set(-0.95, 0, 0);
        root.getObjectByName("foot" + side)?.rotation.set(-1.04, 0, 0);
      }
    root.rotation.set(T.MathUtils.clamp(h.acceleration * 0.009, -0.13, 0.09), 0, h.roll * 0.3);
  };
  const riders: ReturnType<typeof createCitizen>[] = [];
  const passengers = (n: number) => {
    const count = Math.min(n, spec.seats.length - 1, 10);
    while (riders.length < count) {
      const r = createCitizen(
        {
          ...road8Driver,
          appearance: { ...road8Driver.appearance, shirt: [0xc85330, 0x44666b, 0xab7824][riders.length % 3]! },
        },
        0.4 * riders.length,
      );
      riders.push(r);
      frame.add(r.root);
    }
    riders.forEach((r, i) => (r.root.visible = i < count));
  };
  const drop = new T.Vector3();
  return {
    frame,
    seat,
    passengers,
    dispose: () => riders.forEach((r) => r.dispose()),
    draw(dt: number, damage: number) {
      frame.quaternion.copy(body.rotation());
      frame.position.copy(body.translation()).add(drop.set(0, -chassisHeight, 0).applyQuaternion(frame.quaternion));
      wheels.forEach(({ rim, base }, i) => {
        const w = h.wheels[i]!;
        rim.position.y = base + w.compression;
        rim.rotation.set(w.spin, w.steer, 0, "YXZ");
      });
      coat.color.setScalar(1 - 0.46 * damage);
      contact.visible = h.wheels.some((w) => w.ground);
      brakes.visible = h.braking > 200;
      riders.forEach((r, i) => {
        if (r.root.visible) {
          r.animate(dt, 0);
          seat(r.root, i + 1);
        }
      });
    },
  };
}
