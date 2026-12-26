// Export the same New Haven meshes as the playable district in a compact offline format.
import { build } from 'vite';
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
const moduleSource = `
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {buildings} from '/src/gameplay/kalagun/buildings.ts'
import {newDay} from '/src/simulation/day.ts'
export async function bake(models){
 const loader=new GLTFLoader(),scene=new T.Scene()
 const [flat,grocer]=await Promise.all(models.map(async s=>(await loader.parseAsync(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,'')).scene))
 // Static capture only. Positions on this adapter are used by the generator props.
 const adapter={addBox(pos){return {translation:()=>pos,setTranslation(p){pos=p},isEnabled:()=>true,setEnabled(){},setRotation(){}}}}
 buildings(scene,adapter,{flat,grocer,flatSize:{width:12,depth:8.5},shopSize:{width:10.75,depth:8}},newDay())
 scene.updateMatrixWorld(true)
 const v=new T.Vector3(),col=new T.Color(),verts=[],faces=[],ids=new Map()
 scene.traverseVisible(m=>{
  if(!m.isMesh||m.material.map)return
  const {position:p,color:c}=m.geometry.attributes,index=m.geometry.index
  for(let i=0;i<(index?.count??p.count);i++){
    const k=index?index.getX(i):i
    v.fromBufferAttribute(p,k).applyMatrix4(m.matrixWorld)
    if(v.x<200||v.x>267||v.z<345||v.z>432)return
    col.copy(m.material.color)
    if(c)col.multiply(new T.Color(c.getX(k),c.getY(k),c.getZ(k)))
    const pt=[Math.round((v.x-240)*1000),Math.round(v.y*1000),Math.round((v.z-395)*500),col.getHex()]
    const key=pt.join(',')
    if(!ids.has(key)){ids.set(key,verts.length);verts.push(pt)}
    faces.push(ids.get(key))
  }
 })
 return {verts,faces}
}`;
const bundle = await build({
  configFile: false,
  logLevel: 'error',
  build: { write: false, lib: { entry: 'arrival.js', formats: ['iife'], name: 'Arrival' } },
  plugins: [
    {
      name: 'arrival',
      resolveId(id) {
        if (id.endsWith('arrival.js')) return id;
      },
      load(id) {
        if (id.endsWith('arrival.js')) return moduleSource;
      },
    },
  ],
});
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: [bundle].flat()[0].output[0].code });
  const { verts, faces } = await page.evaluate(
    (models) => window.Arrival.bake(models),
    ['kalagun-demo', 'corner-grocer'].map((n) => readFileSync('public/kalagun/' + n + '.glb', 'base64')),
  );
  if (!verts.length || verts.length >= 65536 || faces.length % 3) throw Error('Invalid mesh');
  const out = Buffer.alloc(4 + 9 * verts.length + 2 * faces.length);
  out.writeUInt32LE(verts.length);
  let i = 4;
  for (const [x, y, z, rgb] of verts) {
    out.writeInt16LE(x, i);
    out.writeInt16LE(y, i + 2);
    out.writeInt16LE(z, i + 4);
    out.writeUIntBE(rgb, i + 6, 3);
    i += 9;
  }
  for (const id of faces) {
    out.writeUInt16LE(id, i);
    i += 2;
  }
  console.log(verts.length, faces.length / 3, out.length);
  writeFileSync('src/gameplay/kalos/express/arrival.json', JSON.stringify(out.toString('base64')) + '\n');
} finally {
  await browser.close();
}
