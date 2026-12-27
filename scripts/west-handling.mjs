// Instrument the mounted West Island controller in memory for a deterministic
// camera run. The production build never sees these hooks.
import { chromium } from "playwright";
import { build } from "vite";
import fs from "node:fs";
import path from "node:path";

const mode = process.argv[2] ?? "lane";
if (!["lane", "turn", "wet", "survey"].includes(mode)) throw Error("Choose lane, turn, wet or survey");
const dir = process.argv[3] ?? "test-results/west-" + mode;
fs.mkdirSync(dir, { recursive: true });
const out = await build({
  configFile: false,
  plugins: [
    {
      name: "handling-replay",
      enforce: "pre",
      transform(s, id) {
        if (id.endsWith("/explore/island.ts"))
          return s
            .replace(
              "    raf = requestAnimationFrame(frame);",
              "    raf = requestAnimationFrame(frame);window.refs={current,vehicles,setYaw(y){yaw=y}};",
            )
            .replace("    present();", "    if(window.capture)present();");
      },
    },
  ],
  logLevel: "error",
  build: {
    write: false,
    lib: { entry: "scripts/west-handling-fixture.js", formats: ["iife"], name: "WestTest" },
  },
});
const b = await chromium.launch({
  executablePath: process.env.WEST_CHROMIUM,
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({ viewport: { width: 1440, height: 810 } });
  page.on("pageerror", (e) => console.error(e.message));
  await page.route("http://local/**", async (r) => {
    if (r.request().method() === "POST")
      fs.writeFileSync(
        path.join(dir, path.basename(new URL(r.request().url()).pathname)),
        r.request().postDataBuffer(),
      );
    await r.fulfill({ contentType: "text/html", body: "<html></html>" });
  });
  await page.goto("http://local/");
  await page.addScriptTag({ content: out[0].output.find((o) => o.isEntry).code });
  const data = await page.evaluate((mode) => window.start(mode), mode);
  fs.writeFileSync(path.join(dir, "trace.json"), JSON.stringify(data));
  if (mode === "survey") {
    const verges = new Set();
    for (const sample of data) {
      if (sample.name === "Edge") {
        for (const surface of sample.contacts) verges.add(surface);
      } else if (
        !sample.contacts.every((value) => value === (sample.weather === "rain" ? "wet" : "asphalt"))
      ) {
        throw Error("Unexpected contact " + JSON.stringify(sample));
      }
    }
    if (!verges.has("grass") || !verges.has("pavement") || !verges.has("asphalt"))
      throw Error("Verge materials were not distinguished");
  }
  console.log(mode, data.length, "samples");
} finally {
  await b.close();
}
