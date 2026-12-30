// Check the continuous route capture. Usage: node scripts/check-route.mjs <shoot directory>
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
const folder=process.argv[2]??'..';
let ref;
for(const id of ['charles','reggie']){
 const {rows,audio}=JSON.parse(readFileSync(join(folder,'eight-'+id+'-film','trace.json')));
 const walks=id==='charles'?'Stroll':'QuickWalk';
 const runs=id==='charles'?'Run':'StreetRun';
 assert.equal(rows.length,186);
 const switches=rows.filter((r,i)=>!i||r.take!==rows[i-1].take);
 assert.deepEqual(switches.map(r=>r.take),['Idle',walks,'Walk',runs,'Dash','Walk',walks,'Idle']);
 for(const [n,r] of rows.entries()){
   assert(r.visible && n===r.i && r.pos.every(Number.isFinite));
   assert(r.feet.flat().every(Number.isFinite));
   if(n){
    const p=rows[n-1];
    assert(p.pos[2]-r.pos[2]>=-.001&&p.pos[2]-r.pos[2]<.19);
   }
 }
 const distance=rows[0].pos[2]-rows.at(-1).pos[2];
 assert(distance>16&&distance<17);
 const record={positions:rows.map(r=>r.pos),changes:switches.map(r=>r.i)};
 if(ref)assert.deepEqual(ref,record);
 ref=record;
 console.log(id,rows.length,'frames',distance.toFixed(3),'m',audio.length,'effects',record.changes.join(','));
}
console.log('PASS equivalent paths and changes, no reversed movement or hidden frames');
