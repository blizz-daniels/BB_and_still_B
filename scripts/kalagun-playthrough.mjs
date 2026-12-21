// This replay uses only browser input. Observations are read from the original
// canvas telemetry. There are no camera, time-of-day, inventory or pose writes.
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
export async function playthrough(page, out) {
  const canvas = page.locator("canvas"),
    keyboard = page.keyboard;
  const fps = Number(process.env.FPS || 15);
  const trial = !!process.env.TRIAL;
  const w = page.viewportSize().width;
  const pose = async () => JSON.parse(await canvas.getAttribute("data-pose"));
  const hud = () => page.locator("body").innerText();
  let index = 0,
    record = true;
  const marks = [];
  async function tick(count = 1) {
    for (let i = 0; i < count; i++) {
      const snap = record && !trial && index >= Number(process.env.FROM || 0);
      await page.evaluate(([fps, draw]) => window.review(null, 1 / fps, false, false, draw), [fps, snap]);
      if (snap)
        await page.screenshot({ type: "jpeg", quality: 94, path: out + "/" + String(index).padStart(5, "0") + ".jpg" });
      if (record) index++;
    }
  }
  async function mark(name) {
    const p = await pose();
    const text = await hud();
    console.log(
      name,
      index,
      Math.round(p.x * 10) / 10,
      Math.round(p.z * 10) / 10,
      p.id,
      text.slice(-85).replaceAll("\n", " "),
    );
    marks.push({ index, name, text, pose: p });
    writeFileSync(out + "/marks.json", JSON.stringify(marks, null, 2));
  }
  async function press(k, frames = 2) {
    await canvas.focus();
    await keyboard.press(k);
    await tick(frames);
  }
  async function click(name) {
    await page
      .getByRole("button", { name: new RegExp(name) })
      .first()
      .click({ timeout: 5000 });
    await tick(3);
  }
  async function walk(x, z, margin = 0.38) {
    await canvas.focus();
    for (let attempt = 0; attempt < 5; attempt++) {
      const p = await pose(),
        dx = x - p.x,
        dz = z - p.z,
        dist = Math.hypot(dx, dz);
      if (dist < margin) return;
      const yaw = Math.atan2(-dx, -dz);
      const pixels = Math.round(Math.atan2(Math.sin(p.yaw - yaw), Math.cos(p.yaw - yaw)) / 0.006);
      await page.mouse.move(w * 0.5, w * 0.28);
      await page.mouse.down();
      const steps = attempt ? 1 : Math.min(7, Math.ceil(Math.abs(pixels) / 40) + 1);
      for (let i = 1; i <= steps; i++) {
        await page.mouse.move(w * 0.5 + (pixels * i) / steps, w * 0.28);
        await tick();
      }
      await page.mouse.up();
      const fast = dist > 4;
      if (fast) await keyboard.down("Shift");
      await keyboard.down("w");
      for (let i = 0; i < (dist / (fast ? 5 : 2.55) + 1.2) * fps; i++) {
        await tick();
        const q = await pose();
        if (((x - q.x) * dx + (z - q.z) * dz) / dist < (fast ? 0.5 : 0.18)) break;
      }
      await keyboard.up("w");
      if (fast) await keyboard.up("Shift");
      await tick(3);
    }
    throw Error("Walk blocked " + x + " " + z + " from " + JSON.stringify(await pose()));
  }
  const h = (x, z) =>
    walk(
      242 + Math.cos(0.139626) * (x - 6) + Math.sin(0.139626) * (z - 5.5),
      370 + Math.cos(0.139626) * (z - 5.5) - Math.sin(0.139626) * (x - 6),
    );
  await canvas.focus();
  await tick(10);
  await mark("flat");
  await press("q", 14);
  await mark("reggie");
  await press("q", 7);
  await h(6.26, 7.09);
  await press("e", 12);
  await h(6.26, 9.75);
  await h(7.56, 10.95);
  await mark("gate");
  await press("e", 13);
  await h(7.58, 15.55);
  await mark("road");
  await walk(228.94, 408.75, 0.49);
  await mark("store");
  await press("e", 14);
  await walk(228.78, 411.66);
  await mark("counter");
  await press("t", 16);
  await mark("menu");
  await click("Rice & beans");
  await tick(12);
  await press("t", 7);
  await click("Accept delivery");
  await mark("courier");
  await tick(10);
  await click("Pick up");
  await tick(12);
  await walk(229, 407, 0.46);
  await walk(231.35, 401.65, 0.42);
  await mark("queue");
  await press("t", 20);
  await mark("hello");
  await press("t", 15);
  await mark("friend");
  assert.match(await hud(), /Good to see you again/);
  await walk(228, 400, 0.56);
  await mark("stop");
  const stats = async () => JSON.parse(await canvas.getAttribute("data-stats"));
  record = false;
  for (let i = 0; i < fps * 75; i += 3) {
    const a = await stats();
    if (a.travel === 0 && a.waiting > 0.8) break;
    await tick(3);
  }
  record = true;
  await tick(10);
  await press("f", 11);
  await mark("board");
  record = false;
  for (let i = 0; i < fps * 14; i += 2) {
    if ((await stats()).travel > 1) break;
    await tick(2);
  }
  record = true;
  await tick(22);
  await press("f", 32);
  await mark("ride");
  assert.ok((await stats()).travel > 6);
  record = false;
  for (let i = 0; i < fps * 15; i += 2) {
    if ((await stats()).travel > 83) break;
    await tick(2);
  }
  record = true;
  await tick(51);
  await press("f", 9);
  await mark("exit");
  await walk(316, 356, 0.58);
  await mark("dispatch");
  await press("t", 20);
  await click("Hand over");
  await tick(26);
  await mark("paid");
  assert.match(await hud(), /₦1,250/);
  await press("Escape", 1);
  await page.getByRole("button", { name: /Save & exit/ }).click();
  await page.getByRole("link", { name: /Continue Game/ }).click();
  await page.waitForFunction(() => document.querySelector("canvas")?.dataset.pose?.includes("charles"));
  const state = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const op = indexedDB.open("bb-and-still-b", 1);
        op.onerror = reject;
        op.onsuccess = () => {
          const db = op.result;
          const r = db.transaction("documents").objectStore("documents").get("kalagun-chapter-one-v1");
          r.onsuccess = () => {
            resolve(r.result.slots[0].current);
            db.close();
          };
          r.onerror = reject;
        };
      }),
  );
  assert.ok(Object.keys(state.greetings).length >= 1);
  assert.equal(state.delivery, "done");
  console.log("Save resumed", state.greetings);
  if (!process.env.FULL_DAY) return;
  record = false;
  await tick(6);
  await walk(317, 363, 0.6);
  await walk(301, 381, 0.6);
  await walk(279, 384.5, 0.6);
  await walk(255, 384.5, 0.6);
  await walk(254, 379.7, 0.6);
  await walk(244.93, 379.68, 0.46);
  await h(7.55, 10.6);
  await h(6.25, 9.84);
  await h(6.25, 6.25);
  await h(6.2, 5.22);
  await mark("Charles home");
  await press("q", 10);
  await h(6.4, 7.96);
  await h(7.98, 7.97);
  await h(7.98, 5.66);
  await h(7.98, 2.49);
  assert.ok((await pose()).y > 3.9);
  await mark("landing");
  await h(7.98, 7.94);
  assert.ok((await pose()).y < 1.1);
  await h(6.26, 7.09);
  await h(6.26, 9.75);
  await h(7.56, 10.95);
  await h(7.58, 15.55);
  await walk(258, 430.55, 0.49);
  await mark("workshop");
  await press("e", 13);
  await walk(258, 433.98, 0.4);
  await press("t", 4);
  await click("Pay K17");
  await click("Buy petrol");
  await click("Collect K17");
  await mark("trolley");
  await walk(258, 428, 0.45);
  await walk(244.94, 379.7, 0.46);
  await h(7.55, 10.55);
  await h(4.9, 10.8);
  await press("e");
  await click("Place & connect");
  await press("e");
  await click("Fill tank");
  await click("Disconnect grid");
  await click("Start generator");
  await mark("power");
  await keyboard.press("Escape");
  await tick(3);
  await h(6.25, 9.84);
  await h(6.25, 6.25);
  await h(4.23, 6.57);
  await mark("reunion");
  await press("t", 5);
  await click("Skip scene");
  await tick(6);
  await mark("supper");
  assert.match(await hud(), /DAY ONE COMPLETE/);
  await press("j");
  await mark("ledger");
  await page.evaluate(() => window.review(null, 0.05, false, false, true));
  await page.screenshot({ path: out + "/ledger.jpg", quality: 92 });
  console.log("FULL DAY PASS");
}
