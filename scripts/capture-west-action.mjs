// Instrument the mounted West Island controller in memory for a deterministic
// camera run. The production build never sees these hooks.
import { chromium } from "playwright";
import { build } from "vite";
import fs from "node:fs";
import path from "node:path";

const mode = process.argv[2] ?? "probe";
const dir = process.argv[3] ?? "test-results/west-" + mode;
fs.mkdirSync(dir, { recursive: true });
// Optional local A/B bake. Inject into this in-memory review bundle only.
// Trial IDs describe the same slots. Consult the adjacent trial manifest.
const trial = mode.startsWith("stride-") && process.argv[4];
if (trial) fs.writeFileSync(path.join(dir, "trial.txt"), path.basename(trial));
const out = await build({
  configFile: false,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  plugins: [
    {
      name: "discovery-review",
      enforce: "pre",
      load(id) {
        if (trial && id.split("?")[0].endsWith("/mixamo-v1.local.bin")) {
          const uri = "data:application/octet-stream;base64," +
            fs.readFileSync(trial).toString("base64");
          return "export default " + JSON.stringify(uri);
        }
      },
      transform(s, id) {
        if (id.endsWith("/explore/streets.ts"))
          return s.replace(
            "    get people() {",
            "    trafficList(){return fleet},get people(){",
          );
        if (id.endsWith("/explore/island.ts"))
          return s
            .replace('const actor = input.lead ?? "charles";',
              mode.startsWith("stride-reggie") ? 'const actor = input.lead ?? "reggie";' : 'const actor = input.lead ?? "charles";')
            .replace(
              "    raf = requestAnimationFrame(frame);",
              "    raf = requestAnimationFrame(frame);window.refs={meeting,get boarding(){return boarding},get passenger(){return passenger},get meal(){return meal},locals,impactActor,staff,reserve,balance,world,pulse,posts,get block(){return block},get interventions(){return interventions},gear,fight,vault,custody,spawnVehicle,patrols,wanted,rooms,life,foot,physics,root,cam,leave,get displacement(){return displacement},get current(){return current},vehicles,setYaw(y){yaw=y}};",
            )
            .replace(
              "    present();",
              mode.endsWith("-carry") ? "    if(window.capture)present();" :
              mode.includes("-daily-") && !mode.includes("-daily-car-") ?
                "    if(window.capture){window.camera?.(cam,renderer);renderer.render(world,cam);window.afterCapture?.();}" :
              "    if(window.capture){sun.shadow.mapSize.setScalar(512);window.camera?.(cam,renderer); present(); window.afterCapture?.();}",
            );
      },
    },
  ],
  logLevel: "error",
  build: {
    write: false,
    lib: {
      entry: mode.endsWith("-carry") ? "scripts/carry-island.js" : mode.includes("-daily-") ? "scripts/daily-island.js" : mode.includes("-impact-") ? "scripts/impact-island.js" : mode.includes("-police-") ? "scripts/police-island.js" : mode.endsWith("-equipment") ? "scripts/equipment-island.js" : mode.endsWith("-dining") ? "scripts/dining-island.js" : mode.endsWith("-boxing") ? "scripts/boxing-island.js" : mode.endsWith("-traversal") ? "scripts/parkour-review.js" : mode.includes("-study") ? "scripts/phase2-review.js" : mode.startsWith("stride-") ? "scripts/stride-review.js" : mode.startsWith("review-") ? "scripts/west-animation-review.js" : mode.startsWith("emp") ? "scripts/west-emp.js" : mode.startsWith("six") ? "scripts/west-six-film.js" : mode.startsWith("motion") ? "scripts/west-motion-film.js" : mode.startsWith("actions")
        ? "scripts/west-field-fixture.js"
        : "scripts/west-arrest-fixture.js",
      formats: ["iife"],
      name: "WestTest",
    },
  },
});
const b = await chromium.launch({
  executablePath: process.env.WEST_CHROMIUM || undefined,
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
  const data = await page.evaluate((mode) => window.start(mode), mode);
  fs.writeFileSync(path.join(dir, "trace.json"), JSON.stringify(data));
} finally {
  await b.close();
}
