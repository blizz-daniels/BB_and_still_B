// Render cache for the synchronous game and offline WebGL / Light 3D bundles.
// Preserve the actual Creator meshes, material colours, hinge and wheel pivots.
import fs from "node:fs";
import { deflateRawSync } from "node:zlib";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
const fleet = JSON.parse(
  fs.readFileSync("src/gameplay/vehicles/fleet.json", "utf8"),
);
const models = {};
const rows = {};
for (const i of [1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 13]) {
  const { id, root } = fleet[i - 1],
    file = "public/kalagun/" + root + id;
  const spec = JSON.parse(fs.readFileSync(file + ".json", "utf8"));
  const buf = fs.readFileSync(file + ".glb");
  const scene = (
    await new GLTFLoader()
      .register(() => ({
        name: "vertexPaint",
        loadTexture: () => Promise.resolve(new T.Texture()),
      }))
      .parseAsync(
        buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length),
        "",
      )
  ).scene;
  scene.updateMatrixWorld();
  if (
    scene.getObjectByName("kok_vehicle").userData.vehicleId !== id ||
    spec.vehicleId !== id
  )
    throw Error(id);
  const parts = new Map();
  const paint = new T.Color(spec.appearance.primaryColor).getHex();
  const hinges = spec.doors.filter((d) => d.nodeName.startsWith("door_front"));
  // Keep the single packed chassis for traffic. Index the original rear door
  // triangles separately so only player vehicles need an extra draw.
  const door = spec.doors.find((d) => d.nodeName === "door_rear_right");
  const rider = spec.seats.find(
    (s) =>
      s.occupantPosition[0] > 0 &&
      s.occupantPosition[2] < spec.seats[0].occupantPosition[2] - 0.4,
  );
  const ranges = [];
  const pieces = [...spec.wheels, ...hinges];
  const pt = new T.Vector3();
  scene.traverse((o) => {
    if (!o.isMesh) return;
    let part = "body",
      rear = false;
    for (let a = o; a; a = a.parent) {
      if (a.name === door?.nodeName && rider) rear = true;
      if (a.name === "markers") return;
      if (pieces.some((p) => p.nodeName === a.name)) part = a.name;
    }
    const mat = o.material;
    const color = mat.color.getHex();
    const tint =
      mat.transparent && mat.opacity < 0.6 ? -2 : color === paint ? -1 : color;
    const g = o.geometry,
      pos = g.attributes.position,
      idx = g.index;
    const chunk = parts.get(part) ?? {
      v: [],
      ids: [],
      map: new Map(),
      faces: new Set(),
    };
    parts.set(part, chunk);
    const first = chunk.ids.length;
    const vertices = [];
    for (let n = 0; n < pos.count; n++) {
      pt.fromBufferAttribute(pos, n).applyMatrix4(o.matrixWorld);
      const key = [
        Math.round(pt.x * 90),
        Math.round(pt.y * 90),
        Math.round(pt.z * 90),
        tint,
      ].join();
      if (!chunk.map.has(key)) {
        chunk.map.set(key, chunk.v.length / 4);
        chunk.v.push(
          Math.round(pt.x * 1000),
          Math.round(pt.y * 1000),
          Math.round(pt.z * 1000),
          tint,
        );
      }
      vertices.push(chunk.map.get(key));
    }
    for (let n = 0; n < (idx?.count ?? pos.count); n += 3) {
      const tri = [0, 1, 2].map((a) => vertices[idx ? idx.getX(n + a) : n + a]);
      const key = [...tri].sort((a, b) => a - b).join();
      if (new Set(tri).size === 3 && !chunk.faces.has(key)) {
        chunk.faces.add(key);
        chunk.ids.push(...tri);
      }
    }
    if (rear && chunk.ids.length > first) {
      if (part !== "body") throw Error(id);
      if (ranges.at(-1)?.[1] === first) ranges.at(-1)[1] = chunk.ids.length;
      else ranges.push([first, chunk.ids.length]);
    }
  });
  if (door && rider) {
    if (!ranges.length) throw Error(id);
    rows[i] = {
      ranges,
      pivot: door.position,
      angle: door.openAngleDegrees,
      seat: rider.occupantPosition,
    };
  }
  const packed = [];
  for (let [name, p] of parts) {
    const rec = pieces.find((q) => q.nodeName === name);
    const origin = rec?.position ?? [0, 0, 0];
    const b = Buffer.alloc(4 + (p.v.length / 4) * 10 + p.ids.length * 2);
    b.writeUInt32LE(p.v.length / 4);
    let n = 4;
    for (let j = 0; j < p.v.length; j += 4) {
      for (let k = 0; k < 3; k++) {
        b.writeInt16LE(p.v[j + k], n);
        n += 2;
      }
      b.writeInt32LE(p.v[j + 3], n);
      n += 4;
    }
    for (let k of p.ids) {
      b.writeUInt16LE(k, n);
      n += 2;
    }
    packed.push({
      name,
      origin,
      r: rec?.radius ?? 0,
      steer: !!rec?.steerable,
      angle: rec?.openAngleDegrees ?? 0,
      data: deflateRawSync(b, { level: 9 }).toString("base64"),
    });
  }
  if (!spec.wheels.every((o) => parts.has(o.nodeName)))
    throw Error("wheel " + id);
  const { length, width, height, wheelbase } = spec.dimensions;
  const { vehicleId, name, platform, dimensions, mechanical, wheels, seats } =
    spec;
  models[i] = {
    drive: {
      vehicleId,
      name,
      platform,
      dimensions,
      mechanical,
      wheels,
      seat: seats[0].occupantPosition,
    },
    id,
    length,
    width,
    height,
    wheelbase,
    packed,
  };
  console.log(
    id,
    packed.length,
    [...parts.values()].reduce((n, p) => n + p.ids.length / 3, 0),
  );
}
fs.writeFileSync(
  "src/gameplay/kalos/models/traffic.json",
  JSON.stringify(models) + "\n",
);

fs.writeFileSync(
  "src/gameplay/kalos/models/rear.json",
  JSON.stringify(rows, null, 2) + "\n",
);
