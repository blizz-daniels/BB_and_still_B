import { directory } from '../../../src/gameplay/kalos/atlas/services.ts';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const folder = resolve(process.argv[2] || 'build/atlas');
mkdirSync(folder, { recursive: true });
const base = resolve(folder, 'Kalos-Emergency-Services');
const read = (file, encoding = 'utf8') => readFileSync('src/gameplay/kalos/atlas/' + file, encoding);
const url = (file) => 'data:image/webp;base64,' + read(file + '.webp', 'base64');
const html = directory(
  read('services.html'),
  read('capital.html'),
  url('lagoon'),
  url('stations'),
  url('new-haven'),
);
writeFileSync(base + '.html', html);
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 1360, height: 768 } });
  page.on('pageerror', (e) => console.error(e));
  await page.goto(pathToFileURL(base + '.html').href);
  await page.waitForFunction(() => !!window.poster);
  writeFileSync(base + '.jpg', Buffer.from(await page.evaluate(() => window.poster()), 'base64'));
  for (const [width, height] of [
    [1360, 768],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => vw === innerWidth);
    if (process.env.INSPECT) await page.screenshot({ path: resolve(folder, width + '.png') });
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    for (let i = 0; i < 25; i++) {
      const { x, y, name } = await page.evaluate(
        (i) => ({ x: points[i].a * scale + dx, y: points[i].b * scale + dy, name: stations[i].name }),
        i,
      );
      await page.locator('canvas').click({ position: { x, y } });
      assert.equal(await page.locator('h1').textContent(), name);
      if (process.env.INSPECT && i === 15)
        await page.screenshot({ path: resolve(folder, width + 'card.png') });
      await page.click('#close');
    }
    await page.selectOption('#filter', 'watch');
    assert.equal(await page.locator('h1').textContent(), 'Owu Vigilante HQ');
    await page.click('#reset');
    console.log(width, 'all 25 pins passed');
  }
} finally {
  await browser.close();
}
