import { cabinFit, fitInterior, type Cabin } from "./cabin";
import * as T from "three";
import { inflateSync } from "three/addons/libs/fflate.module.js";
import rows from "./rear.json" with { type: "json" };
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
  split?: { ranges: number[][]; pivot?: number[] },
  cabin?: Cabin,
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
    const begin = 4 + n * 10;
    if (cabin) {
      const dash = new Set<number>();
      if (p.name === "body")
        for (const [lo, hi] of cabin.spec.dash)
          for (let i = lo!; i < hi!; i++)
            dash.add(buf.getUint16(begin + 2 * i, true));

      for (let j = 0; j < n; j++) {
        const k = (start + j) * 3;
        const y = positions[k + 1]! + p.origin[1]!;

        positions[k + 1]! += dash.has(j) ? 0.075 : cabin.rise(y);
      }
    }
    for (let k = begin; k < raw.length; k += 6) {
      if (
        cabin &&
        p.name === "body" &&
        cabin.spec.remove.some(
          ([a, b]) => k >= begin + 2 * a! && k < begin + 2 * b!,
        )
      )
        continue;
      if (split) {
        const offset = (k - begin) / 2;
        const rear = split.ranges.some(([a, b]) => offset >= a! && offset < b!);
        if (rear !== !!split.pivot) continue;
      }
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
  // Remap only referenced vertices so the door bounds and grip are local.
  if (split?.pivot) {
    const remap = new Map<number, number>(),
      points: number[] = [],
      tints: number[] = [];
    for (let j = 0; j < indices.length; j++) {
      const old = indices[j]!;
      if (!remap.has(old)) {
        remap.set(old, remap.size);
        for (let a = 0; a < 3; a++) {
          points.push(positions[old * 3 + a]! - split.pivot[a]!);
          tints.push(colors[old * 3 + a]!);
        }
      }
      indices[j] = remap.get(old)!;
    }
    positions.length = colors.length = 0;
    positions.push(...points);
    colors.push(...tints);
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
  passengerDoors = false,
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
  const row = passengerDoors
    ? (rows as Record<number, (typeof rows)[1]>)[n]
    : undefined;
  const cabin = passengerDoors
    ? cabinFit(n, m.drive.seat, row?.seat, m.packed)
    : undefined;
  for (const p of m.packed) {
    const split = row && p.name === "body" ? { ranges: row.ranges } : undefined;
    const fit = p.r ? undefined : cabin;
    const partKey =
      m.id + p.name + (split ? "-open" : "") + (fit ? "-cabin" : "");
    const key = partKey + paint;
    if (split && row) {
      const data = { ...split, pivot: row.pivot };
      const door = new T.Mesh(
        geometry(
          [p],
          paint,
          key + "rear" + detail,
          detail ? "solid" : "opaque",
          data,
          fit,
        ),
        finish,
      );
      door.name = "door_rear_right";
      door.position.fromArray(row.pivot);
      door.castShadow = door.receiveShadow = true;
      if (detail)
        door.add(
          new T.Mesh(
            geometry([p], paint, partKey + "rearGlass", "window", data, fit),
            windowMat,
          ),
        );
      shell.add(door);
      doors.push({ door, angle: row.angle });
    }
    const mesh = new T.Mesh(
      geometry(
        [p],
        paint,
        key + detail,
        detail ? "solid" : "opaque",
        split,
        fit,
      ),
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
        const glass = geometry(
          [p],
          paint,
          partKey + "glass",
          "window",
          split,
          fit,
        );
        if (glass.index!.count) mesh.add(new T.Mesh(glass, windowMat));
      }
    }
  }
  const rear = row
    ? {
        seat: new T.Vector3(
          -row.seat[0]!,
          row.seat[1]! - 0.977,
          -row.seat[2]! + 0.085,
        ),
        offset: -row.pivot[2]! + 0.86,
      }
    : undefined;
  const rim = cabin && fitInterior(shell, cabin, paint, finish, doors);
  // The keke has an open driver's bench and handlebars. It has no
  // hinged panel, pull, passenger opening or wheel rim to animate.
  const driverSeat =
    cabin ??
    (n === 9 && passengerDoors
      ? {
          n,
          hip: new T.Vector3(
            0,
            m.drive.seat[1]! + 0.036,
            -m.drive.seat[2]! + 0.085,
          ),
          wheel: new T.Vector3(
            0,
            m.drive.seat[1]! + 0.301,
            -m.drive.seat[2]! - 0.31,
          ),
          floor: 0.16,
          lift: 0,
          spec: { liner: m.height - 0.08, sill: 0.16, floor: 0.16 },
          edge: m.width / 2,
        }
      : undefined);
  return { root, body, wheels, doors, shell, rear, cabin, driverSeat, rim };
}
