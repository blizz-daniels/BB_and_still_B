import {runOffsets} from "./run-offsets.mjs";
// Input is the extracted private Phase 8 MotionReview directory. Only
// selected takes, arm channels and fitted prop tracks go into the player.
import { readFileSync as read, writeFileSync as write } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";
import { createHash } from "node:crypto";
import { Vector3 as V, MathUtils as M, Quaternion as Q } from "three";
import { unpack } from "./reserve/mixer.js";
import Kala from "../src/gameplay/kalagun/cast/creator.js";
const dir = process.argv[2];
if (!dir) throw Error("Pass the extracted MotionReview directory");
const index = JSON.parse(read(join(dir, "index.json")));
const plan = JSON.parse(read("motion/west-actions.json"));
const model = Kala.build(Kala.leads.Charles).joints.slice(0,22);
const rest = model.map(j => new V(...j.pos).multiply(new V(-1,1,-1)));
const sockets = {}, takes = {};
const digest = data => createHash("sha256").update(data).digest("hex");
for (const [role,[id,key,start,n]] of Object.entries(plan)) {
  const meta = index.find(m => m.id === key);
  const data = read(join(dir,"takes",key+".bin"));
  const { samples } = unpack(meta, Uint8Array.from(data).buffer);
  const strike = role.endsWith("Slash");
  if (Math.abs(meta.length * 30 - meta.frames + 1) > .001 || n >= samples.length)
    throw Error("Unexpected timing for " + key);
  if (role.startsWith("Carry")) {
    // Preserve only the sword arm. The free arm and legs use the lead's gait.
    sockets[role] = Array.from({length:n+1}, (_,i) =>
      samples[start+i%n].rot.slice(10,14).flatMap(q => q.toArray().map(x=>Math.round(x*20000))));
    continue;
  }
  const packed = Buffer.alloc((n+1)*182);
  if (strike) sockets[role] = [];
  const frame = f => samples[M.euclideanModulo(f,meta.frames-1)];
  for (let i=0; i<=n; i++) {
    const j = start + i % n;
    const source = strike ? samples[i] : frame(j);
    const rot = source.rot.map(q => q.clone());
    const offset = source.pos.clone();
    if (!strike) {
      // Average homologous joints half a cycle apart in the sagittal
      // plane. Keep one source second per second, including odd loops.
      const k = start + ((i + n/2) % n), u = k % 1;
      const a = frame(Math.floor(k)), b = frame(start + (Math.ceil(k)-start) % n);
      rot.forEach((q,h) => {
        const other = h<6 ? h : h<14 ? h+8 : h-8;
        const m = a.rot[other].clone().slerp(b.rot[other],u);
        q.slerp(new Q(m.x,-m.y,-m.z,m.w),.5);
      });
      offset.set(0, (source.pos.y + M.lerp(a.pos.y,b.pos.y,u))/2, 0);
    } else {
      // Keep the forward weight transfer while collision owns the actor.
      offset.z *= .38;
      offset.x *= .7;
      const world=[], p=[];
      for (let h=0; h<22; h++) {
        const parent = model[h].parent;
        world.push(h ? world[parent].clone().multiply(rot[h]) : rot[h]);
        p.push(h ? rest[h].clone().sub(rest[parent]).applyQuaternion(world[parent]).add(p[parent])
          : rest[0].clone().add(offset));
      }
      const floor = .094 - Math.min(p[8].y,p[16].y);
      offset.y += floor;
      const palm = h => p[h].clone().addScaledVector(p[h].clone().sub(p[h-1]).normalize(),.07);
      // Fit the local shaft to the captured wrist. The bat rotates around
      // both hands. The short baton follows the sword hand alone.
      const bat = role === "BatSlash";
      const axis = (bat ? new V(.82,-.34,-.46) : new V(.55,-.82,-.14))
        .normalize().applyQuaternion(world[13]);
      const grip = palm(13);
      if (bat) grip.lerp(palm(21),.5).addScaledVector(axis,.0575);
      grip.y += floor;
      sockets[role].push([...grip.toArray(),...axis.toArray()].map(v=>Math.round(v*10000)));
    }
    const row = [...offset.toArray(),...rot.flatMap(q=>q.toArray())];
    row.forEach((v,h)=>packed.writeInt16LE(Math.round(v*20000),i*182+h*2));
  }
  takes[role]={id, frames:n, length:n/30, keys:packed.toString("base64")};
}
const binary=deflateSync(JSON.stringify({version:1,takes,sockets,roots:runOffsets(process.argv[3] ?? dir)}),{level:9});
write("src/gameplay/kalagun/cast/mixamo-west.local.bin",binary);
console.log(digest(binary),digest(JSON.stringify(plan)));
