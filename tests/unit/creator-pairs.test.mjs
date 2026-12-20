import { readFileSync } from "node:fs";
import { it, expect } from "vitest";
import { unique, validatePair } from "../../scripts/import-kalagun.mjs";

const read = (id) => readFileSync(new URL("../../public/kalagun/" + id, import.meta.url));
const van = "fleet-08-minibus",
  house = "kalagun-demo";
const sidecar = (id) => JSON.parse(read(id + (id.startsWith("fleet") ? ".json" : ".kok-building.json")));
it("resolves both real assets and rejects mismatched vehicle metadata", () => {
  expect(validatePair(house, sidecar(house), read(house + ".glb"), false).nodes).toBeGreaterThan(100);
  expect(validatePair(van, sidecar(van), read(van + ".glb"), true).animations).toBeGreaterThan(1);
  expect(() => validatePair(van, sidecar("fleet-01-hatchback"), read(van + ".glb"), true)).toThrow(/file/);
});
it("rejects missing hinge nodes before changing the active building", () => {
  const data = sidecar(house);
  const door = [...data.objects, ...data.structuralComponents].find((o) => o.name === "Compound gate");
  door.nodeName = "absent";
  expect(() => validatePair(house, data, read(house + ".glb"), false)).toThrow(/absent_hinge/);
});
it("rejects duplicate IDs and unknown protocol versions", () => {
  expect(() => unique([{ id: van }, { id: van }])).toThrow(/duplicate/);
  expect(() => validatePair(van, { ...sidecar(van), version: "99.0" }, read(van + ".glb"), true)).toThrow(/version/);
});
