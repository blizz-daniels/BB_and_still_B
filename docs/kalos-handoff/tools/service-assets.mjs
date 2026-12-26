import { build } from 'vite';
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const entry = fileURLToPath(new URL('service-models.js', import.meta.url));
const result = await build({
  configFile: false,
  logLevel: 'error',
  build: { write: false, minify: false, lib: { entry, formats: ['iife'], name: 'Directory' } },
});
const script = [result].flat()[0].output.find((p) => p.type === 'chunk' && p.isEntry).code;
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
function save(n, image) {
  if (!image.startsWith('data:image/webp')) throw Error('Render failed');
  writeFileSync('src/gameplay/kalos/atlas/' + n + '.webp', Buffer.from(image.split(',')[1], 'base64'));
}
try {
  const tab = await browser.newPage();
  tab.on('pageerror', (e) => console.error(e));
  await tab.addScriptTag({ content: script });
  save('stations', await tab.evaluate(() => window.sheet()));
  await tab.goto(new URL('../../Kalagun.html', import.meta.url).href);
  const inset = await tab.evaluate(() => {
    W = 1320;
    L = 868;
    dpr = 1;
    panX = panY = turn = 0;
    zoom = 1;
    poster = flat = labels = walls = routes = false;
    draw();
    return {
      image: $('base').toDataURL('image/webp', 0.95),
      sites: responders.map(([id]) => {
        const b = B.find((o) => o.id === id);
        return [id, ...project(b.x, b.z, b.y + b.n * 3.15)];
      }),
    };
  });
  save('new-haven', inset.image);
  writeFileSync(
    'src/gameplay/kalos/atlas/haven-pins.json',
    JSON.stringify(Object.fromEntries(inset.sites.map(([id, x, z]) => [id, [x / 1320, z / 868]]))) + '\n',
  );
} finally {
  await browser.close();
}
