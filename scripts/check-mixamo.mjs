import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";

// Allow historical checkouts to use the intact v2 pack. Detect a selection
// change even when the new assignment reuses a slot's existing numeric ID.
const file = "src/gameplay/kalagun/cast/mixamo-v1.local.bin";
const west = "src/gameplay/kalagun/cast/mixamo-west.local.bin";
const sha = value => createHash("sha256").update(value).digest("hex");
// A fresh hosted checkout gets only the two pinned runtime tables.
if (process.env.VERCEL && process.env.BLOB_READ_WRITE_TOKEN) {
  for (const [path, pin] of [[file,"motion/mixamo.sha256"],[west,"motion/west-actions.sha256"]]) {
    if (existsSync(path)) continue;
    const [hash] = readFileSync(pin,"utf8").trim().split(/\s+/);
    const {get} = await import("@vercel/blob");
    const blob = await get("motion/mixamo/"+hash+".bin", {access:"private"});
    if (blob?.statusCode !== 200) throw Error("Missing verified motion data for "+pin);
    const bytes = Buffer.from(await new Response(blob.stream).arrayBuffer());
    if (sha(bytes) !== hash) throw Error("Motion checksum failed for "+pin);
    writeFileSync(path,bytes,{flag:"wx", mode:0o600});
  }
}
// Historical development checkouts can use v2. A player release must be complete.
if (process.argv.includes("--required")) {
  for (const path of [file, west]) {
    if (!existsSync(path)) throw Error("Missing private animation table for player build: " + path);
  }
}
if (existsSync(file)) {
  const settings = JSON.parse(readFileSync("motion/mixamo.json", "utf8"));
  const [binary, mapping] = readFileSync("motion/mixamo.sha256", "utf8").trim().split(/\s+/);
  if (sha(readFileSync(file)) !== binary || sha(JSON.stringify(settings)) !== mapping)
    throw Error("Rebuild and pin the private Mixamo selection before running the game");
} else console.warn("Mixamo supplement absent. Running the original KOK motion set.");

if (existsSync(west)) {
  const plan = JSON.parse(readFileSync("motion/west-actions.json","utf8"));
  const [data, config] = readFileSync("motion/west-actions.sha256","utf8").trim().split(/\s+/);
  if (!existsSync(file) || sha(readFileSync(west)) !== data || sha(JSON.stringify(plan)) !== config)
    throw Error("Check the West Island action table and Phase 8 base");
}

if (process.env.VERCEL && process.env.KALA_COVER_FB21B7EE) {
  const {assembleCover} = await import("./hosted-cover.mjs");
  const {mkdirSync} = await import("node:fs");
  const bytes = assembleCover(process.env.KALA_COVER_FB21B7EE, readFileSync(file));
  mkdirSync(".kala-cache", {recursive:true});
  writeFileSync(".kala-cache/standoff.local.bin",bytes,{mode:0o600});
  console.log("West Island cover motions verified");
}
