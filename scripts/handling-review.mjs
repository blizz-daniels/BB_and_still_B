import { chromium } from "playwright";
import { build } from "vite";
import fs from "node:fs";
const res = await build({
  configFile: false,
  logLevel: "error",
  build: {
    write: false,
    lib: {
      entry: "scripts/handling-fixture.js",
      formats: ["iife"],
      name: "Handling",
    },
  },
});
const b = await chromium.launch({
  executablePath: process.env.WEST_CHROMIUM,
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const p = await b.newPage();
  await p.addScriptTag({ content: res[0].output.find((o) => o.isEntry).code });
  const read = (id) =>
    JSON.parse(
      fs.readFileSync(
        "public/kalagun/" +
          (id.includes("minibus") ? "" : "fleet/") +
          id +
          ".json",
        "utf8",
      ),
    );
  const result = await p.evaluate(
    ([sedan, bus]) => Handling.measure(sedan, bus),
    [read("fleet-02-sedan"), read("fleet-08-minibus")],
  );
  console.log(JSON.stringify(result));
} finally {
  await b.close();
}
