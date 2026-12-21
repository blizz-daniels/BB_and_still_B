// Smoke test a freshly extracted archive using its real launcher.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { join } from "node:path";
const server = spawn(process.execPath, ["play.mjs"], { cwd: process.argv[2], stdio: ["ignore", "pipe", "inherit"] });
const address = "http://127.0.0.1:4174";
const errors = [];
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("The player quit early");
    }),
  ]);
  const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    page.on("request", (r) => {
      if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== address) errors.push(r.url());
    });
    await page.goto(address);
    await page.getByRole("link", { name: /Free Drive/ }).click();
    for (const [id, actor] of [
      ["fleet-06-coupe", "reggie"],
      ["fleet-04-suv", "charles"],
      ["fleet-10-motorcycle", "reggie"],
    ]) {
      const vehicles = page.getByRole("combobox", { name: "Vehicle" });
      await vehicles.selectOption(id);
      await page.getByRole("combobox", { name: "Driver" }).selectOption(actor);
      await page.getByRole("button", { name: /Take the wheel/ }).click();
      await page.locator(".drive-speed").waitFor({ timeout: 40000 });
      await page.getByLabel("Driving gameplay").focus();
      await page.keyboard.down("w");
      await page.waitForFunction(() => Number(document.querySelector(".drive-speed strong")?.textContent) > 10, null, {
        timeout: 30000,
      });
      await page.keyboard.up("w");
      await page.keyboard.press("c");
      await page.getByRole("button", { name: /Front/ }).waitFor();
      await page.screenshot({ path: join(process.argv[3], id + ".jpg") });
      console.log(
        id,
        await page.locator(".drive-locator strong").textContent(),
        await page.locator(".drive-speed strong").textContent(),
        "km/h",
      );
      await page.keyboard.press("Escape");
      await vehicles.waitFor();
    }
    const keys = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("kala:drive")));
    assert.equal(keys.length, 3);
    assert.deepEqual(errors, []);
    console.log("No page errors, missing resources or external requests.");
  } finally {
    await browser.close();
  }
} finally {
  server.kill();
}
