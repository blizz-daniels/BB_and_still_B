import {build} from 'vite';
import {resolve,join} from 'node:path';
import {copyFileSync} from 'node:fs';
const dir=resolve(process.argv[2]);
await build({configFile:false,publicDir:false,logLevel:'error',build:{
  outDir:dir,emptyOutDir:false,
  lib:{entry:'scripts/reserve/studio.js',formats:['iife'],name:'KalaReview',fileName:()=>'studio.js'}}});
for(const name of ['index.html','serve.mjs'])copyFileSync('scripts/reserve/'+name,join(dir,name));
