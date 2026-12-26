// Run on the exported HTML. Both branches are offline and use a touch viewport.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
const file = pathToFileURL(process.argv[2] ?? 'Financial-District-to-The-Estates.html').href;
const express = process.argv.includes('--express');
const pause = express ? 355 : 244;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  for (const blocked of [true, false]) {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
      offline: true,
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push(r.url());
    });
    if (blocked)
      await page.addInitScript(() => {
        const context = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type === 'webgl2' ? null : context.call(this, type, ...args);
        };
      });
    await page.goto(file);
    const world = page.locator('#world'),
      camera = page.locator('#camera');
    await page.waitForSelector('#loading[hidden]', { state: 'attached', timeout: 60000 });
    assert.equal(await camera.inputValue(), 'film');
    assert.equal(await world.getAttribute('data-renderer'), blocked ? 'software' : 'webgl');
    assert.equal(await page.locator('#stops button').count(), express ? 20 : 18);
    await page.waitForFunction(() => +document.querySelector('#world').dataset.seconds > 0.1);
    if (express) {
      await page.click('#skipCity');
      await page.waitForFunction(() => document.querySelector('#place').textContent === 'Eastern Ring');
    }
    await page.evaluate((pause) => {
      document.querySelector('#play').click();
      const seek = document.querySelector('#seek');
      seek.value = pause;
      seek.oninput();
    }, pause);
    await page.waitForFunction((pause) => +document.querySelector('#world').dataset.seconds === pause, pause);
    if (!blocked) {
      await world.evaluate((c) => c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
      await page.waitForSelector('#world[data-renderer=software]');
    }
    await page.waitForFunction(() => document.querySelector('#world').height > 300);
    assert.equal(await world.getAttribute('data-seconds'), String(pause));
    assert.equal(await camera.inputValue(), 'film');
    assert.equal(await page.locator('#place').innerText(), express ? 'Toll barrier' : 'Residents’ gate');
    const pixelChecks = new Set();
    for (const opt of ['film', 'chase', 'high', 'bonnet']) {
      if (opt === 'high') await page.setViewportSize({ width: 844, height: 390 });
      await camera.selectOption(opt);
      const hash = await world.evaluate(async (c) => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const pixels = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let h = 1;
        for (let i = 0; i < pixels.length; i += 128) h = (Math.imul(h, 31) + pixels[i]) >>> 0;
        return h;
      });
      pixelChecks.add(hash);
    }
    assert.equal(pixelChecks.size, 4);
    assert.equal(await world.evaluate((c) => c.width > c.height), true);
    await page.locator('#mini').click();
    assert.equal(await camera.inputValue(), 'route');
    await page.locator('#mini').click();
    assert.equal(await camera.inputValue(), 'bonnet');
    if (!blocked) {
      await camera.selectOption('light3d');
      await page.waitForSelector('#world[data-renderer=webgl]');
      assert.equal(await camera.inputValue(), 'bonnet');
      await camera.selectOption('light3d');
      await page.waitForSelector('#world[data-renderer=software]');
    }
    await page.locator('#stops button').last().click();
    await page.waitForFunction(
      (name) => document.querySelector('#place').textContent === name,
      express ? '12 Road 8' : 'Lake Club',
    );
    await page.evaluate(() => {
      let e = document.querySelector('#seek');
      e.value = +e.max - 0.6;
      e.oninput();
    });
    await page.waitForSelector('#finish');
    await page.locator('#replay').click();
    await page.waitForFunction(() => +document.querySelector('#world').dataset.seconds < 5);
    assert.equal(await world.isVisible(), true);
    assert.deepEqual(errors, []);
    console.log(blocked ? 'WebGL blocked at launch' : 'WebGL context lost and retried', 'passed');
    await page.close();
  }
} finally {
  await browser.close();
}
