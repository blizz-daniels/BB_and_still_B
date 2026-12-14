import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from "three";
import type { CompiledWorld } from "./compile-world";
import { gridStep } from "./world-blueprint";
import type { Point, WorldBlueprint } from "./world-blueprint";

const terrainColors = { Laterite: 0xb0996c, Grass: 0x859459, "Packed sand": 0xc4b183 };

export function surfaceGeometry(positions: number[], indices?: number[], colors?: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  if (indices) geometry.setIndex(indices);
  if (colors) geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function makeGround(world: WorldBlueprint, compiled: CompiledWorld) {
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
  return new Mesh(surfaceGeometry(positions, indices, colors), new MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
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

export function appendSurfaceRibbon(target: number[], compiled: CompiledWorld, start: Point, end: Point, width: number, lift: number) {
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

export function makeSurface(positions: number[], color: number, opacity = 1, layer = 0) {
  return new Mesh(surfaceGeometry(positions), new MeshBasicMaterial({
    color, side: DoubleSide, transparent: opacity < 1, opacity, depthWrite: opacity === 1,
    polygonOffset: layer > 0, polygonOffsetFactor: -layer, polygonOffsetUnits: -layer * 4,
  }));
}

export function addRoadSurfaces(root: Group, world: WorldBlueprint, compiled: CompiledWorld, sidewalk = 1.9, lift = 0.13) {
  const walks: number[] = [];
  const asphalt: number[] = [];
  const markings: number[] = [];
  for (const road of world.roads) {
    appendSurfaceRibbon(walks, compiled, road.start, road.end, road.width + sidewalk, lift * 0.77);
    appendSurfaceRibbon(asphalt, compiled, road.start, road.end, road.width, lift);
    const dx = road.end[0] - road.start[0];
    const dz = road.end[1] - road.start[1];
    const length = Math.hypot(dx, dz);
    for (let distance = 3; distance + 2.1 < length - 1; distance += 5.2) {
      const at = (travel: number): Point => [road.start[0] + dx * travel / length, road.start[1] + dz * travel / length];
      appendSurfaceRibbon(markings, compiled, at(distance), at(distance + 2.1), 0.15, lift * 1.31);
    }
  }
  const surfaces = makeSurface(asphalt, 0x484e4c, 1, 5);
  surfaces.name = "Road surfaces";
  root.add(makeSurface(walks, 0xd6c4a0, 1, 4), surfaces, makeSurface(markings, 0xe7c477, 1, 7));
}
