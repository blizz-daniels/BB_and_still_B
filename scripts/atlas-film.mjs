// Film camera and stick targets are only installed on the capture server. No teleportation.
import { createServer } from "vite";
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const path = process.argv[2] || "test-results/home-tour",
  scout = !!process.env.SCOUT,
  fps = +(process.env.FPS || 20),
  width = +(process.env.WIDTH || 960);
mkdirSync(path, { recursive: true });
const server = await createServer({
  server: { port: 5189, hmr: false },
  cacheDir: ".vite-cache/tour",
  plugins: [
    {
      name: "home-tour",
      enforce: "pre",
      transform(code, id) {
        if (!id.endsWith("/kalagun/runtime.ts")) return;
        return code
          .replace(
            "const runtime = createDistrictRuntime(",
            `
 options.preset=window.quality;
 d.minute=956;
 const runtime = createDistrictRuntime(`,
          )
          .replace(
            "if (cart) movement.jump = false;",
            `
 if(window.goal){
   const goal=atHome(...window.goal),f=Math.min(8,1.69/Math.max(.01,distance(goal,p)));
   movement.x=(goal.x-p.x)*f;movement.z=(goal.z-p.z)*f;
 }
 if (cart) movement.jump = false;`,
          )
          .replace(
            "if (!panel && last) runtime.adapt(elapsed);",
            "if(canvas.width!==canvas.clientWidth)renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);",
          )
          .replace(
            "optics.render(seconds, indoor, options.reducedMotion);",
            `
 const xyz=([x,y,z])=>{const p=atHome(x,z);return new T.Vector3(p.x,y,p.z)};
 if(window.shot){
 const v=camera.view;v.position.copy(xyz(window.shot.eye));v.lookAt(xyz(window.shot.aim));
 v.fov=window.shot.fov||58;v.updateProjectionMatrix();party.roots.forEach(root=>root.visible=true);diamond.visible=false;
 }
 if(!window.skip)optics.render(seconds, indoor, options.reducedMotion);`,
          )
          .replace(
            "renderer.setAnimationLoop(render);",
            `
 let tick=100;const contacts=[];const events=[];
 const original=sound.hit.bind(sound);
 sound.hit=(name,level,pan=0,rate=1,interval,bus)=>{const r=original(name,level,pan,rate,interval,bus); if(r) events.push({name,level,pan,rate}); return r};
 const stepSound=sound.footstep.bind(sound);
 sound.footstep=(contact,grass)=>{contacts.push({...contact,grass});return stepSound(contact,grass)};
 window.frame=(dt,shot,skip,goal)=>{
 window.shot=shot;window.skip=skip;window.goal=goal;tick+=1000*dt;render(tick);
 const pos=p=>({...local(home,p),y:p.y})
 const cast=[];
 scene.traverse(o=>{
  if(!o.isSkinnedMesh)return;
  if(o.parent.userData.rig!=="KoK-22" || o.skeleton.bones.length!==22)throw Error("Unexpected actor "+o.name+" on "+o.parent.name);
  cast.push(o.parent.userData.assetId||o.parent.name)
 });
 return {cast,a:pos(a),b:pos(b),p:pos(actor()),who:d.active,door:d.doors.door,events:events.splice(0),world:{x:actor().x,z:actor().z},bus:{x:cars.busPosition.x,z:cars.busPosition.z,v:cars.busSpeed},foot:contacts.splice(0),jpg:skip?undefined:canvas.toDataURL("image/jpeg",.95).split(",")[1]};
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
  page.on("pageerror", (e) => console.log(e.stack?.slice(0, 540)));
  page.on("console", (msg) => {
    if (msg.type() === "error") console.log(msg.text().slice(0, 200));
  });
  await page.addInitScript((p) => (window.quality = p), process.env.PRESET || "Low");
  await page.goto("http://127.0.0.1:" + server.config.server.port + "/");
  await page.getByRole("link", { name: /New Game/ }).click();
  await page.getByRole("button", { name: /Start the day/ }).click({ timeout: 25000 });
  await page.waitForFunction(() => !!window.frame);
  await page.waitForTimeout(750);
  const frame = (shot, skip, goal) => page.evaluate((args) => window.frame(...args), [1 / fps, shot, skip, goal]);
  let s,
    i = 0;
  const log = [];
  for (let n = 0; n < 10; n++) s = await frame(null, true);
  const C = (eye, aim, fov = 48) => ({ eye, aim, fov });
  const shots = [];
  async function shot(name, secs, cam, goal) {
    const start = i;
    shots.push({ name, start });
    for (let n = 0; n < Math.round(secs * fps); n++) {
      const t = n / fps;
      const skip = (process.env.EXTERIORS && (i >= 56 && i < 162 || i >= 444 && i < 518)) || !!process.env.DRY || (scout && n % Math.round(fps / 2) !== 0);
      s = await frame(cam(t, s.p), skip, goal);
      if (s.jpg) writeFileSync(path + "/" + String(i).padStart(4, "0") + ".jpg", Buffer.from(s.jpg, "base64"));
      delete s.jpg;
      log.push(s);
      i++;
      if (goal && Math.hypot(s.p.x - goal[0], s.p.z - goal[1]) < 0.072) break;
    }
    console.log(
      name,
      start,
      i,
      s.who,
      [s.p.x, s.p.z, s.p.y].map((v) => v.toFixed(2)),
      log
        .slice(start)
        .flatMap((v) => v.foot.map((a) => a.grass))
        .join(","),
    );
    writeFileSync(path + "/log.json", JSON.stringify({ log, fps, shots }));
  }
  await shot("compound", 2.8, (t) => C([21 - 2 * t, 15 - 1.55 * t, 28 - 3.2 * t], [6.1, 2.25, 5.6], 38));
  await shot("friends", 2.3, (t) => C([6.82 - t * 0.42, 1.46, 8.12 - t * 0.39], [5.27, 1.11, 6.01], 62));

  await shot(
    "foot",
    2.2,
    (t, p) => C([4.62 + t * 0.35, 0.27, 5.28 + 0.96 * t], [6.24, 0.43, p.z + 0.08], 47),
    [6.25, 7.03],
  );
  await shot("out", 3.5, (t, p) => C([6.58 - 0.17 * t, 1.36, 10.67 + 0.95 * t], [6.25, 1.07, p.z], 46), [6.25, 9.76]);
  await shot("sun", 1.8, (t, p) => C([2.49 + t * 0.33, 1.2, 11.81], [p.x, 0.99, p.z], 42), [7.56, 11.22]);
  await shot("gate", 2.8, (t, p) => C([8.46, 0.65, 15.49 + 0.86 * t], [7.6, 0.87, p.z], 50), [7.6, 14.68]);
  await shot(
    "shoulder",
    2.6,
    (t, p) => C([p.x + 1.23, 1.86, p.z - 2.44], [p.x - 0.75, 1.02, p.z + 1.64], 59),
    [7.13, 18.16],
  );
  await shot("verge", 3.8, (t, p) => C([p.x - 4.32, 1.12, p.z + 1.68], [p.x, 1.01, p.z], 44), [5.75, 23.88]);
  await shot("street", 2.75, (t, p) => C([p.x + 2.06, 1.38, p.z + 3.47], [p.x, 0.97, p.z], 41), [4.93, 27.74]);
  await shot("streetWide", 2.3, (t, p) =>
    C([p.x - 6.75 - t * 2, 4.3 + 2.9 * t, p.z + 5 + t * 2], [p.x, 1.09, p.z], 49),
  );
  await page.keyboard.press("q");
  await shot("reggie", 3, (t, p) => C([6.88 - 0.19 * t, 1.42, 8.14], [p.x, 1.09, p.z], 62), [6.22, 7.4]);
  await shot("entry", 2.4, (t, p) => C([6.41 + t * 0.31, 1.31, 11.46 + 0.78 * t], [p.x, 1.04, p.z], 49), [6.25, 10.55]);
  await shot("end", 3.5, (t, p) => C([4.05, 1.22, 10.48 - 0.69 * t], [p.x, 1.02, p.z], 41), [7.57, 12.08]);
  await shot("onward", 2.4, (t, p) => C([9.37, 0.87, 16.37 + 1.12 * t], [7.54, 0.91, p.z], 46), [7.61, 15.17]);
  await shot(
    "lift",
    3.1,
    (t, p) => C([8.86 - t * 2.32, 1.45 + t * t * 1.32, 18.53 + t * 3.07], [7.11, 1.17, 14.71 - t * 1.15], 49),
    [7.16, 20.23],
  );
} finally {
  await browser?.close();
  await server.close();
}
