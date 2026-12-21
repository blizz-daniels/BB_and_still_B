import { playthrough } from "./kalagun-playthrough.mjs";
import { shoot } from "./kalagun-film.mjs";
// Development capture rig. Playwright instruments the Vite response in memory only.
// The shipped game contains neither a camera override nor a test route.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const out = process.argv[2] ?? "test-results/city",
  preset = process.env.PRESET || "Medium";
mkdirSync(out, { recursive: true });
const width = Number(process.env.WIDTH || 960);
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-precise-memory-info"],
});
const page = await browser.newPage({ viewport: { width, height: Math.round((width * 9) / 16) } });
const logs = [],
  errors = [];
await page.routeWebSocket("**/*", () => {});
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning") {
    console.log(m.text().slice(0, 700));
    if (m.type() === "error") errors.push(m.text().slice(0, 800));
  }
});
page.on("pageerror", (e) => {
  console.log(e.message);
  errors.push(e.message);
});
await page.route("**/src/gameplay/kalagun/runtime.ts*", async (route) => {
  const response = await route.fetch();
  let body = (await response.text()).replace(
    "const runtime = createDistrictRuntime(",
    'options={...options,preset:"' + preset + '"};const runtime = createDistrictRuntime(',
  );
  body = body.replace(
    "renderer.setAnimationLoop(render);",
    `
 let director=0,drawScene=true;
 let now=1;
 window.review=(shot,dt,reset,grab=true,draw=true)=>{
   director=shot;drawScene=draw;
   if(shot && reset){
    const [x,z]=shot.focus;
    party.seat("charles",false,vec({x,y:.86,z}),0);
    copyActors();
    d.minute=shot.time;
    d.grid=true;
    d.bus.distance=shot.bus||0;
    d.bus.wait=shot.bus ? 0:10;
   }
   dirty=true;
   now+=dt*1000;
   render(now);
   const gl=renderer.getContext();
   const dbg=gl.getExtension("WEBGL_debug_renderer_info");
   return {file:grab ? canvas.toDataURL("image/jpeg",.94).split(',')[1] : null,stats:JSON.parse(canvas.dataset.stats||'{}'),heap:performance.memory.usedJSHeapSize,pose:JSON.parse(canvas.dataset.pose),renderer:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'',size:[canvas.width,canvas.height]};
 };
 window.review(null,.016,false,false);`,
  );
  body = body
    .replace(
      "sky.setMinutes(d.minute,",
      `
 if(director){
   camera.view.position.set(...director.eye);
   camera.view.fov=director.fov||53;
   camera.view.updateProjectionMatrix();
   camera.view.lookAt(...director.aim);
 }
 sky.setMinutes(d.minute,`,
    )
    .replace(
      "optics.render(seconds, indoor, options.reducedMotion);",
      `
 if(director){ diamond.visible=false;party.roots[0].visible=false;prints[0].visible=false;}
 if(drawScene)optics.render(seconds, indoor, options.reducedMotion);`,
    );
  body = body.replace("runtime.adapt(elapsed);", "void 0;");
  if (!body.includes("window.review=")) throw Error("Missing Vite entry");
  await route.fulfill({ response, body });
});
try {
  await page.goto(process.env.KALA_URL || "http://127.0.0.1:5186/");
  await page.getByRole("link", { name: /New Game/ }).click();
  await page.getByRole("button", { name: "Start the day" }).click();
  await page.waitForFunction(() => typeof window.review === "function");
  const shots = {
    road: [[241, 390], [236, 2.2, 390], [258, 2, 396], 990, 6],
    stop: [[230, 401], [233, 2.05, 406], [224, 1.8, 398], 705],
    shop: [[229, 407], [235, 2.3, 402], [225, 1.8, 415], 565],
    garage: [[258, 430], [248, 2.15, 425], [258, 2.5, 436], 1035],
    park: [[314, 361], [307, 2.1, 364], [320, 1.7, 353], 710, 98],
    estate: [[246, 381], [253, 3, 384], [241, 2.4, 371], 440],
    air: [[257, 391], [224, 25, 421], [269, 3, 387], 1025, 21],
    sun: [[252, 391], [231, 1.58, 396], [268, 4, 393], 1061, 12],
    dusk: [[242, 394], [257, 3.1, 400], [230, 2, 397], 1128, 19],
    lane: [[275, 386], [270, 2, 397], [275, 2, 380], 680],
    car: [[251, 385], [246, 1.25, 386], [250, 1, 382], 915],
  };
  async function frame(label, shot, dt = 1 / 24, reset = false, grab = true) {
    let t = Date.now();
    const { file, ...s } = await page.evaluate((args) => window.review(...args), [shot, dt, reset, grab]);
    if (file) writeFileSync(join(out, label + ".jpg"), Buffer.from(file, "base64"));
    logs.push({ label, ...s, ms: Date.now() - t });
    if (reset) console.log(label, s.size, s.stats?.draws, s.stats?.actors);
  }
  if (process.argv.includes("--gameplay")) await playthrough(page, out);
  else if (process.argv.includes("--scout") || process.argv.includes("--film")) {
    await shoot(frame, process.argv.includes("--scout"));
  } else
    for (const [name, [focus, eye, aim, time, bus]] of Object.entries(shots)) {
      if (process.env.SHOTS && !process.env.SHOTS.split(",").includes(name)) continue;
      for (const m of process.env.TIMES?.split(",").map(Number) || [time]) {
        const shot = { focus, eye, aim, time: m, bus };
        const label = process.env.TIMES ? name + "-" + m : name;
        await frame(label + "-load", shot, 0.083, true, false);
        await frame(label, shot, 0.083, false, true);
      }
    }
} finally {
  writeFileSync(join(out, "shots.json"), JSON.stringify({ preset, logs, errors }, null, 2));
  await browser.close();
  if (errors.length) process.exitCode = 1;
}
