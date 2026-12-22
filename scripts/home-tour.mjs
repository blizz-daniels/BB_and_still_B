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
 d.minute=932;
 const runtime = createDistrictRuntime(`,
          )
          .replace(
            "if (cart) movement.jump = false;",
            `
 if(window.goal){
   const goal=atHome(...window.goal),f=Math.min(6,1.7/Math.max(.01,distance(goal,p)));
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
 let tick=100;const contacts=[];
 const stepSound=sound.footstep.bind(sound);
 sound.footstep=(contact,grass)=>{contacts.push({...contact,grass});return stepSound(contact,grass)};
 window.frame=(dt,shot,skip,goal)=>{
 window.shot=shot;window.skip=skip;window.goal=goal;tick+=1000*dt;render(tick);
 const pos=p=>({...local(home,p),y:p.y})
 return {a:pos(a),b:pos(b),p:pos(actor()),who:d.active,door:d.doors.door,foot:contacts.splice(0),jpg:skip?undefined:canvas.toDataURL("image/jpeg",.95).split(",")[1]};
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
  const frame = (shot, skip, goal) => page.evaluate((args) => window.frame(...args), [1 / fps, shot, skip, goal]);
  let s,
    i = 0;
  const log = [];
  for (let n = 0; n < 10; n++) s = await frame(null, true);
  const cam = (eye, aim, fov) => ({ eye, aim, fov });
  const bedroom = (t) => cam([0.72 + t * 0.45, 2.11, 3.05], [2.69, 0.87, 1.51], 68);
  const lounge = (t) => cam([6.88, 1.76, 7.79 - t * 0.46], [2.47, 1.03, 6.34], 57);
  const pantry = (t) => cam([9.85 + t * 0.27, 1.87, 3.18], [10.76, 1.09, 1.38], 64);
  const front = (t) => cam([5.2 + t * 0.41, 1.62, 8.18], [5.04, 1.04, 5.34], 62);
  const wide = (t) => cam([20 - t * 1.38, 13 - t * 0.94, 25 - t * 1.47], [6, 2.4, 5], 39);
  const yard = (t) => cam([7.58 - t * 0.34, 1.49, 12.12], [6.1, 1.15, 8.5], 52);
  const entry = (t) => cam([3.48 + t * 0.4, 1.77, 4.08], [6.1, 1.1, 7.48], 60);
  const turn = (t, p) => cam([4.65, 1.48, 5.3], [Math.max(6, p.x), 1.1, 7.32], 60);
  const climb = (t, p) => cam([7.96, 5.03, 0.58], [7.95, Math.max(1.45, p.y + 0.05), Math.max(p.z, 2.68)], 55);
  const follow = (t, p) =>
    p.z > 5.8
      ? cam([4.03, 1.4, 5.08], [7.95, p.y + 0.17, p.z], 52)
      : cam([8.03, p.y + 2.35, p.z + 2.77], [7.98, p.y + 0.18, p.z - 0.35], 59);
  const deck = (t, p) => cam([3.16 + t * 0.21, 4.92, 5.7], [6.76, 4.03, 2.56], 54);
  const finale = (t) => cam([5.76 + t * 0.76, 4.48 + t * 1.35, 5.74 + t * 1.97], [6, 4, 3.61], 50);
  async function take(sec, shot, goal) {
    let start = i,
      limit = Math.round(sec * fps);
    for (let n = 0; n < limit; n++) {
      const t = n / fps;
      s = await frame(shot(t, s.p), !!process.env.DRY || (scout && i % Math.round(fps / 2) !== 0), goal);
      if (s.jpg) writeFileSync(path + "/" + String(i).padStart(4, "0") + ".jpg", Buffer.from(s.jpg, "base64"));
      delete s.jpg;
      log.push(s);
      i++;
      if (goal && Math.hypot(goal[0] - s.p.x, goal[1] - s.p.z) < 0.085) break;
    }
    console.log(
      start,
      i,
      shot.name,
      s.who,
      goal || "-",
      Object.values(s.p)
        .map((x) => x.toFixed(2))
        .join(" "),
      s.door,
    );
  }
  await take(2.5, wide);
  await take(2.2, front);
  await take(2.18, bedroom);
  await take(2.08, pantry);
  await take(1.8, lounge);
  await take(4, yard, [6.24, 10.31]);
  await take(0.48, (t) => yard(3 + t));
  await take(5, entry, [6.24, 5.25]);
  await take(0.78, front);
  await page.keyboard.press("q");
  await take(3.6, entry, [6.24, 7.94]);
  await take(2.5, turn, [7.98, 7.96]);
  await take(8, climb, [7.98, 2.12]);
  await take(2.4, deck, [5.27, 2.05]);
  await take(1.6, deck, [5.1, 3.4]);
  await page.keyboard.press("q");
  await take(3, entry, [6.25, 7.94]);
  await take(2.5, turn, [7.98, 7.96]);
  await take(8, follow, [7.98, 2.25]);
  await take(2.3, deck, [6.54, 1.99]);
  await take(1.6, deck, [6.54, 3.36]);
  await take(3.4, finale);
  console.log(s.a, s.b);
  writeFileSync(path + "/log.json", JSON.stringify({ fps, log }));
  if (s.a.y < 3.8 || s.b.y < 3.8) throw Error("Missed upper landing");
} finally {
  await browser?.close();
  await server.close();
}
