import { chromium } from 'playwright';
import { build } from 'vite';
import fs from 'node:fs';
const out = await build({
  configFile: false,
  logLevel: 'error',
  build: {
    write: false,
    lib: { entry: 'docs/kalos-handoff/tools/kalagun-overview.js', formats: ['iife'], name: 'Region' },
  },
});
let b = await chromium.launch();
try {
  let p = await b.newPage();
  p.on('pageerror', (e) => console.log(e.message));
  await p.goto('file://' + process.cwd() + '/docs/Kalagun.html');
  await p.addScriptTag({ content: out[0].output.find((o) => o.isEntry).code });
  let fonts = fs
    .readFileSync('src/gameplay/kalos/atlas/capital.html', 'utf8')
    .split('\n')
    .filter((l) => l.startsWith('@font-face'))
    .join('\n');
  await p.addStyleTag({ content: fonts });
  const jpeg = await p.evaluate(async () => {
    await Promise.all([document.fonts.load('700 16px Atlas'), document.fonts.load('700 30px Display')]);
    return renderTown(B, G);
  });
  fs.writeFileSync(process.argv[2] ?? 'Kalagun-Roads.jpg', Buffer.from(jpeg.split(',')[1], 'base64'));
} finally {
  await b.close();
}
