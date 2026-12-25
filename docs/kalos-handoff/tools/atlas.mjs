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
const result=join(folder,'Kalos-Capital.html')
writeFileSync(result,html)
console.log(result)
