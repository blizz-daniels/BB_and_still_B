import { chromium } from "playwright";
import { build } from "vite";
import fs from "fs";
const out = process.env.WEST_FRAMES;
if (out) fs.mkdirSync(out, { recursive: true });
const res = await build({
  configFile: false,
  plugins: [
    {
      name: "capture",
      enforce: "pre",
      transform(s, id) {
        if (id.endsWith("/explore/island.ts"))
          return (
            process.env.REGGIE
              ? s.replace(
                  'createLead("charles", defaultWardrobe.charles)',
                  'createLead("reggie", defaultWardrobe.reggie)',
                )
              : s
          )
            .replace(
              "    raf = requestAnimationFrame(frame);",
              "    raf = requestAnimationFrame(frame);window.refs={cam,world,exterior,renderer,balance,impactActor,root,current,foot,setYaw(y){yaw=y},vehicles,physics,leave,hotel,life,boarding,get yaw(){return yaw}};",
            )
            .replace(
              "    renderer.render(world, cam);",
              "    if(window.capture)renderer.render(world, cam);",
            )
            .replace(
              "    present();",
              "    if(window.capture){window.camera?.(cam);present();}",
            );
      },
    },
  ],
  logLevel: "error",
  build: {
    write: false,
    minify: false,
    lib: {
      entry: "scripts/west-citizens.mjs",
      formats: ["iife"],
      name: "Capture",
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
  let p = await b.newPage({
    isMobile: !!process.env.TOUCH,
    hasTouch: !!process.env.TOUCH,
    viewport: { width: 960, height: 540 },
  });
  p.on("pageerror", (e) => console.error(e.message));
  p.on("console", (m) => {
    console.log(m.text().slice(0, 1650));
    if (m.text().includes("Shader Error")) b.close();
  });
  await p.route("http://local/**", async (r) => {
    if (out && r.request().method() === "POST") {
      const name = new URL(r.request().url()).pathname.split("/").pop();
      if (!/^[a-z]+-[0-9]+[.]jpg$/.test(name)) throw Error("Invalid frame");
      fs.writeFileSync(out + "/" + name, r.request().postDataBuffer());
    }
    await r.fulfill({ contentType: "text/html", body: "<html></html>" });
  });
  await p.goto("http://local/");
  await p.addScriptTag({ content: res[0].output.find((o) => o.isEntry).code });
  const [mode = "suite", width = "640", ...indices] = process.argv.slice(2);
  if (indices.length > 0 && !out)
    throw Error("Set WEST_FRAMES to a local frame directory");
  await p.evaluate((args) => window.start(...args), [mode, width, ...indices]);
} finally {
  await b.close();
}
