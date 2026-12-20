// Standalone review pass. All changes go through the menu, pointer and keyboard.
// Read the same pose and render samples as the on-screen map. Never write game state.
import { chromium } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
const out = process.argv[2] || "test-results/kalagun";
const onFoot = process.argv.includes("--on-foot");
const reverse = process.argv.includes("--reverse");
const width = Number(process.env.WIDTH || 800);
const url = process.env.KALA_URL || "http://127.0.0.1:4174/";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--enable-precise-memory-info"],
});
const viewport = { width, height: Math.round((width * 9) / 16) };
const context = await browser.newContext({
  viewport,
  recordVideo: process.env.VIDEO ? { dir: out, size: viewport } : undefined,
});
const errors = [],
  marks = [],
  logs = [];
const start = Date.now();
let page, canvas;
await context.addInitScript(() => {
  // Capture the final master bus, without changing what the browser plays.
  const connect = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (target, ...rest) {
    if (target === this.context.destination && this.context.createMediaStreamDestination && !window.recording) {
      const dest = this.context.createMediaStreamDestination();
      connect.call(this, dest);
      window.chunks = [];
      const recorder = new MediaRecorder(dest.stream, { mimeType: "audio/webm;codecs=opus" });
      window.recording = recorder;
      recorder.ondataavailable = (e) => window.chunks.push(e.data);
      recorder.start(500);
    }
    return connect.call(this, target, ...rest);
  };
  let last = 0;
  window.framesMeasured = [];
  function sample(now) {
    const c = document.querySelector("canvas[data-stats]");
    if (c && !document.querySelector("[role=dialog]")) {
      const stats = JSON.parse(c.dataset.stats);
      if (stats.ticks > 0 && last > 0 && last < now)
        window.framesMeasured.push([now - last, performance.memory.usedJSHeapSize, stats, JSON.parse(c.dataset.pose)]);
      last = now;
    } else last = 0;
    requestAnimationFrame(sample);
  }
  requestAnimationFrame(sample);
});
async function launch(fresh = false) {
  page = await context.newPage();
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.stack);
  });
  page.on("request", (r) => {
    if (r.url().startsWith("http") && new URL(r.url()).origin !== new URL(url).origin) errors.push(r.url());
  });
  canvas = page.locator("canvas");
  await page.goto(url);
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  if (fresh) await page.screenshot({ path: out + "/menu.jpg", quality: 90 });
  await page.getByRole("link", { name: fresh ? /New Game/ : /Continue Game/ }).click();
  await page.waitForSelector("canvas[data-pose]", { timeout: 30000 });
  const loaded = await page.evaluate(() => ({
    now: performance.now(),
    requests: performance.getEntriesByType("resource").map((e) => [e.name.split("/").pop(), e.duration, e.transferSize]),
  }));
  writeFileSync(out + "/startup-" + marks.length + ".json", JSON.stringify(loaded));
  if (fresh) {
    await snap("recap");
    await click("Start the day");
    const resources = await page.evaluate(() =>
      performance.getEntriesByType("resource").map((e) => [e.name.split("/").pop(), e.duration, e.transferSize]),
    );
    writeFileSync(out + "/loads.json", JSON.stringify(resources));
  }
  await canvas.focus();
  await wait(510);
}
const wait = (t) => page.waitForTimeout(t);
const click = async (name) => {
  console.log("click", name);
  await page
    .getByRole("button", { name: new RegExp(name) })
    .first()
    .click({ timeout: 12000 });
};
const key = async (k) => {
  const prior = k === "q" ? (await pos()).id : undefined;
  await page.keyboard.press(k);
  if (prior)
    await page.waitForFunction(
      (id) => JSON.parse(document.querySelector("canvas").dataset.pose).id !== id,
      prior,
      { timeout: 8000 },
    );
};
const pos = async () => JSON.parse(await canvas.getAttribute("data-pose"));
const text = async () => page.locator("body").innerText();
const stats = async () => JSON.parse(await canvas.getAttribute("data-stats"));
async function snap(name) {
  await wait(310);
  const pose = await pos();
  const mark = { name, ms: Date.now() - start, pose, stats: await stats(), text: await text() };
  console.log(name, mark.ms, pose.x.toFixed(2), pose.y.toFixed(2), pose.z.toFixed(2), pose.id);
  marks.push(mark);
  await page.screenshot({ path: out + "/" + name + ".jpg", quality: 89 });
  writeFileSync(out + "/marks.json", JSON.stringify(marks));
}
async function samples() {
  logs.push(...(await page.evaluate(() => window.framesMeasured)));
  writeFileSync(out + "/frames.json", JSON.stringify(logs));
  const bytes = await page.evaluate(async () => {
    if (!window.recording) return [];
    if (window.recording.state !== "inactive") {
      const stop = new Promise((resolve) => (window.recording.onstop = resolve));
      window.recording.stop();
      await stop;
    }
    const buffer = await new Blob(window.chunks).arrayBuffer();
    let binary = "";
    for (let i = 0; i < buffer.byteLength; i += 16384)
      binary += String.fromCharCode(...new Uint8Array(buffer.slice(i, i + 16384)));
    return btoa(binary);
  });
  if (bytes.length) writeFileSync(out + "/audio-" + marks.length + ".webm", Buffer.from(bytes, "base64"));
}
async function reopen() {
  await key("Escape");
  const exiting = Date.now();
  await click("Save & exit");
  await page.getByRole("link", { name: /Continue Game/ }).waitFor();
  console.log('Exit to Continue (ms)', Date.now() - exiting);
  const last = await page.evaluate(
    async () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open("bb-and-still-b", 1);
        req.onerror = reject;
        req.onsuccess = () => {
          const db = req.result,
            r = db.transaction("documents").objectStore("documents").get("kalagun-chapter-one-v1");
          r.onsuccess = () => {
            resolve(r.result.slots[0].current);
            db.close();
          };
          r.onerror = reject;
        };
      }),
  );
  assert.equal(last.entries.filter((e) => e.id === "payout").length, Number(last.delivery === "done"));
  for (const [id, initial] of [
    ["charles", 80000],
    ["reggie", 70000],
  ])
    assert.equal(
      last.people[id].cash,
      last.entries.filter((e) => e.actor === id).reduce((v, e) => v + e.amount, initial),
    );
  writeFileSync(out + "/slot-" + marks.length + ".json", JSON.stringify(last, null, 2));
  await samples();
  await page.close();
  await launch();
  const restored = await pos();
  assert.equal(restored.id, last.active);
  if (!last.bus.passenger)
    assert.ok(Math.hypot(restored.x - last.people[restored.id].x, restored.z - last.people[restored.id].z) < 0.25);
  assert.equal((await stats()).running, last.running);
}
async function walk(x, z, margin = 0.36) {
  await canvas.focus();
  for (let i = 0; i < 6; i++) {
    const p = await pos(),
      dx = x - p.x,
      dz = z - p.z,
      dist = Math.hypot(dx, dz);
    if (dist < margin) return;
    const yaw = Math.atan2(-dx, -dz),
      pixels = Math.round(Math.atan2(Math.sin(p.yaw - yaw), Math.cos(p.yaw - yaw)) / 0.006);
    await page.mouse.move(width * 0.5, width * 0.28);
    await page.mouse.down();
    await page.mouse.move(width * 0.5 + pixels, width * 0.28);
    await page.mouse.up();
    await page.evaluate(() => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(() => f(0)))));
    const sprint = dist > 4;
    if (sprint) await page.keyboard.down("Shift");
    await page.keyboard.down("w");
    try {
      await page.waitForFunction(
        ({ x, z, dx, dz, dist, t }) => {
          const p = JSON.parse(document.querySelector("canvas").dataset.pose);
          return ((x - p.x) * dx + (z - p.z) * dz) / dist < t;
        },
        { x, z, dx, dz, dist, t: sprint ? 0.45 : 0.17 },
        { timeout: Math.max(5200, dist * 2300) },
      );
    } catch {
      throw Error("Blocked going to " + x + " / " + z + " from " + JSON.stringify(await pos()));
    } finally {
      await page.keyboard.up("w");
      if (sprint) await page.keyboard.up("Shift");
    }
    await wait(130);
  }
  const p = await pos();
  assert.ok(Math.hypot(p.x - x, p.z - z) < margin + 0.12, "Walk target missed");
}
const h = (x, z, t = 0.32) =>
  walk(
    242 + Math.cos(0.139626) * (x - 6) + Math.sin(0.139626) * (z - 5.5),
    370 + Math.cos(0.139626) * (z - 5.5) - Math.sin(0.139626) * (x - 6),
    t,
  );
