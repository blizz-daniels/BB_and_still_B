import {
  BoxGeometry, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Quaternion, Vector3,
} from "three";
import type { Point, WorldBlueprint } from "../../world/world-blueprint";
import { gridStep } from "../../world/world-blueprint";
import type { CompiledWorld } from "../../world/compile-world";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import { buildProceduralModel } from "../asset-library/procedural-model";

const terrainColors = { Laterite: 0xb0996c, Grass: 0x859459, "Packed sand": 0xc4b183 };
const districtColors = { Market: 0xefb365, Residential: 0x86c5ba, "Mixed use": 0xf4d295, "Green space": 0x7fa452 };
const routeColors = { Traffic: 0xdccc85, Pedestrian: 0xdce5ab, Utility: 0x86cae7 };
const markerColors = { "NPC spawn": 0xf1b66c, "Navigation point": 0xe4e5a3, "Utility node": 0x8fc9fa, "Interior anchor": 0xeac0f0 };
const up = new Vector3(0, 1, 0);
const radians = Math.PI / 180;

function buffer(positions: number[], indices?: number[], colors?: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  if (indices) geometry.setIndex(indices);
  if (colors) geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function ground(world: WorldBlueprint, compiled: CompiledWorld) {
  const positions: number[] = [];
  const indices: number[] = [];
  const colors: number[] = [];
  const shade = new Color();
  const base = new Color(terrainColors[world.terrain.surface]);
  for (let row = 0; row < compiled.rows; row++) {
    for (let col = 0; col < compiled.columns; col++) {
      const index = row * compiled.columns + col;
      const height = compiled.values[index]!;
      const x = compiled.left + col * gridStep;
      const z = compiled.top + row * gridStep;
      positions.push(x, height, z);
      const variation = (Math.sin(row * 0.9 + col * 0.72) + Math.sin(col * 1.82 - row * 1.9)) * 0.022;
      shade.copy(base).multiplyScalar(1 + variation + Math.max(-0.12, Math.min(0.12, height * 0.045)));
      colors.push(shade.r, shade.g, shade.b);
      if (row + 1 < compiled.rows && col + 1 < compiled.columns) {
        indices.push(index, index + compiled.columns, index + 1, index + 1, index + compiled.columns, index + compiled.columns + 1);
      }
    }
  }
  return new Mesh(buffer(positions, indices, colors), new MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
}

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
  return new Mesh(buffer(positions), new MeshStandardMaterial({ color: 0x927d60, roughness: 1, side: DoubleSide }));
}

function clipEdge(polygon: Point[], a: Point, b: Point): Point[] {
  const inside = ([x, z]: Point) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
  const clipped: Point[] = [];
  let previous = polygon.at(-1);
  if (!previous) return clipped;
  let priorSide = inside(previous);
  for (const point of polygon) {
    const side = inside(point);
    if ((side >= 0) !== (priorSide >= 0)) {
      const t = priorSide / (priorSide - side);
      clipped.push([previous[0] + (point[0] - previous[0]) * t, previous[1] + (point[1] - previous[1]) * t]);
    }
    if (side >= 0) clipped.push(point);
    previous = point;
    priorSide = side;
  }
  return clipped;
}

function ribbon(target: number[], compiled: CompiledWorld, start: Point, end: Point, width: number, lift: number) {
  const dx = end[0] - start[0];
  const dz = end[1] - start[1];
  const length = Math.hypot(dx, dz);
  if (length === 0) return;
  const sx = -dz / length * width * 0.5;
  const sz = dx / length * width * 0.5;
  const footprint: Point[] = [
    [start[0] - sx, start[1] - sz], [end[0] - sx, end[1] - sz],
    [end[0] + sx, end[1] + sz], [start[0] + sx, start[1] + sz],
  ];
  const xValues = footprint.map(([x]) => x);
  const zValues = footprint.map(([, z]) => z);
  const west = Math.max(compiled.left, Math.floor(Math.min(...xValues) / gridStep) * gridStep);
  const north = Math.max(compiled.top, Math.floor(Math.min(...zValues) / gridStep) * gridStep);
  const east = Math.min(-compiled.left, Math.max(...xValues));
  const south = Math.min(-compiled.top, Math.max(...zValues));

  // Clip to the exact terrain triangles, so roads and district fills follow edited slopes.
  for (let z = north; z < south; z += gridStep) {
    for (let x = west; x < east; x += gridStep) {
      const a: Point = [x, z];
      const b: Point = [x + gridStep, z];
      const c: Point = [x, z + gridStep];
      const d: Point = [x + gridStep, z + gridStep];
      for (let polygon of [[a, b, c], [b, d, c]]) {
        for (let edge = 0; edge < 4 && polygon.length >= 3; edge++) {
          polygon = clipEdge(polygon, footprint[edge]!, footprint[(edge + 1) % 4]!);
        }
        if (polygon.length < 3) continue;
        for (let index = 1; index < polygon.length - 1; index++) {
          for (const point of [polygon[0]!, polygon[index]!, polygon[index + 1]!]) {
            target.push(point[0], compiled.heightAt(point) + lift, point[1]);
          }
        }
      }
    }
  }
}

function flatMesh(positions: number[], color: number, opacity = 1) {
  return new Mesh(buffer(positions), new MeshBasicMaterial({
    color, side: DoubleSide, transparent: opacity < 1, opacity, depthWrite: opacity === 1,
  }));
}

function addRoads(root: Group, world: WorldBlueprint, compiled: CompiledWorld) {
  const walks: number[] = [];
  const asphalt: number[] = [];
  const markings: number[] = [];
  for (const road of world.roads) {
    ribbon(walks, compiled, road.start, road.end, road.width + 1.9, 0.10);
    ribbon(asphalt, compiled, road.start, road.end, road.width, 0.13);
    const dx = road.end[0] - road.start[0];
    const dz = road.end[1] - road.start[1];
    const length = Math.hypot(dx, dz);
    for (let distance = 3; distance + 2.1 < length - 1; distance += 5.2) {
      const at = (travel: number): Point => [road.start[0] + dx * travel / length, road.start[1] + dz * travel / length];
      ribbon(markings, compiled, at(distance), at(distance + 2.1), 0.15, 0.17);
    }
  }
  const surfaces = flatMesh(asphalt, 0x484e4c);
  surfaces.name = "Road surfaces";
  root.add(flatMesh(walks, 0xd6c4a0), surfaces, flatMesh(markings, 0xe7c477));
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
    ribbon(fill, compiled, [center, z0], [center, z1], x1 - x0, 0.055);
    for (let index = 0; index < corners.length; index++) {
      ribbon(edge, compiled, corners[index]!, corners[(index + 1) % corners.length]!, 0.25, 0.085);
    }
    group.add(flatMesh(fill, color, 0.39), flatMesh(edge, color));
  }
  return group;
}

function addPlanning(world: WorldBlueprint, compiled: CompiledWorld) {
  const group = new Group();
  for (const route of world.routes) {
    const positions: number[] = [];
    ribbon(positions, compiled, route.start, route.end, 0.31, 0.22);
    group.add(flatMesh(positions, routeColors[route.kind]));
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
  const terrain = ground(world, compiled);
  root.add(terrain);
  const districts = addDistricts(world, compiled);
  const planning = addPlanning(world, compiled);
  root.add(districts);
  addRoads(root, world, compiled);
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
