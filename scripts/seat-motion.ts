// Build-only input. The production player receives only the three game tracks.
// Keep the authoring files and the build variable out of public/ and Git.
import { createHash } from "node:crypto";
import { brotliCompressSync, brotliDecompressSync, deflateSync } from "node:zlib";
import { validateActions, validateCabin } from "../src/gameplay/kalagun/cast/motion-pack.ts";

const digest = (data: Buffer) => createHash("sha256").update(data).digest();

export function compileSeats(cabin: unknown, actions: unknown) {
  validateCabin(cabin);
  validateActions(actions);
  const records = [], parts: Buffer[] = [];
  for (const name of ["Enter", "Exit", "Rider"]) {
    const layer = name === "Rider";
    const take = (layer ? actions : cabin).clips[name]!;
    const src = Buffer.from(take.keys, "base64");
    const channels = [];
    for (let c = 0; c < 91; c++) {
      // The passenger overlay only samples spine, head and arm rotations.
      if (layer && ![1,2,3,4,5,10,11,12,13,18,19,20,21].includes(Math.floor((c - 3) / 4))) continue;
      const out = Buffer.alloc(2 * (take.frames + 1));
      let last = 0;
      for (let i = 0; i <= take.frames; i++) {
        const value = src.readInt16LE(i * 182 + c * 2);
        out.writeUInt16LE((value - last) & 65535, i * 2);
        last = value;
      }
      if (out.some(b => b)) { parts.push(out); channels.push(c); }
    }
    records.push([name, take.frames, take.length, channels, layer]);
  }
  const table = Buffer.concat([Buffer.from(JSON.stringify([1, records]) + "\n"), ...parts]);
  return Buffer.concat([digest(table), brotliCompressSync(table)]).toString("base64");
}

export function seatDefines(value?: string) {
  if (value === undefined) return { __KALOS_SEATS__: '""' };
  const data = Buffer.from(value, "base64");
  const table = brotliDecompressSync(data.subarray(32), { maxOutputLength: 256 * 1024 });
  if (!digest(table).equals(data.subarray(0, 32))) throw Error("Invalid seat motion data");
  // Convert once at build time to the same decoder used by the base rig.
  return { __KALOS_SEATS__: JSON.stringify(deflateSync(table, { level: 9 }).toString("base64")) };
}
