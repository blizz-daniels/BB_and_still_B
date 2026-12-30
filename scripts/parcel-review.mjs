// Real game renderer, deterministic scripted controls and clearly staged review angles.
import { chromium } from "playwright";
import { build } from "vite";
import fs from "node:fs";
import path from "node:path";
const dir = path.resolve(process.argv[2]);
fs.mkdirSync(dir, { recursive: true });
const result = await build({
  configFile: false,
  plugins: [
    {
      name: "parcel-review",
      enforce: "pre",
      transform(s, id) {
        if (!id.endsWith("/explore/island.ts")) return;
        return s
          .replace(
            "    raf = requestAnimationFrame(frame);",
            "    raf = requestAnimationFrame(frame);window.refs={cam,world,renderer,foot,leave,physics,places,vehicles,life,root,setYaw(y){yaw=y},get current(){return current}};",
          )
          .replace(
            "    renderer.render(world, cam);",
            "    if(window.capture)renderer.render(world,cam);",
          )
          .replace(
            "    present();",
            "    if(window.capture){window.reviewCamera?.(cam);present();}",
          );
      },
    },
  ],
  logLevel: "error",
  build: {
    write: false,
    minify: false,
    lib: {
      entry: process.env.INFILL === "1" ? "scripts/infill-review-fixture.mjs" : "scripts/parcel-review-fixture.mjs",
      formats: ["iife"],
      name: "ParcelReview",
    },
  },
});
const browser = await chromium.launch({
  executablePath: process.env.WEST_CHROMIUM || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const touch = process.env.TOUCH === "1";
  const page = await browser.newPage({
    viewport: touch ? { width: 820, height: 460 } : { width: 960, height: 540 },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  page.on("console", (m) => console.log(m.text().slice(0, 450)));
  await page.route("http://local/**", async (r) => {
    if (r.request().method() === "POST") {
      const name = path.basename(new URL(r.request().url()).pathname);
      if (!/^[a-z0-9-]+\.jpg$/.test(name)) throw Error(name);
      fs.writeFileSync(path.join(dir, name), r.request().postDataBuffer());
    }
    await r.fulfill({
      contentType: "text/html",
      body: '<html><body style="margin:0;background:#111"></body></html>',
    });
  });
  await page.goto("http://local/");
  await page.addScriptTag({
    content: result[0].output.find((o) => o.isEntry).code,
  });
  const data = await page.evaluate(async (opts) => window.startReview(opts), {
    touch,
    film: process.env.FILM === "1",
    before: process.env.BEFORE === "1",
    detailOnly: process.env.DETAIL || "",
  });
  fs.writeFileSync(
    path.join(dir, "trace.json"),
    JSON.stringify({ errors, ...data }, null, 2),
  );
  if (errors.length) throw Error(errors.join("; "));
  console.log("review", data);
} finally {
  await browser.close();
}
