// Local film camera and deterministic replay clock. Only this dev server's responses are instrumented.
import { createServer } from "vite";
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const path = process.argv[2] || "test-results/kalagun-takes",
  scout = process.env.SCOUT === "1";
const impact = process.env.IMPACT === "1";
const width = Number(process.env.WIDTH || 960),
  fps = Number(process.env.FPS || 24);
mkdirSync(path, { recursive: true });
const server = await createServer({
  server: { port: impact ? 5190 : 5189, hmr: false },
  cacheDir: impact ? ".vite-cache/impact" : ".vite-cache/review",
  plugins: [
    {
      name: "kalagun-film-camera",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith("/kalagun/runtime.ts")) return;
        return code
          .replace(
            "const runtime = createDistrictRuntime(",
            `
      const opts=window.review;
      options.preset=opts.preset;d.minute=opts.minute;d.bus.wait=0;
      Object.assign(a,{x:opts.x,y:.88,z:opts.z,heading:Math.PI});
      Object.assign(b,{x:opts.x+1.16,y:.88,z:opts.z-.13,heading:Math.PI+.18});
      if(opts.impact){
        Object.assign(d.car,{x:238,z:395,yaw:-Math.PI/2,driver:"charles"});
        Object.assign(a,{x:238,z:395,heading:-Math.PI/2});
        Object.assign(b,{x:250,z:395,heading:Math.PI/2});
        d.bus.wait=12;
      }
      const runtime = createDistrictRuntime(`,
          )
          .replace(
            "optics.render(seconds, indoor, options.reducedMotion);",
            `
        const shot=window.shot;
        if(shot){
          const view=camera.view;
          view.position.set(...shot.eye);
          view.lookAt(...shot.aim);view.fov=shot.fov;view.updateProjectionMatrix();
        }
        if(!window.skip)optics.render(seconds, indoor, options.reducedMotion);`,
          )
          .replace(
            "if (!panel && last) runtime.adapt(elapsed);",
            "if(canvas.width!==canvas.clientWidth)renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);",
          )
          .replace(
            "renderer.setAnimationLoop(render);",
            `
        let tick=100;
        const events=[];
        const stepSound=sound.footstep.bind(sound);
        sound.footstep=(contact,grass)=>{events.push({...contact,grass});return stepSound(contact,grass)};
        window.frame=(dt,shot,skip)=>{
          window.shot=shot;window.skip=skip;
          tick+=1000*dt;
          render(tick);
          return {party:party.sample(),actions:party.roots.map(r=>r.userData.motion),
            car:[d.car.x,d.car.z,cars.speed],near:crowd.closest,count:crowd.count,foot:events.splice(0),bus:[cars.busPosition.x,cars.busPosition.z,cars.busSpeed],
            jpg:skip?undefined:canvas.toDataURL('image/jpeg',.96).split(',')[1]};
        };`,
          );
      },
    },
  ],
});
await server.listen();
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
  });
  const page = await browser.newPage({ viewport: { width, height: Math.round((width * 9) / 16) } });
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) console.log(m.text().slice(0, 180));
  });
  page.on("pageerror", (e) => console.log(e.stack?.slice(0, 440)));
  const x = +(process.env.X || 231.26),
    z = +(process.env.Z || 399.4);
  await page.addInitScript(
    (cfg) => {
      window.review = cfg;
    },
    { x, z, impact, minute: +(process.env.MINUTE || 933), preset: process.env.PRESET || "Low" },
  );
  await page.goto("http://127.0.0.1:" + (impact ? 5190 : 5189) + "/");
  await page.getByRole("link", { name: /New Game/ }).click();
  await page.getByRole("button", { name: /Start the day/ }).click({ timeout: 20000 });
  await page.waitForFunction(() => !!window.frame);
  const frame = (shot, skip) => page.evaluate(([dt, s, b]) => window.frame(dt, s, b), [1 / fps, shot, skip]);
  let state;
  for (let n = 0; n < 10; n++) state = await frame(null, true);
  const log = [];
  const length = +(process.env.LENGTH || (impact ? 6 : 14));
  let start = Date.now();
  for (let i = 0; i < length * fps; i++) {
    const t = i / fps;
    for (const [time, key, down] of impact
      ? [
          [0, "w", 1],
          [2.2, "w", 0],
          [2.2, "Space", 1],
        ]
      : [
          [2, "d", 1],
          [3.5, "Shift", 1],
          [4.5, "Space", 1],
          [4.6, "Space", 0],
          [5.92, "d", 0],
          [5.94, "Shift", 0],
          [7.1, "q", 1],
          [7.2, "q", 0],
          [7.85, "w", 1],
          [8.95, "d", 1],
          [9, "w", 0],
          [9.5, "Shift", 1],
          [10.6, "d", 0],
          [10.65, "Shift", 0],
          [11.55, "w", 1],
          [13.1, "w", 0],
        ]) {
      if (i === Math.round(time * fps)) await page.keyboard[down ? "down" : "up"](key);
    }
    const p = state.party.actors[t < 7.1 ? "charles" : "reggie"];
    let shot;
    if (t < 2)
      shot = {
        eye: [x + 0.25 + t * 0.31, 1.31, z + 2.49 - t * 0.39],
        aim: [x + 0.53 - t * 0.23, 1 + t * 0.21, z],
        fov: 46,
      };
    else if (t < 7.1) shot = { eye: [p.x - 2.05, 1.23, z - 3.2], aim: [p.x - 0.1, 1.06, z], fov: 42 };
    else if (t < 8.7) {
      const u = (t - 7.1) / 1.6;
      shot = {
        eye: [p.x - 0.9 + u * 0.22, 1.59, p.z + 1.25 + u * 0.22],
        aim: [p.x, 1.46 - 0.1 * u, p.z],
        fov: 38,
      };
    } else if (t < 11.32) shot = { eye: [p.x - 1.24, 1.22, p.z - 3.65], aim: [p.x - 0.21, 0.95, p.z], fov: 39 };
    else shot = null;
    if (impact) {
      const r = state.party.actors.reggie,
        dist = Math.max(0, r.x - state.car[0] - 2);
      shot = {
        eye: [r.x + 1.78, 1.54, r.z + 3.8 + dist * 0.28],
        aim: [r.x - 0.64 - dist * 0.28, 0.86, r.z],
        fov: 40,
      };
    }
    const skip = i < +(process.env.FIRST || 0) || (scout && i % Math.round(fps / 2) !== 0);
    state = await frame(shot, skip);
    const { jpg, ...info } = state;
    log.push(info);
    if (jpg) writeFileSync(path + "/" + String(i).padStart(4, "0") + ".jpg", Buffer.from(jpg, "base64"));
    if (i % Math.round(fps / 2) === 0)
      console.log(
        t.toFixed(2),
        state.actions.join(" "),
        ...Object.values(state.party.actors).map((p) => [p.x, p.y, p.z].map((u) => u.toFixed(2)).join("/")),
        state.near,
        state.count,
        impact ? state.car.map((k) => k.toFixed(2)).join("/") : "",
        Date.now() - start,
      );
  }
  writeFileSync(path + "/run.json", JSON.stringify(log));
} finally {
  await browser?.close();
  await server.close();
}
