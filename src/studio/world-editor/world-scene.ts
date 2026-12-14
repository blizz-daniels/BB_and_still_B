import {
  BoxGeometry, DoubleSide, Group, InstancedMesh, Matrix4, Mesh,
  MeshStandardMaterial, Quaternion, Vector3,
} from "three";
import type { Point, WorldBlueprint } from "../../world/world-blueprint";
import { gridStep } from "../../world/world-blueprint";
import type { CompiledWorld } from "../../world/compile-world";
import { addRoadSurfaces, appendSurfaceRibbon, makeGround, makeSurface, surfaceGeometry } from "../../world/surface-mesh";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import { buildProceduralModel } from "../../engine/assets/procedural-model";

const districtColors = { Market: 0xefb365, Residential: 0x86c5ba, "Mixed use": 0xf4d295, "Green space": 0x7fa452 };
const routeColors = { Traffic: 0xdccc85, Pedestrian: 0xdce5ab, Utility: 0x86cae7 };
const markerColors = { "NPC spawn": 0xf1b66c, "Navigation point": 0xe4e5a3, "Utility node": 0x8fc9fa, "Interior anchor": 0xeac0f0 };
const up = new Vector3(0, 1, 0);
const radians = Math.PI / 180;

function groundSkirt(world: WorldBlueprint, compiled: CompiledWorld) {
  const west = compiled.left;
  const east = -west;
  const north = compiled.top;
  const south = -north;
  const bottom = Math.min(-1.45, ...compiled.values) - 0.4;
  const sides: [Point, Point, number][] = [
    [[west, north], [east, north], world.terrain.width], [[east, north], [east, south], world.terrain.depth],
    [[east, south], [west, south], world.terrain.width], [[west, south], [west, north], world.terrain.depth],
  ];
  const positions: number[] = [];
  for (const [start, end, length] of sides) {
    const at = (index: number): Point => [
      start[0] + (end[0] - start[0]) * index / length, start[1] + (end[1] - start[1]) * index / length,
    ];
    for (let index = 0; index < length; index += gridStep) {
      const a = at(index);
      const b = at(index + gridStep);
      const aTop = [a[0], compiled.heightAt(a), a[1]];
      const bTop = [b[0], compiled.heightAt(b), b[1]];
      const aBottom = [a[0], bottom, a[1]];
      const bBottom = [b[0], bottom, b[1]];
      positions.push(...aTop, ...aBottom, ...bTop, ...bTop, ...aBottom, ...bBottom);
    }
  }
  return new Mesh(surfaceGeometry(positions), new MeshStandardMaterial({ color: 0x927d60, roughness: 1, side: DoubleSide }));
}

function addDistricts(world: WorldBlueprint, compiled: CompiledWorld) {
  const group = new Group();
  for (const district of world.districts) {
    const [x0, z0] = district.start;
    const [x1, z1] = district.end;
    const color = districtColors[district.use];
    const fill: number[] = [];
    const edge: number[] = [];
    const corners: Point[] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    const center = (x0 + x1) / 2;
    appendSurfaceRibbon(fill, compiled, [center, z0], [center, z1], x1 - x0, 0.055);
    for (let index = 0; index < corners.length; index++) {
      appendSurfaceRibbon(edge, compiled, corners[index]!, corners[(index + 1) % corners.length]!, 0.25, 0.085);
    }
    group.add(makeSurface(fill, color, 0.39), makeSurface(edge, color));
  }
  return group;
}

function addPlanning(world: WorldBlueprint, compiled: CompiledWorld) {
  const group = new Group();
  for (const route of world.routes) {
    const positions: number[] = [];
    appendSurfaceRibbon(positions, compiled, route.start, route.end, 0.31, 0.22);
    group.add(makeSurface(positions, routeColors[route.kind]));
  }
  const pin = new BoxGeometry(0.68, 1.65, 0.68);
  if (!world.markers.length) pin.dispose();
  for (const marker of world.markers) {
    const mesh = new Mesh(pin, new MeshStandardMaterial({ color: markerColors[marker.kind], roughness: 1 }));
    mesh.position.set(marker.at[0], compiled.heightAt(marker.at) + 0.84, marker.at[1]);
    mesh.rotation.y = Math.PI / 4;
    group.add(mesh);
  }
  return group;
}

export function makeWorldScene(world: WorldBlueprint, compiled: CompiledWorld) {
  const root = new Group();
  const terrain = makeGround(world, compiled);
  root.add(terrain);
  const districts = addDistricts(world, compiled);
  const planning = addPlanning(world, compiled);
  root.add(districts);
  addRoadSurfaces(root, world, compiled);
  root.add(planning);

  root.add(groundSkirt(world, compiled));
  const picks = new Map<InstancedMesh, string[]>();
  const placements = new Map<string, typeof compiled.placements>();
  for (const item of compiled.placements) {
    if (item.hidden) continue;
    const members = placements.get(item.asset) ?? [];
    members.push(item);
    placements.set(item.asset, members);
  }

  for (const [key, members] of placements) {
    const asset = compiled.assets.get(key);
    if (!asset) continue;
    const model = buildProceduralModel(asset.data.name, asset.data.content, "Full");
    model.root.updateMatrixWorld(true);
    const matrices = members.map((placement) => new Matrix4().compose(
      new Vector3(placement.at[0], placement.elevation, placement.at[1]),
      new Quaternion().setFromAxisAngle(up, placement.yaw * radians),
      new Vector3().setScalar(placement.scale),
    ));
    model.root.traverse((part) => {
      if (!(part instanceof Mesh)) return;
      const batch = new InstancedMesh(part.geometry, part.material, matrices.length);
      const matrix = new Matrix4();
      for (const [index, transform] of matrices.entries()) {
        batch.setMatrixAt(index, matrix.multiplyMatrices(transform, part.matrixWorld));
      }
      batch.instanceMatrix.needsUpdate = true;
      batch.computeBoundingSphere();
      root.add(batch);
      picks.set(batch, members.map((item) => item.id));
    });
  }

  return { root, terrain, districts, planning, picks, dispose: () => disposeMeshScene(root) };
}
