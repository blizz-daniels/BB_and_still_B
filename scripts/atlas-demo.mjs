import { createServer } from "vite";
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
const path = process.argv[2] || "test-results/map";
mkdirSync(path, { recursive: true });
const server = await createServer({ server: { port: 5299, hmr: false }, cacheDir: ".vite-cache/demo" });
await server.listen();
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-dev-shm-usage"],
});
const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
p.on("pageerror", (e) => console.log("ERR", e.message));
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 175));
});
const steps = [];
async function snap(name) {
  await p.waitForTimeout(500);
  await p.screenshot({ path: path + "/" + name + ".png" });
}
async function tap(t, name) {
  const b = Array.isArray(t) ? t : await t.boundingBox(),
    [x, y] = Array.isArray(b) ? b : [b.x + b.width * 0.5, b.y + b.height * 0.5];
  console.log(name, x, y);
  steps.push({ x, y, name });
  await p.mouse.click(x, y);
  await snap(name);
}
try {
  await p.goto("http://localhost:5299");
  await p.getByRole("link", { name: /New Game/ }).click();
  await p.getByRole("button", { name: /Start the day/ }).click();
  await p.locator("canvas[data-pose]").waitFor();
  await p.waitForTimeout(1600);
  await snap("hud");
  await tap(p.locator(".k-mini"), "open");
  const frame = p.frames()[1];
  await frame.waitForSelector("#go", { timeout: 5000 });
  await snap("open");
  console.log(
    await frame.evaluate(() => ({
      pins: pins.map(([b, l, t, r, d]) => [b.id, (l + r) / 2, (t + d) / 2]),
      pt: project(244.53, 378.8),
      main: main.getBoundingClientRect().toJSON(),
      tags: [...document.querySelectorAll("#list button")].slice(0, 8).map((i) => [i.dataset.code, i.innerText]),
    })),
  );
  await tap(
    await frame.evaluate(() => {
      const r = main.getBoundingClientRect(),
        [x, y] = project(244.53, 378.8);
      return [x + r.x, y + r.y];
    }),
    "first",
  );
  await tap(frame.locator("#list [data-code=shop]"), "second");
  await tap(frame.locator("#list [data-code=works]"), "third");
  await tap(frame.locator("#go"), "resume");
  writeFileSync(path + "/taps.json", JSON.stringify(steps));
  await snap("end");
} finally {
  await browser.close();
  await server.close();
}
