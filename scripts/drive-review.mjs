// Feed the same analogue controls as traffic to an unmodified Rapier simulation.
// This hook only exists in the development server response during a recording.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const path = process.argv[2] ?? "test-results/drive",
  step = +(process.env.INTERVAL ?? 30),
  width = +(process.env.WIDTH ?? 960),
  frames = +(process.env.FRAMES ?? 913);
mkdirSync(path, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-precise-memory-info"],
});
const page = await browser.newPage({ viewport: { width, height: Math.round((width * 9) / 16) } });
await page.routeWebSocket("**/*", () => {});
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning") console.log(m.text().slice(0, 500));
});
page.on("pageerror", (e) => console.log(e.stack?.slice(0, 600)));
await page.route("**/src/gameplay/vehicles/drive-runtime.ts*", async (route) => {
  const response = await route.fetch();
  const body = (await response.text())
    .replace(
      "const rt = createDistrictRuntime(",
      "options.preset='" + (process.env.PRESET || "Low") + "';const rt = createDistrictRuntime(",
    )
    .replace(
      "renderer.setAnimationLoop(render);",
      `
 window.take=(frame,draw,shot,speed,stop)=>{
 if(frame===0){for(let n=0;n<12;n++)advance(.05,{forward:0,strafe:0,brake:true},false)}
 if(view!==shot)changeView(shot);
 const command=follow(motor,speed,1,.99);
 if(frame<20||stop){command.brake=true;command.forward=0}
 advance(.05,command,draw);
 const p=body.translation();
 return {x:p.x,y:p.y,z:p.z,v:h.speed*3.6,turn:command.strafe,th:h.throttle,gear:h.gear,rpm:h.rpm,roll:h.roll,pitch:h.pitch,hit:h.impact,shock:h.shock,brake:h.braking,shift:h.shifting,slip:Math.max(...h.wheels.map(w=>w.slip)),surface:h.wheels.map(w=>w.surface),health:conditionScore(wear.condition),ms:h.ms,shot,distance:boom};
 };
 `,
    );
  await route.fulfill({ response, body });
});
try {
  await page.goto((process.env.URL || "http://127.0.0.1:5186/") + "#drive");
  await page.getByRole("button", { name: /Take the wheel/ }).click();
  await page.waitForFunction(() => window.take !== undefined, null, { timeout: 20000 });
  const trace = [];
  let start = Date.now();
  for (let i = 0; i < frames; i++) {
    const shot =
      i < 36
        ? 1
        : i < 88
          ? 0
          : i < 117
            ? 3
            : i < 181
              ? 0
              : i < 224
                ? 4
                : i < 348
                  ? 0
                  : i < 409
                    ? 1
                    : i < 468
                      ? 0
                      : i < 532
                        ? 2
                        : i < 563
                          ? 4
                          : i < 747
                            ? 0
                            : i < 835
                              ? 4
                              : 0;
    const grab = i % step === 0;
    const state = await page.evaluate((a) => window.take(...a), [i, grab, shot, 19.8, i > 846]);
    trace.push(state);
    if (i % 20 === 0)
      console.log(
        i,
        ...["x", "y", "z", "v", "turn", "health", "distance"].map((k) => state[k].toFixed(2)),
        (Date.now() - start) / 1000,
      );
    if (grab) {
      await page.screenshot({
        path: path + "/" + String(i).padStart(4, "0") + ".jpg",
        type: "jpeg",
        quality: 94,
        timeout: 16000,
      });
    }
    if (i % 40 === 0) writeFileSync(path + "/trace.json", JSON.stringify(trace));
  }
  writeFileSync(path + "/trace.json", JSON.stringify(trace));
} finally {
  await browser.close();
}
