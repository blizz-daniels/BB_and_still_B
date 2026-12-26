// Standalone review files. No source writes. Run from the game root after npm ci.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
const folder=mkdtempSync(join(tmpdir(),'kalos-review-'))
const read=(file,format='utf8')=>readFileSync(new URL('../../../src/gameplay/kalos/atlas/'+file,import.meta.url),format)
const rebuilt=process.argv.includes('--rebuild')
let relief=read('lagoon.webp','base64'),projection=JSON.parse(read('projection.json'))
if(rebuilt){
  const {build}=await import('vite')
  const {chromium}=await import('playwright')
  const entry=fileURLToPath(new URL('./relief.js',import.meta.url))
  const output=await build({configFile:false,logLevel:'error',build:{write:false,minify:false,lib:{entry,formats:['iife'],name:'KalosRelief'}}})
  const code=[output].flat()[0].output.find(part=>part.type==='chunk'&&part.isEntry).code
  const browser=await chromium.launch()
  try{
    const page=await browser.newPage({viewport:{width:1600,height:1000}})
    await page.addScriptTag({content:code})
    const data=await page.evaluate(()=>({image:window.make(3),meta:window.meta}))
    if(!data.image.startsWith('data:image/webp;base64,')||!data.meta.knot.gate)throw Error('Atlas export failed')
    relief=data.image.split(',')[1]
    projection=data.meta
    writeFileSync(join(folder,'lagoon.webp'),Buffer.from(relief,'base64'))
    writeFileSync(join(folder,'projection.json'),JSON.stringify(projection)+'\n')
  }finally{await browser.close()}
}
const meta=JSON.stringify({...projection,here:null,relief:'data:image/webp;base64,'+relief}).replaceAll('<','\\u003c')
const html=read('capital.html').replace('__PROJECTION__',()=>meta).replace('__DRAW__',()=>read('capital.js'))
  .replace('</head>','<style>#back{display:none!important}</style></head>')
// The offline review can open the same directory without a second file or server.
// Reuse the base map already embedded in the capital frame.
let standalone=html
if(process.argv.includes('--services')){
 const {directory}=await import('../../../src/gameplay/kalos/atlas/services.ts')
 const src=name=>'data:image/webp;base64,'+read(name+'.webp','base64')
 const frame=directory(read('services.html'),read('capital.html'),'__RELIEF__',src('stations'),src('new-haven'))
 const payload=JSON.stringify(frame).replaceAll('<','\\u003c')
 standalone=html.replace('</body>',()=>`<script>
 const button=document.getElementById('services');
 button.hidden=false;
 button.onclick=()=>{
   const panel=document.createElement('iframe');
   panel.title='Emergency services';
   panel.sandbox='allow-scripts';
   panel.style='position:fixed;inset:0;border:0;width:100%;height:100%;z-index:100';
   panel.srcdoc=${payload}.replace('__RELIEF__',()=>meta.relief);
   document.body.append(panel);panel.focus();
   function receive(e){
    if(e.source!==panel.contentWindow||e.data?.type!=='service-back')return;
    window.removeEventListener('message',receive);
    panel.remove();button.focus()
   }
   window.addEventListener('message',receive)
 }
 </script></body>`)
}
const result=join(folder,'Kalos-Capital.html')
writeFileSync(result,standalone)
console.log(result)
