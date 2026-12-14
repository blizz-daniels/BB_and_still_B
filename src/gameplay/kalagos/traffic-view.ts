import {
  BoxGeometry, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, MeshStandardMaterial, Scene,
} from "three";
import type { CompiledWorld } from "../../world/compile-world";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import { distanceBetween } from "../../world/pedestrian-network";
import { advanceLane, lanePosition, makeLane } from "../../world/traffic-lanes";
import type { LaneProgress } from "../../world/traffic-lanes";
import type { Point } from "../../world/world-blueprint";
import { crossings, marketQuarter } from "./market-quarter";

const road = (id: string) => marketQuarter.roads.find((item) => item.id === id)!;
const streetFleet = [
  { lane: makeLane(road("market-avenue"), "forward", crossings), type: "Bus", color: 0xe2ac38, start: 31, speed: 5.4 },
  { lane: makeLane(road("market-avenue"), "reverse", crossings), type: "Car", color: 0x518d82, start: 39, speed: 6.4 },
  { lane: makeLane(road("traders-lane"), "forward", crossings), type: "Car", color: 0xad684e, start: 17, speed: 4.2 },
] as const;

function buildVehicle(type: "Bus" | "Car", paint: number) {
  const bus = type === "Bus";
  const width = bus ? 1.90 : 1.68;
  const length = bus ? 4.30 : 3.76;
  const roof = bus ? 2.07 : 1.43;
  const window = bus ? 1.58 : 1.15;
  const body = new Group();
  const material = new MeshStandardMaterial({ roughness: 0.84 });
  const box = new BoxGeometry(1, 1, 1);
  const matrix = new Matrix4();
  const color = new Color();
  const paintParts: [number[], number[], number][] = [
    [[width, 0.52, length], [0, 0.54, 0], paint],
    [[width * 0.98, roof - 0.73, length * (bus ? 0.86 : 0.51)], [0, (roof + 0.73) / 2, bus ? 0.16 : 0.20], paint],
    [[width * 0.91, 0.36, 0.049], [0, window, -length * (bus ? 0.352 : 0.253)], 0x456465],
    [[width * 0.91, 0.32, 0.049], [0, window, length * (bus ? 0.446 : 0.306)], 0x416061],
    [[width + 0.03, 0.13, 0.16], [0, 0.32, -length / 2], 0x3d4941],
    [[width + 0.03, 0.13, 0.16], [0, 0.32, length / 2], 0x394139],
    [[0.46, 0.17, 0.025], [0, 0.61, length / 2 + 0.012], 0xe5d4a6],
  ];
  for (const side of [-1, 1]) {
    paintParts.push(
      [[0.27, 0.165, 0.068], [side * width * 0.34, 0.62, -length / 2], 0xf2dc9d],
      [[0.26, 0.14, 0.068], [side * width * 0.34, 0.62, length / 2], 0xaa5141],
    );
    for (const z of bus ? [-1.01, 0.075, 1.14] : [-0.46, 0.52]) {
      paintParts.push([[0.052, 0.34, bus ? 0.82 : 0.71], [side * width * 0.485, window, z], 0x49696b]);
    }
    if (bus) paintParts.push([[0.061, 0.13, length * 0.93], [side * width / 2, 1.13, 0], 0x443c31]);
  }

  const shell = new InstancedMesh(box, material, paintParts.length);
  for (const [index, [size, at, tint]] of paintParts.entries()) {
    matrix.makeScale(size[0]!, size[1]!, size[2]!).setPosition(at[0]!, at[1]!, at[2]!);
    shell.setMatrixAt(index, matrix);
    shell.setColorAt(index, color.setHex(tint));
  }
  shell.computeBoundingSphere();
  shell.castShadow = true;
  const wheels = new InstancedMesh(new CylinderGeometry(0.32, 0.32, 0.19, 10).rotateZ(Math.PI / 2), material, 4);
  let index = 0;
  for (const x of [-width * 0.43, width * 0.43]) {
    for (const z of [-length * 0.31, length * 0.31]) {
      wheels.setMatrixAt(index, matrix.makeTranslation(x, 0.29, z));
      wheels.setColorAt(index++, color.setHex(0x292923));
    }
  }
  wheels.computeBoundingSphere();
  body.add(shell, wheels);
  return { body, length };
}

export function createTrafficView(scene: Scene, compiled: CompiledWorld) {
  const root = new Group();
  scene.add(root);
  const vehicles = streetFleet.map((entry) => {
    const view = buildVehicle(entry.type, entry.color);
    view.body.rotation.y = entry.lane.heading;
    root.add(view.body);
    return { entry, ...view, state: { distance: entry.start, yielding: false } as LaneProgress };
  });
  return {
    update(seconds: number, observer: Point, walkers: readonly Point[]) {
      for (const car of vehicles) {
        car.state = advanceLane(car.entry.lane, car.state, seconds, car.entry.speed, walkers, car.length);
        const at = lanePosition(car.entry.lane, car.state.distance);
        car.body.visible = distanceBetween(at, observer) < 47;
        if (car.body.visible) car.body.position.set(at[0], compiled.heightAt(at) + 0.045, at[1]);
      }
    },
    sample() { return { total: vehicles.length, yielding: vehicles.filter((car) => car.state.yielding).length }; },
    dispose() {
      root.removeFromParent();
      disposeMeshScene(root);
    },
  };
}
