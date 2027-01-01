import * as T from "three";
import { createSkin, neighbourRecipe } from "../../kalagun/cast/model";
import { neighbours } from "../../kalagun/neighbours";
import { performResident as perform } from "../../kalagun/cast/performance";
import { animateCar, passengerCar, rider, type Cabin } from "./boarding";
import { buildWeek, fixture } from "./weekPlan";
import { week } from "./week";

// Development projection only. Never enter the player fleet or replace a legacy worker.
export function weekScene(
  scene: T.Object3D,
  minute: number,
  canvas: HTMLCanvasElement,
) {
  const layout = buildWeek(),
    sim = week(layout, minute);
  const profile = neighbours[fixture.seed % neighbours.length]!;
  const body = createSkin(
    neighbourRecipe({
      ...profile,
      kit: "office",
      appearance: {
        ...profile.appearance,
        shirt: 0x228584,
        trousers: 0x202735,
      },
    }),
    fixture.name,
  ).root;
  const motion = perform(body, 0.17);
  motion.reset();
  const projection = passengerCar(2, "#cbd0d1"),
    car = projection.frame,
    driver = rider(body);
  body.name = fixture.id;
  car.name = fixture.car;
  scene.add(body, car);
  const inspect = () => console.log(fixture, sim.view());
  canvas.addEventListener("inspect-citizens", inspect);
  return {
    ...sim,
    carId: fixture.car,
    render(dt: number, eye: { x: number; z: number }, physical?: Cabin) {
      const v = sim.view();
      driver.reset(scene);
      for (const [object, p] of [
        [body, v.person],
        [car, v.car],
      ] as const) {
        object.visible =
          Math.hypot(eye.x - p.x, eye.z - p.z) < 150 &&
          (object !== car || !physical);
        if (!object.visible) continue;
        object.position.set(p.x, p.y + (object === body ? 0.025 : -0.13), p.z);
        const turn =
          p.yaw +
          (object === car ? (v.driving && !v.chassis ? Math.PI : 0) : Math.PI) -
          object.rotation.y;
        object.rotation.y +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-12 * dt));
      }
      if(car.visible)animateCar(projection,dt,v.driving);
      if (body.visible) {
        motion.update(
          dt,
          v.walking
            ? (v.mode === "jogging" ? 2.8 : 1.42) * (v.motion?.rate ?? 1)
            : 0,
          true,
          v.mode === "jogging"
            ? undefined
            : v.walking
              ? "Stroll"
              : v.desk
                ? "Reach"
                : "Formal",
        );
        motion.layer(dt, v.driving ? "Steer" : undefined);
        if (v.driving || v.transfer)
          driver.sit(physical ?? projection, dt, v.transfer);
      }
    },
    dispose() {
      canvas.removeEventListener("inspect-citizens", inspect);
      driver.reset(scene);
      scene.remove(body, car);
      motion.dispose();
      body.traverse((o) => {
        if (o instanceof T.SkinnedMesh) {
          o.skeleton.dispose();
          o.geometry.dispose();
          o.material.dispose();
        }
      });
    },
  };
}
