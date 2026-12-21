// Smoke test a cleanly extracted player with no interception of the game source or clock.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
const server = spawn(process.execPath, ["play.mjs"], { cwd: process.argv[2], stdio: ["ignore", "pipe", "inherit"] });
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Launcher quit early");
    }),
  ]);
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--enable-precise-memory-info"],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    const failures = [];
    page.on("pageerror", (e) => failures.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) failures.push(r.url());
    });
    page.on("request", (r) => {
      if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== "http://127.0.0.1:4174") failures.push(r.url());
    });
    await page.goto("http://127.0.0.1:4174/");
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.getByLabel("Graphics quality").selectOption("Potato");
    await page.getByRole("button", { name: "Apply settings" }).click();
    await page.getByRole("link", { name: /New Game/ }).click();
    await page.getByRole("button", { name: "Start the day" }).click();
    const timings = await page.evaluate(async () => {
      const c = document.querySelector("canvas"),
        t = [],
        w = [],
        m = [];
      for (let i = 0; i < 116; i++) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        if (i < 15) continue;
        t.push(performance.now());
        m.push(performance.memory.usedJSHeapSize / 1048576);
        if (c.width !== w.at(-1)?.[0]) w.push([c.width, c.height]);
      }
      const intervals = t
        .slice(1)
        .map((a, i) => a - t[i])
        .sort((a, b) => a - b);
      return {
        fps: 100000 / (t.at(-1) - t[0]),
        median: intervals[50],
        p95: intervals[94],
        sizes: w,
        heap: [Math.min(...m), Math.max(...m)],
        ticks: JSON.parse(c.dataset.stats).ticks,
      };
    });
    await page.keyboard.press("q");
    await page.waitForFunction(() => document.querySelector("canvas").dataset.pose.includes("reggie"));
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /Save & exit/ }).click();
    await page.getByRole("link", { name: /Continue Game/ }).click();
    await page.waitForFunction(() => document.querySelector("canvas")?.dataset.pose?.includes("reggie"));
    assert.deepEqual(failures, []);
    console.log(JSON.stringify({ timings, continued: "reggie", failures }));
  } finally {
    await browser.close();
  }
} finally {
  server.kill();
}
