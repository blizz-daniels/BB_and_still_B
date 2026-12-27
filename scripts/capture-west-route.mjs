// Run from the repo root. An optional new directory receives raw JPEG frames
// and a JSON trace. Without an output path, verify the input route only.
import { chromium } from "playwright";
import { build } from "vite";
import fs from "node:fs";
import path from "node:path";
const cabin = process.argv.includes("--cabin");
const dir = process.argv.slice(2).find((s) => !s.startsWith("--"));
const trafficOnly = !!dir && process.argv.includes("--traffic-only");
if (dir) fs.mkdirSync(dir);
const res = await build({
  configFile: false,
  publicDir: false,
  plugins: [
    {
      name: "west-route-capture",
      enforce: "pre",
      transform(s, id) {
        if (!id.endsWith("/explore/island.ts")) return;
        for (const target of [
          "    raf = requestAnimationFrame(frame);",
          "    present();",
        ])
          if (!s.includes(target))
            throw Error("Check capture hooks in island.ts");
        return s
          .replace(
            "    raf = requestAnimationFrame(frame);",
            "    raf = requestAnimationFrame(frame);window.refs={renderer,root,vehicles,current,foot,get yaw(){return yaw}};",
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
      entry: "scripts/west-route.mjs",
      formats: ["iife"],
      name: "WestCapture",
    },
  },
});
const browser = await chromium.launch({
  executablePath: process.env.WEST_CHROMIUM || undefined,
  args: [
    "--disable-dev-shm-usage",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 810 } });
  p.on("console", (m) => console.log(m.text()));
  p.on("pageerror", (e) => console.error(e.message));
  await p.route("**/*", async (r) => {
    const request = r.request();
    const url = new URL(request.url());
    if (url.origin !== "http://capture.invalid") return r.abort();
    if (
      request.method() === "POST" &&
      dir &&
      /^\/v\d{4}\.jpg$/.test(url.pathname)
    ) {
      fs.writeFileSync(
        path.join(dir, url.pathname.slice(1)),
        request.postDataBuffer(),
        { flag: "wx" },
      );
    }
    await r.fulfill({ contentType: "text/html", body: "<html></html>" });
  });
  await p.goto("http://capture.invalid/");
  await p.addScriptTag({ content: res[0].output.find((o) => o.isEntry).code });
  const data = await p.evaluate(
    ([draw, traffic, cabin]) => window.captureRoute(draw, traffic, cabin),
    [!!dir, trafficOnly, cabin],
  );
  const keys = cabin
    ? [
        "frame",
        "action",
        "door",
        "pelvis",
        "head",
        "handR",
        "handL",
        "footR",
        "footL",
        "latch",
      ]
    : [
        "frame",
        "x",
        "z",
        "y",
        "speed",
        "waypoint",
        "mode",
        "action",
        "hint",
        "front",
        "frontPrompt",
        "motion",
        "rear",
        "rearPrompt",
        "gesture",
        "items",
      ];
  const frames = data.map((row) =>
    Object.fromEntries(keys.map((key, i) => [key, row[i]])),
  );
  if (dir)
    fs.writeFileSync(path.join(dir, "trace.json"), JSON.stringify(frames), {
      flag: "wx",
    });
  if (cabin) {
    if (
      frames[88].action !== "Exit" ||
      frames.at(-1).action !== "Enter" ||
      ![39, 135].every((i) => frames[i].door > 1) ||
      ![90, 185].every((i) => frames[i].door === 0)
    )
      throw Error("Cabin sequence incomplete");
    const gap = ({ handR, latch }) =>
      Math.hypot(...handR.map((e, i) => e - latch[i]));
    if (gap(frames[25]) > 0.055 || gap(frames[159]) > 0.065)
      throw Error("Missed latch");
    console.log("West Island cabin passed");
  } else {
    for (const [key, values] of Object.entries({
      front: ["boarding", "seated", "leaving"],
      rear: ["boarding", "seated", "leaving"],
      gesture: ["handshake", "purchase", "carry"],
    })) {
      for (const value of values)
        if (!frames.some((f) => f[key] === value))
          throw Error("Missing " + key + " " + value);
    }
    if (
      !frames.some(
        (f) => f.speed > 5 && f.front === "seated" && f.rear === "seated",
      ) ||
      frames.at(-1).mode !== "foot" ||
      frames.at(-1).items !== "1"
    )
      throw Error("Route incomplete");
    console.log("West Island route passed");
  }
} finally {
  await browser.close();
}
