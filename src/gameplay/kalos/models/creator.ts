import * as T from "three";
import { inflateSync } from "three/addons/libs/fflate.module.js";
import models from "./traffic.json" with { type: "json" };

type RecordData = (typeof models)[1];
type Dimensions = Pick<RecordData, "width" | "height" | "length">;
const cache = new Map<string, T.BufferGeometry>();
const finish = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.47,
  metalness: 0.18,
  flatShading: true,
  side: T.DoubleSide,
});
const windowMat = new T.MeshPhongMaterial({
  color: 0x91c7dd,
  transparent: true,
  opacity: 0.29,
  depthWrite: false,
  side: T.DoubleSide,
});
export const platform = (n: number) =>
  (models as Record<number, RecordData>)[n]!;

// One draw for a parked vehicle. Movable rigs share the same vertices but keep
// Creator's individual wheel centres and door hinge frames.
function geometry(
  parts: RecordData["packed"],
  paint: string,
  key: string,
  mode = "opaque",
) {
  const cached = cache.get(key);
  if (cached) return cached;
  const positions: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const color = new T.Color(),
    base = new T.Color(paint);
  for (const p of parts) {
    const raw = inflateSync(
      Uint8Array.from(atob(p.data), (c) => c.charCodeAt(0)),
    );
    const buf = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    const n = buf.getUint32(0, true),
      start = positions.length / 3;
    for (let j = 0; j < n; j++) {
      for (let a = 0; a < 3; a++)
        positions.push(
          buf.getInt16(4 + j * 10 + a * 2, true) / 1000 -
            (parts.length === 1 ? p.origin[a]! : 0),
        );
      const tint = buf.getInt32(10 + j * 10, true);
      if (tint === -1) color.copy(base);
      else color.setHex(tint === -2 ? 0x294459 : tint);
      colors.push(color.r, color.g, color.b);
    }
    for (let k = 4 + n * 10; k < raw.length; k += 6) {
      const i = buf.getUint16(k, true);
      if (
        mode !== "opaque" &&
        (buf.getInt32(10 + i * 10, true) === -2) !== (mode === "window")
      )
        continue;
      indices.push(
        start + i,
        start + buf.getUint16(k + 2, true),
        start + buf.getUint16(k + 4, true),
      );
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  cache.set(key, g);
  return g;
}
export function parked(n: number, paint: string, size?: Dimensions) {
  const m = platform(n);
  const mesh = new T.Mesh(geometry(m.packed, paint, m.id + paint), finish);
  mesh.name = m.id;
  mesh.userData.creatorId = m.id;
  if (size)
    mesh.scale.set(
      size.width / m.width,
      size.height / m.height,
      size.length / m.length,
    );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
export function creatorRig(
  n: number,
  paint: string,
  detail = false,
  size = platform(n) as Dimensions,
) {
  const m = platform(n),
    root = new T.Group(),
    body = new T.Group(),
    shell = new T.Group();
  root.name = m.id;
  root.userData.creatorId = m.id;
  root.add(body);
  body.add(shell);
  shell.scale.set(
    size.width / m.width,
    size.height / m.height,
    size.length / m.length,
  );
  const wheels: {
    mount: T.Group;
    wheel: T.Mesh;
    end: number;
    radius: number;
  }[] = [];
  const doors: { door: T.Mesh; angle: number }[] = [];
  for (const p of m.packed) {
    const key = m.id + p.name + paint;
    const mesh = new T.Mesh(
      geometry([p], paint, key + detail, detail ? "solid" : "opaque"),
      finish,
    );
    mesh.name = p.name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (p.r) {
      const mount = new T.Group();
      mount.position.fromArray(p.origin).multiply(shell.scale);
      const radius = p.r * shell.scale.y;
      mesh.scale.set(shell.scale.x, shell.scale.y, shell.scale.y);
      mount.add(mesh);
      root.add(mount);
      wheels.push({ mount, wheel: mesh, end: p.steer ? 1 : -1, radius });
    } else {
      mesh.position.fromArray(p.origin);
      shell.add(mesh);
      if (p.name.startsWith("door")) doors.push({ door: mesh, angle: p.angle });
      if (detail) {
        const glass = geometry([p], paint, m.id + p.name + "glass", "window");
        if (glass.index!.count) mesh.add(new T.Mesh(glass, windowMat));
      }
    }
  }
  return { root, body, wheels, doors, shell };
}
