import {readFileSync as read} from "node:fs";
import {join} from "node:path";
import {inflateSync} from "node:zlib";

// Input is the private output of mixamo-fit.mjs. Keep the native bounce
// and sway. Remove only linear travel, which belongs to the collision body.
export function runOffsets(dir) {
  const fits=JSON.parse(read(join(dir,"fits.json")));
  const plan=JSON.parse(read("motion/mixamo.json"));
  const base=JSON.parse(inflateSync(read("src/gameplay/kalagun/cast/mixamo-v1.local.bin"))).takes;
  const result={};
  for (const role of ["Stroll","QuickWalk","Walk","Run","StreetRun","Dash"]) {
    const [,key,start,n]=plan[role];
    const fit=fits.find(f=>f.key===role || f.key===key || f.key.split("/")[0]===key);
    const {rows,meta}=JSON.parse(read(join(dir,"fitted",fit.sha256+".json")));
    const data=Buffer.from(base[role].keys,"base64");
    if (n!==meta.frames || Math.abs(meta.length-base[role].length)>1e-6)
      throw Error("Mismatched duration "+role);
    const floor=Math.min(...rows.flatMap(r=>r.soles.map(f=>f[1]+r.root[1])));
    result[role]=Array.from({length:n+1},(_,i)=>{
      const j=(i+start)%n, row=rows[j];
      row.rot.flat().forEach((v,k)=>{
        if(Math.abs(v-data.readInt16LE(182*i+6+2*k)/20000)>.000026)
          throw Error("Mismatched joint "+role+" frame "+i);
      });
      return row.root.map((v,k)=>k===1?v-floor:v-rows[0].root[k]-meta.delta[k]*j/n);
    });
  }
  return result;
}
