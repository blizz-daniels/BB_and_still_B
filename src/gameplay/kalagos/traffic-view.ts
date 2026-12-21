import { Group } from "three";
import type { Scene } from "three";
import type { CompiledWorld } from "../../world/compile-world";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import { distanceBetween } from "../../world/pedestrian-network";
import { advanceLane, lanePosition, makeLane } from "../../world/traffic-lanes";
import type { LaneProgress } from "../../world/traffic-lanes";
import type { Point } from "../../world/world-blueprint";
import { buildVehicle } from "../vehicles/vehicle-model";
import { chassisHeight, createVehiclePhysics } from "../vehicles/vehicle-physics";
import { crossings, marketQuarter } from "./market-quarter";
import { danfoStops, vehicleModels } from "./vehicle-definitions";

const road = (id: string) => marketQuarter.roads.find((item) => item.id === id)!;
const avenue = makeLane(road("market-avenue"), "forward", crossings);
const stops = danfoStops.map((item) => ({ ...item, distance: item.roadX - avenue.start[0] }));
const streetFleet = [
  { lane: avenue, model: vehicleModels.danfo, color: vehicleModels.danfo.color, start: stops[0]!.distance, speed: 5.4 },
  { lane: makeLane(road("market-avenue"), "reverse", crossings), model: vehicleModels.compact, color: 0x518d82, start: 39, speed: 6.4 },
  { lane: makeLane(road("traders-lane"), "forward", crossings), model: vehicleModels.compact, color: 0xad684e, start: 17, speed: 4.2 },
] as const;

export function createTrafficView(scene: Scene, compiled: CompiledWorld, physics: PhysicsWorld) {
  const root = new Group();
  scene.add(root);
  const vehicles = streetFleet.map((entry) => {
    const view = buildVehicle(entry.model.kind, entry.color);
    view.body.rotation.y = entry.lane.heading;
    root.add(view.body);
    const at = lanePosition(entry.lane, entry.start);
    const proxy = createVehiclePhysics(physics.world, entry.model,
      { x: at[0], y: compiled.heightAt(at) + chassisHeight, z: at[1] }, entry.lane.heading, true);
    return { entry, ...view, proxy, at, state: { distance: entry.start, yielding: false } as LaneProgress };
  });
  const bus = vehicles[0]!;
  let stopIndex = 0;
  let dwell = 13;
  let nextStop = 1;
  let passenger = false;
  let viewer:Point=[0,0];

  return {
    step(seconds: number, walkers: readonly Point[]) {
      for (const car of vehicles) {
        if (car === bus && dwell > 0) {
          if (!(passenger && stopIndex === stops.length - 1)) dwell = Math.max(0, dwell - seconds);
        } else {
          const from = car.state.distance;
          const next = advanceLane(car.entry.lane, car.state, seconds, car.entry.speed, walkers, car.length);
          const stop = car === bus ? stops[nextStop] : undefined;
          if (stop && from < stop.distance && next.distance >= stop.distance) {
            car.state = { distance: stop.distance, yielding: false };
            stopIndex = nextStop;
            nextStop = (nextStop + 1) % stops.length;
            dwell = 7;
          } else car.state = next;
        }
        car.at = lanePosition(car.entry.lane, car.state.distance);
        const [x, z] = car.at;
        const active = distanceBetween(viewer,car.at)<32 && Math.abs(x) < 43.3 && Math.abs(z) < 35.3;
        const proxy = car.proxy.body;
        const target = { x, y: compiled.heightAt(car.at) + chassisHeight, z };
        if (active !== proxy.isEnabled()) {
          proxy.setTranslation(target, false);
          proxy.setEnabled(active);
        }
        if(active)proxy.setNextKinematicTranslation(target);
      }
    },
    draw(observer: Point) {
      viewer=observer;
      for (const car of vehicles) {
        car.body.visible = distanceBetween(car.at, observer) < 47;
        if (car.body.visible){car.body.position.set(car.at[0], compiled.heightAt(car.at)+.025, car.at[1]);car.roll(car.state.distance/.32);}
      }
    },
    shuttle() {
      const target = stops[nextStop]!;
      return { at: bus.at, yaw: avenue.heading, stop: dwell > 0 ? stops[stopIndex] : undefined, next: target.name,
        terminal: dwell > 0 && stopIndex === stops.length - 1 };
    },
    seatPassenger(value: boolean) { passenger = value; },
    sample() { return { total: vehicles.length, yielding: vehicles.filter((car) => car.state.yielding).length }; },
    dispose() {
      for (const car of vehicles) car.proxy.dispose();
      root.removeFromParent();
      disposeMeshScene(root);
    },
  };
}
