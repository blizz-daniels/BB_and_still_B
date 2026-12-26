import { drivePage } from '../src/gameplay/kalos/portside/template.ts';
// Rebuild the self-contained file with the same renderer and timeline as the game.
import { build } from 'vite';
import { readFile, writeFile } from 'node:fs/promises';
const express = process.argv.includes('--express');
const estates = process.argv.includes('--estates');
const finance = process.argv.includes('--finance');
const civic = process.argv.includes('--civic');
const village = process.argv.includes('--owu');
const base =
  'src/gameplay/kalos/' +
  (express
    ? 'express/'
    : estates
      ? 'estates/'
      : finance
        ? 'finance/'
        : civic
          ? 'civic/'
          : village
            ? 'owu/'
            : 'portside/');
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
const template = await readFile('src/gameplay/kalos/portside/view.html', 'utf8');
const page = drivePage(template, village, civic, finance, estates, express);
await writeFile(
  process.argv
    .slice(2)
    .find(
      (v) => v !== '--express' && v !== '--estates' && v !== '--finance' && v !== '--owu' && v !== '--civic',
    ) ||
    (express
      ? 'The-Estates-to-Kalagun.html'
      : estates
        ? 'Financial-District-to-The-Estates.html'
        : finance
          ? 'Civic-Heights-to-Financial-District.html'
          : civic
            ? 'Old-Town-to-Civic-Heights.html'
            : village
              ? 'Portside-to-Owunara.html'
              : 'Old-Town-to-Portside.html'),
  page.replace('<!--DRIVE-->', () => '<script>' + code + '\n/*' + license + '*/\n</script>'),
);
