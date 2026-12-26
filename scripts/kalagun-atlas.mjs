// Refresh the portable in-game atlas without copying runtime logic or physics.
import { readFileSync, writeFileSync } from "node:fs";
import { build } from "vite";
const bundle = await build({
  configFile: false,
  logLevel: "error",
  build: { write: false, lib: { entry: "src/world/kalagun.ts", formats: ["es"] } },
});
const { elevation, greens } = await import(
  "data:text/javascript;base64," +
    Buffer.from(bundle[0].output.find((o) => o.isEntry).code).toString("base64")
);
const file = "docs/Kalagun.html",
  html = readFileSync(file, "utf8");
const survey = JSON.parse(readFileSync("src/world/kalagun-streets.json", "utf8"));
const prefix = "const {B,R,G,S,A,H}=";
const start = html.indexOf(prefix) + prefix.length,
  end = html.indexOf(";\n", start);
const d = JSON.parse(html.slice(start, end));
const fix = (n) => +n.toFixed(3);
for (const b of d.B) b.y = fix(elevation(b.x, b.z));
d.H.slab = Array.from({ length: 89 }, (_, i) =>
  Array.from({ length: 82 }, (_, j) => fix(elevation(138 + 3 * i, 267 + 3 * j))),
);
d.G = greens;
d.R = { rings: survey.rings, spans: survey.spans };
writeFileSync(file, html.slice(0, start) + JSON.stringify(d) + html.slice(end));
