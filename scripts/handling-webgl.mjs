// Development-only instrumentation. Run against a checkout with the fleet installed.
import { chromium } from "playwright";
import { build } from "vite";
import fs from "node:fs";
import path from "node:path";
const folder = process.argv[2] ?? "test-results/handling";
fs.mkdirSync(folder, { recursive: true });
const res = await build({
  configFile: false,
  define: { __KALAGUN_CONTACTS__: "false" },
  plugins: [
    {
      name: "yard-camera",
      enforce: "pre",
      transform(s, id) {
        if (id.endsWith("/vehicles/drive-runtime.ts"))
          return s
            .replace("renderer.setAnimationLoop(render);", "window.simStep = advance;")
            .replace(
              "const surface = (yard ?",
              "if (window.patch) return {surface:window.patch(z)}; const surface = (yard ?",
            );
        if (id.endsWith("/scripts/handling-fixture.js"))
          return s + '\nexport {drive,preload} from "../src/gameplay/vehicles/drive-runtime";';
      },
    },
  ],
  logLevel: "error",
  build: { write: false, lib: { entry: "scripts/handling-fixture.js", formats: ["iife"], name: "Yard" } },
});
const b = await chromium.launch({
  executablePath: process.env.WEST_CHROMIUM,
  args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({ viewport: { width: 640, height: 360 }, hasTouch: true });
  page.on("pageerror", (e) => console.error(e.message));
  page.on("console", (m) => console.error(m.text().slice(0, 130)));
  await page.route("http://test/**", (r) => {
    const uri = new URL(r.request().url()).pathname;
    if (uri === "/")
      return r.fulfill({
        contentType: "text/html",
        body: '<!doctype html><style>*{margin:0}canvas{width:640px;height:360px}</style><canvas tabindex="0"></canvas>',
      });
    if (!uri.startsWith("/kalagun/") || !fs.existsSync(path.join("public", uri)))
      return r.fulfill({ status: 204 });
    return r.fulfill({ path: path.join("public", uri) });
  });
  await page.goto("http://test/");
  await page.addScriptTag({ content: res[0].output.find((o) => o.isEntry).code });
  await page.exposeFunction("saveFrame", (name, bytes) =>
    fs.writeFileSync(path.join(folder, path.basename(name) + ".jpg"), Buffer.from(bytes, "base64")),
  );
  const result = await page.evaluate(async (film) => {
    const out = {};
    for (const id of ["fleet-02-sedan", "fleet-08-minibus"]) {
      if (
        !Object.keys(Yard.routes).some(
          (key) => (key === "loaded") === id.includes("minibus") && (!film || film.split(",").includes(key)),
        )
      )
        continue;
      const assets = await Yard.preload(id, true);
      const canvas = document.createElement("canvas");
      document.body.replaceChildren(canvas);
      const rig = Yard.drive(
        canvas,
        { preset: "Low", reducedMotion: false },
        assets,
        "charles",
        undefined,
        () => {},
        () => {},
      );
      const { body, telemetry: h } = rig.motor;
      for (const [
        name,
        [kph, n, axis, stop = 0, hand = 0, gas = 0, surface = "asphalt", load],
      ] of Object.entries(Yard.routes)) {
        if (!!load !== id.includes("minibus") || (film && !film.split(",").includes(name))) continue;
        window.patch = undefined;
        rig.reset(8);
        if (Math.abs(body.translation().x + 67) > 0.1) throw Error("skidpad reset failed");
        rig.load(load ? 10 : 1, load ? 80 : 0);
        window.patch = (z) => (surface === "verge" ? (z > 31 ? "grass" : "asphalt") : surface);
        const zero = { forward: 0, strafe: 0, brake: false };
        for (let i = 0; i < 60; i++) window.simStep(1 / 60, zero, false);
        body.setLinvel({ x: 0, y: 0, z: -kph / 3.6 }, true);
        for (const w of h.wheels) w.omega = kph / 3.6 / w.radius;
        h.shifting = 0;
        h.gear = Math.min(assets.spec.mechanical.gearCount, Math.max(1, Math.round(kph / 27)));
        const frames = [],
          timings = [],
          total = film ? n + 90 : n + 60;
        for (let i = 0; i < total; i++) {
          const steer = i >= n ? 0 : typeof axis === "function" ? axis(i) : axis,
            draw = film ? i % 3 === 0 : [0, Math.floor(n * 0.6), n, total - 1].includes(i);
          const before = performance.now();
          window.simStep(
            1 / 60,
            { forward: i < n ? gas : 0, strafe: steer, brake: i < stop, handbrake: i < hand },
            draw,
          );
          const pos = body.translation();
          frames.push([
            i,
            h.speed * 3.6,
            (h.slip * 180) / Math.PI,
            body.angvel().y,
            pos.x,
            pos.z,
            h.impact,
            (h.steer * 180) / Math.PI,
          ]);
          if (draw) {
            const bytes = canvas.toDataURL("image/jpeg", 0.95).split(",")[1];
            timings.push(performance.now() - before);
            await window.saveFrame(name + "-" + String(i).padStart(3, "0"), bytes);
          }
        }
        console.log(name + " slip " + Math.max(...frames.map((f) => Math.abs(f[2]))).toFixed(2));
        out[name] = { frames, timings };
      }
      rig.dispose();
    }
    return out;
  }, process.argv[3]);
  fs.writeFileSync(folder + "/run.json", JSON.stringify(result));
} finally {
  await b.close();
}
