import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { join } from "node:path";
const source = process.argv[2] ?? "../Kok-Vehicle-Creator/game export assets";
const dest = "public/kalagun/fleet";
mkdirSync(dest, { recursive: true });
const read = (path) => JSON.parse(readFileSync(join(source, path), "utf8"));
const fleet = [];
for (const { href, id } of read("manifest.json").entries) {
  const spec = read(href + ".json");
  const model = readFileSync(join(source, href + ".glb"));
  const gltf = JSON.parse(model.toString("utf8", 20, 20 + model.readUInt32LE(12)));
  if (
    spec.vehicleId !== id ||
    spec.format !== "kok-vehicle" ||
    !spec.seats.length ||
    !spec.wheels.every((w) => gltf.nodes.some((n) => n.name === w.nodeName))
  )
    throw Error(id);
  const common = ["fleet-01-hatchback", "fleet-08-minibus"].includes(id);
  const base = common ? "public/kalagun/" : dest + "/";
  if (common && !model.equals(readFileSync(base + id + ".glb"))) throw Error("Different chapter mesh " + id);
  if (!common) {
    copyFileSync(join(source, href + ".glb"), base + id + ".glb");
    copyFileSync(join(source, href + ".json"), base + id + ".json");
  }
  fleet.push({
    id,
    name: spec.name,
    platform: spec.platform,
    capacity: spec.seats.length - 1,
    root: common ? "" : "fleet/",
  });
}
writeFileSync("src/gameplay/vehicles/fleet.json", JSON.stringify(fleet, null, 2) + "\n");
console.log("Validated and indexed", fleet.length, "vehicles");
