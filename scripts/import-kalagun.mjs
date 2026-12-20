// Run with Node 24 from the root of Kings of Kala. The four sources are read only.
import { readFileSync as read, writeFileSync as write, mkdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import Ajv from "ajv";

const json = (file) => JSON.parse(read(file, "utf8"));
function requireField(id, field, value, expected) {
  if (value !== expected) throw Error(`${id}.${field}: expected ${expected}, got ${value}. Keep the previous pack.`);
}
export function unique(items) {
  const ids = new Set();
  for (const { id } of items) {
    if (!id || ids.has(id)) throw Error("Missing or duplicate ID: " + id);
    ids.add(id);
  }
  return ids;
}
export function validatePair(id, data, glb, vehicle) {
  const eq = (field, a, b) => requireField(id, field, a, b);
  eq("version", data.version, "1.0.0");
  eq("format", data.format, vehicle ? "kok-vehicle" : "kok-building-blueprint");
  eq("file", vehicle ? data.model.uri : data.models.complete, id + ".glb");
  eq("units", vehicle ? data.model.units : data.units, "meters");
  eq("magic", glb.toString("ascii", 0, 4), "glTF");
  eq("version", glb.readUInt32LE(4), 2);
  eq("size", glb.readUInt32LE(8), glb.length);
  const doc = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  const names = new Set(doc.nodes.map((n) => n.name));
  const node = (name) => eq(name, names.has(name), true);
  for (const item of [...doc.buffers, ...(doc.images ?? [])])
    if (item.uri) throw Error(id + " external dependency " + item.uri);
  for (const n of doc.nodes) for (const child of n.children ?? []) eq("child " + child, !!doc.nodes[child], true);
  for (const axis of ["length", "width", "height"])
    eq(axis, data.dimensions[axis] > 0 && data.dimensions[axis] < 30, true);
  eq("collision", data.collisionProxies.length > 0, true);
  if (vehicle) {
    eq("id", data.vehicleId, id);
    eq("up", data.model.upAxis, "Y");
    eq("forward", data.model.forwardAxis, "+Z");
    node("kok_vehicle");
    unique([...data.wheels, ...data.seats, ...data.doors]);
    for (const o of [...data.wheels, ...data.doors, ...data.seats]) {
      node(o.nodeName);
      if (o.steerable) node(o.nodeName + "_steer");
    }
  } else {
    eq("basis", data.coordinateSystem, "threejs-y-up");
    unique([...data.objects, ...data.structuralComponents, ...data.rooms, ...data.floors]);
    for (const o of [...data.structuralComponents, ...data.objects]) {
      if (/Main entrance door|Glass storefront door|Compound gate/.test(o.name)) node(o.nodeName + "_hinge");
    }
  }
  return {
    nodes: doc.nodes.length,
    materials: doc.materials.length,
    textures: doc.textures?.length ?? 0,
    meshes: doc.meshes.length,
    animations: doc.animations?.length ?? 0,
  };
}
async function run() {
  const [world, architecture, fleet, donor, override] = process.argv.slice(2).map((p) => resolve(p));
  const pack = join(architecture, "game export asset"),
    vehicles = join(fleet, "game export assets");
  const manifest = json(join(pack, "manifest.json")),
    transport = json(join(vehicles, "manifest.json"));
  const sources = Object.fromEntries(
    [world, architecture, fleet, donor].map((dir) => [
      dir.split("/").at(-1),
      execFileSync("git", ["-C", dir, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
    ]),
  );
  const { demo } = await import(pathToFileURL(join(world, "src/demo.ts")));
  const { exportBlueprint } = await import(pathToFileURL(join(world, "src/blueprint.ts")));
  const blueprint = override ? json(override) : exportBlueprint(demo().project);
  const validate = new Ajv({ strict: false }).compile(json(join(world, "blueprint.schema.json")));
  if (!validate(blueprint)) throw Error(JSON.stringify(validate.errors));
  const { objects, roadNetwork, gameplay } = blueprint;
  const ids = unique([...objects, ...blueprint.districts]),
    nodes = unique(roadNetwork.nodes);
  unique(roadNetwork.edges);
  for (const e of roadNetwork.edges)
    if (!nodes.has(e.from) || !nodes.has(e.to) || !ids.has(e.roadId)) throw Error(e.id);
  for (const id of Object.values(gameplay).flat()) if (!ids.has(id)) throw Error(id);
  const site = (id) => {
    const o = objects.find((o) => o.id === id);
    if (!o) throw Error("Missing plot " + id);
    const [x, y, z] = o.transform.position;
    return { id, x, y, z, yaw: (-o.transform.rotationY * Math.PI) / 180 };
  };
  const places = {
    home: site("kalagun-building-0029"),
    shop: site("kalagun-building-0030"),
    works: site("kalagun-building-0031"),
    park: site("kalagun-road-0039"),
  };
  const roads = objects
    .filter((o) => o.category === "road" && o.geometry.type === "polyline")
    .map((o) => {
      const { id, x, y, z, yaw } = site(o.id),
        c = Math.cos(yaw),
        s = Math.sin(yaw);
      return {
        id,
        y,
        width: o.dimensions.width,
        points: o.geometry.points.map(([a, b]) => [x + a * c + b * s, z + b * c - a * s]),
      };
    });
  const out = new Map(),
    records = [];
  for (const id of ["kalagun-demo", "corner-grocer", "fleet-08-minibus", "fleet-01-hatchback"]) {
    const vehicle = id.startsWith("fleet");
    const entry = vehicle ? transport.entries.find((e) => e.id === id) : manifest.buildings.find((e) => e.key === id);
    if (!entry && id !== "kalagun-demo") throw Error(id + " missing from manifest");
    const file = vehicle ? entry.href : id + "/" + id;
    const base = join(vehicle ? vehicles : pack, file);
    const ext = vehicle ? ".json" : ".kok-building.json",
      data = json(base + ext),
      glb = read(base + ".glb");
    const stats = validatePair(id, data, glb, vehicle);
    records.push({
      id,
      source: file,
      revision: 1,
      ...stats,
      dimensions: data.dimensions,
      sha256: createHash("sha256").update(glb).digest("hex"),
    });
    out.set(id + ".glb", glb);
    out.set(id + ext, JSON.stringify(data));
  }
  for (const surface of ["grass", "stone"])
    for (let i = 1; i <= 3; i++) {
      const file = surface + "-" + i + ".wav";
      out.set(file, read(join(donor, "public/assets/audio", file)));
    }
  mkdirSync("public/kalagun", { recursive: true });
  for (const [file, bytes] of out) write("public/kalagun/" + file, bytes);
  write("src/world/kalagun.json", JSON.stringify({ version: 1, seed: 1073, places, roads }, null, 2) + "\n");
  write("docs/kalagun.blueprint.json.gz", gzipSync(JSON.stringify(blueprint)));
  write("docs/kalagun-pack.json", JSON.stringify({ sources, records }, null, 2) + "\n");
  console.log(
    places,
    records.map((r) => r.id),
    roadNetwork.edges.length + " edges",
  );
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run();
