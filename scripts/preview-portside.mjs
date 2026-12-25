// Rebuild the self-contained file with the same renderer and timeline as the game.
import { build } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';
const base = 'src/gameplay/kalos/portside/';
const result = await build({
  configFile: false,
  publicDir: false,
  build: {
    target: 'es2022',
    write: false,
    minify: true,
    lib: { entry: base + 'standalone.ts', name: 'PortsideDrive', formats: ['iife'] },
  },
});
const out = Array.isArray(result) ? result[0] : result;
const chunks = out.output.filter((x) => x.type === 'chunk');
if (chunks.length !== 1) throw Error('Expected one offline bundle');
const license = await readFile('node_modules/three/LICENSE', 'utf8');
const code = chunks[0].code.replace(/<\/script/gi, '<\\/script');
const page = await readFile(base + 'view.html', 'utf8');
await writeFile(
  process.argv[2] || 'Old-Town-to-Portside.html',
  page.replace('<!--DRIVE-->', () => '<script>' + code + '\n/*' + license + '*/\n</script>'),
);
