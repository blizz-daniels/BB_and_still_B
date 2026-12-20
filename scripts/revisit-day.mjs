// Repeated in-page teardown without reloading the browser or its IndexedDB.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.argv[2] ?? "test-results/revisit";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-precise-memory-info"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const failures = [], visits = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("console", (message) => {
    if (/too many active webgl|context lost/i.test(message.text())) failures.push(message.text());
  });
  await page.goto(process.env.KALA_URL ?? "http://127.0.0.1:4174/");
  const back = page.getByRole("link", { name: /Continue Game/ });
  for (let i = 0; i < 10; i++) {
    const start = Date.now();
    await (i ? back : page.getByRole("link", { name: /New Game/ })).click();
    if (!i) await page.getByRole("button", { name: /Start the day/ }).click();
    await page.waitForFunction(() => {
      const c = document.querySelector("canvas[data-stats]");
      return c && JSON.parse(c.dataset.stats).ticks > 12;
    });
    const loadMs = Date.now() - start;
    const canvas = page.locator("canvas[data-district=kalagun]");
    await canvas.focus();
    const actor = async () => JSON.parse(await canvas.getAttribute("data-pose")).id;
    const current = await actor();
    assert.equal(current, i % 2 ? "reggie" : "charles");
    await page.keyboard.press("q");
    await page.waitForFunction((id) => JSON.parse(document.querySelector("canvas").dataset.pose).id !== id, current);
    if (!i) await page.screenshot({path: out + "/desktop.jpg", quality: 88});
    await page.keyboard.press("Escape");
    const leave = page.getByRole("button", { name: /Save & exit/ });
    await leave.waitFor();
    const beginExit = Date.now();
    await leave.click();
    await back.waitFor();
    const exitMs = Date.now() - beginExit;
    assert.equal(await page.locator("canvas").count(), 0);
    const heapMiB = await page.evaluate(() => performance.memory.usedJSHeapSize / 1048576);
    visits.push({ loadMs, exitMs, heapMiB: +heapMiB.toFixed(2) });
    console.log(i + 1, visits.at(-1));
    writeFileSync(out + "/revisits.json", JSON.stringify(visits, null, 2));
  }
  assert.deepEqual(failures, []);
  console.log("PASS");
} finally {
  await browser.close();
}
