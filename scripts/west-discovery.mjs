// Instrument the mounted West Island controller in memory for a deterministic
// camera run. The production build never sees these hooks.
import { chromium } from "playwright";
import { build } from "vite";
import fs from "node:fs";
import path from "node:path";

const mode = process.argv[2] ?? "paths";
if (!["stride", "paths", "reel", "takeover", "wanted", "pursuit", "timing"].includes(mode))
  throw Error("Choose stride, paths, reel, takeover, pursuit, timing or wanted");
const dir = process.argv[3] ?? "test-results/west-" + mode;
fs.mkdirSync(dir, { recursive: true });
const out = await build({
  configFile: false,
  plugins: [
    {
      name: "discovery-review",
      enforce: "pre",
      transform(s, id) {
        if (id.endsWith("/explore/streets.ts"))
          return s.replace(
            "    get people() {",
            "    trafficList(){return fleet},get people(){",
          );
        if (id.endsWith("/explore/island.ts"))
          return s
            .replace(
              "    raf = requestAnimationFrame(frame);",
              "    raf = requestAnimationFrame(frame);window.refs={get clock(){return clock},custody,wanted,rooms,life,foot,physics,root,cam,leave,get displacement(){return displacement},get current(){return current},vehicles,places,patrols,posts,callMedic,setYaw(y){yaw=y}};",
            )
            .replace("    present();", "    if(window.capture){window.testAngle?.();present();}");
      },
    },
  ],
  logLevel: "error",
  build: {
    write: false,
    lib: {
      entry: "scripts/west-discovery-fixture.js",
      formats: ["iife"],
      name: "WestTest",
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
  page.on("console", (m) => console.log(m.text().slice(0, 300)));
  await page.goto("http://local/");
  await page.addScriptTag({
    content: out[0].output.find((o) => o.isEntry).code,
  });
  const data = [];
  if (mode === "timing") {
    for (const fps of [30, 60, 120]) {
      await page.evaluate(() => localStorage.clear());
      const [result] = await page.evaluate(rate => window.start("timing", rate), fps);
      if (!result || !result.transferred || !result.released || !result.reset || result.cases !== 1 || result.ticks !== 425)
        throw Error("Incomplete seat exchange at " + fps + " fps");
      data.push({fps, ...result});
    }
    console.log(data);
    for (const row of data) {
      if (row.vehicle !== data[0].vehicle || row.ticks !== data[0].ticks ||
          row.cases !== data[0].cases || row.custody !== data[0].custody)
        throw Error("Simulation outcome changed with frame rate");
    }
  } else data.push(...await page.evaluate((mode) => window.start(mode), mode));
  fs.writeFileSync(path.join(dir, "trace.json"), JSON.stringify(data));
  if (
    mode === "paths" &&
    (data.length !== 600 ||
      data.some((p) => !(Math.abs(p.desk) < 1.95 && p.out > 1)))
  )
    throw Error("Check obstructed routes in trace");
  if (mode === "reel" && !data.some((p) => p.control === "taken"))
    throw Error("No successful transfer");
  if (mode === "pursuit") {
    if (
      !data.some((row) => row.watch && row.units === 3) ||
      !data.some((row) => row.contacts > 0 && row.tactic !== undefined) ||
      !data.some((row) => row.units === 6 && row.level === 6) ||
      !data.some((row) => row.medical === "On scene" && row.d < 13)
    )
      throw Error(
        "Incomplete lookout, vehicle contact, escalation or medical response",
      );
  }
  if (mode === "wanted") {
    const stages = ["Reported", "Pursuit", "Stopping", "Questioning", "Clear"];
    let stage = 0;
    for (const row of data) if (row.phase === stages[stage]) stage++;
    if (
      stage !== stages.length ||
      data[0].level !== 1 ||
      data.at(-1).status !== "Questioned" ||
      !data.some((row) => row.units === 1) ||
      data.some((row) => row.level > 1 || row.units > 1) ||
      data.at(-1).level !== 0
    )
      throw Error("Incomplete police response");
  }
  if (mode === "takeover") {
    const peak = Math.max(...data.map((p) => p.open));
    if (
      data.length !== 135 ||
      peak < 0.99 ||
      !data.some((p) => p.control === "taken") ||
      data.at(-1).open > 0.01
    )
      throw Error("Incomplete takeover");
    let closing = false;
    for (const [i, p] of data.entries()) {
      const prev = data[i - 1];
      if (!prev) continue;
      if (p.open < prev.open - 0.001) closing = true;
      if (closing && p.open > prev.open + 0.001)
        throw Error("Door reopened at " + i);
      if (Math.hypot(...p.position.map((x, j) => x - prev.position[j])) > 0.48)
        throw Error("Root discontinuity at " + i);
    }
  }
  console.log(mode, data.length, "samples");
} finally {
  await b.close();
}