const door = async (name) => {
  if ((await text()).includes("Open " + name)) {
    await key("e");
    await page.waitForFunction((name) => document.body.innerText.includes("Close " + name), name, { timeout: 4500 });
    await wait(800);
  }
};
async function leave() {
  await h(6.26, 7.09);
  await door("flat");
  await h(6.26, 9.75);
  await h(7.56, 10.95);
  await snap((await pos()).id + "-gate");
  await door("gate");
  await h(7.58, 15.55, 0.48);
}
async function enter() {
  await h(6.25, 9.84);
  await h(6.25, 6.25);
}
async function reggie() {
  await key("q");
  await wait(750);
  assert.equal((await pos()).id, "reggie");
  await h(6.4, 7.96);
  await h(7.98, 7.97);
  await h(7.98, 5.66);
  await snap("stairs");
  await h(7.98, 2.49);
  await snap("landing");
  assert.ok((await pos()).y > 3.9);
  await h(7.98, 7.94);
  await snap("down");
  assert.ok((await pos()).y < 1.1);
  await leave();
  await walk(258, 430.55, 0.49);
  await snap("workshop");
  await door("workshop");
  await walk(258, 433.98, 0.4);
  await key("t");
  await snap("sodiq");
  await click(reverse ? "Put on account" : "Pay K17");
  if (!reverse) await click("Buy petrol");
  await click("Collect K17");
  await snap("trolley");
  await walk(258, 428, 0.45);
  await walk(244.94, 379.7, 0.46);
  await h(7.55, 10.55, 0.4);
  await h(4.9, 10.8, 0.39);
  await snap("bay");
  await key("e");
  await click("Place & connect");
  await key("e");
  if (!reverse) {
    await click("Fill tank");
    await click("Disconnect grid");
    await click("Start generator");
  } else {
    await click("Start generator");
    assert.match(await text(), /Tank empty/);
  }
  await snap("generator");
  await key("Escape");
  await enter();
  await h(4.23, 6.57);
  await snap("reggie-home");
}
async function charles() {
  if ((await pos()).id !== "charles") {
    await key("q");
    await wait(610);
  }
  await leave();
  await key("n");
  await snap("compound");
  await walk(228.94, 408.75, 0.48);
  await snap("grocer");
  await door("shop");
  await walk(228.78, 411.66, 0.38);
  await snap("counter");
  await key("t");
  await click("Rice, tomatoes");
  await snap("short");
  assert.match(await text(), /Cash is short/);
  if (!onFoot) {
    await click("Rice & beans");
    await key("t");
  } else {
    await click("Decline for now");
    await key("t");
  }
  await click("Accept delivery");
  await click("Pick up");
  await snap("order");
  await walk(229, 407, 0.45);
  if (onFoot) {
    await walk(244.93, 379.68, 0.46);
    await walk(254, 379.7, 0.6);
    await walk(255, 384.5, 0.6);
    await walk(279, 384.5, 0.6);
    await snap("crossing");
    await walk(301, 381, 0.6);
    await walk(317, 363, 0.6);
  } else {
    await walk(228, 400, 0.55);
    await snap("stop");
    await page.waitForFunction(
      () => {
        const a = JSON.parse(document.querySelector("canvas").dataset.stats);
        return !a.travel && a.waiting > 1;
      },
      {},
      { timeout: 240000 },
    );
    await key("f");
    await snap("board");
    await page.waitForFunction(
      () => JSON.parse(document.querySelector("canvas").dataset.stats).travel > 6,
      {},
      { timeout: 45000 },
    );
    await key("f");
    await snap("ride");
    await key("q");
    await wait(550);
    await snap("distant");
    assert.equal((await pos()).id, "reggie");
    await key("q");
    await wait(550);
    assert.equal((await pos()).id, "charles");
    await reopen();
    await snap("restored");
    assert.match(await text(), /₦50\b/);
    await page.waitForFunction(
      () => {
        const a = JSON.parse(document.querySelector("canvas").dataset.stats);
        return a.travel > 85 && a.waiting > 0;
      },
      {},
      { timeout: 130000 },
    );
    await key("f");
    await snap("exit");
  }
  await walk(316, 356, 0.58);
  await snap("dispatch");
  await key("t");
  await snap("bisi");
  await click("Hand over");
  await snap("paid");
  assert.match(await text(), onFoot ? /₦2,000/ : /₦1,250/);
  await key("t");
  await click("Hand over");
  await snap("duplicate");
  assert.match(await text(), onFoot ? /₦2,000/ : /₦1,250/);
  await walk(317, 363, 0.6);
  await walk(301, 381, 0.6);
  await walk(279, 384.5, 0.6);
  await walk(255, 384.5, 0.6);
  await walk(254, 379.7, 0.6);
  await walk(244.93, 379.68, 0.46);
  if (onFoot) {
    await walk(228.94, 408.75, 0.48);
    await walk(228.78, 411.66, 0.38);
    await key("t");
    await click("Rice, tomatoes");
    await snap("recovered");
    assert.match(await text(), /₦1,050/);
    await walk(229, 407, 0.45);
    await walk(244.93, 379.68, 0.46);
  }
  await h(7.55, 10.6, 0.4);
  await enter();
  await h(6.2, 5.22);
  await snap("charles-home");
}
async function inspect() {
  await h(6.26, 7.09);
  await door("flat");
  const cycles = [];
  for (let i = 0; i < 10; i++) {
    await h(6.26, 9.68, 0.4);
    await key("q");
    await wait(550);
    assert.equal((await pos()).id, "reggie");
    await key("q");
    await wait(550);
    assert.equal((await pos()).id, "charles");
    await h(6.26, 7.09, 0.4);
    const data = await stats();
    cycles.push({ ...data, heap: await page.evaluate(() => performance.memory.usedJSHeapSize) });
    console.log("cycle", i + 1, data.geometries, data.textures, data.bodies, data.actors, data.chunks.length);
    writeFileSync(out + "/cycles.json", JSON.stringify(cycles));
  }
  await leave();
  await walk(247.73, 380.97, 0.42);
  await snap("gate-car");
  await key("f");
  await wait(800);
  assert.match(await text(), /Park & exit/);
  await page.keyboard.down("w");
  await page.waitForFunction(()=>JSON.parse(document.querySelector("canvas").dataset.pose).z>384,{}, {timeout:12000});
  await page.keyboard.up("w");
  await page.keyboard.down("Space");
  await wait(2300);
  await page.keyboard.up("Space");
  await snap("drive");
  assert.ok((await pos()).z > 382.8);
  await key("f");
  await snap("park");
  assert.doesNotMatch(await text(), /Park & exit/);
  await reopen();
  await snap("park-reload");
  await key("j");
  await snap("condition");
  await key("Escape");
  await walk(244.89, 379.58, 0.52);
  await key("n");
  await snap("day");
  await key("Escape");
  for (let i = 0; i < 7; i++) await click("Wait one hour");
  await click("Resume");
  await snap("dusk");
  assert.ok((await stats()).daylight < 0.5);
  await key("Escape");
  await click("Disconnect grid");
  await click("Resume");
  await snap("outage");
  assert.equal((await stats()).lamp, false);
  await reopen();
  await snap("dark-reload");
  assert.equal((await stats()).lamp, false);
}

try {
  await launch(true);
  await snap("flat");
  if (process.argv.includes("--inspect")) await inspect();
  else {
    if (reverse) {
      await reggie();
      await charles();
    } else {
      await charles();
      await reggie();
    }
    await reopen();
    await snap("reunion");
    assert.match(await text(), /Compare notes/);
    await key("t");
    await snap("supper");
    if (reverse) await click("Skip scene");
    else {
      let lineNumber = 1;
      while ((await text()).includes("Next line")) {
        await wait(4950);
        await click("Next line");
        await snap("line-" + ++lineNumber);
      }
      await snap("answer");
      await wait(4850);
      await click("Finish supper");
    }
    await snap("complete");
    await reopen();
    await snap("continued");
    assert.match(await text(), /DAY ONE COMPLETE/);
    assert.doesNotMatch(await text(), /Compare notes/);
    await key("j");
    await snap("ledger");
    await key("Escape");
  }
  await samples();
  assert.deepEqual(errors, []);
  console.log("PASS");
} catch (e) {
  console.error(e);
  console.error(await text());
  process.exitCode = 1;
  if (await canvas.count()) {
    await snap("fail");
    await samples();
  }
} finally {
  await context.close();
  await browser.close();
}
