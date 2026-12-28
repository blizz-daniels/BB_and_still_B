// node --experimental-strip-types scripts/compile-seats.mjs <private cast directory>
// Writes an ignored local build input, never print motion data to build logs.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { compileSeats } from "./seat-motion.ts";

const dir = process.argv[2];
if (!dir) throw Error("Supply a private cast directory");
const load = name => JSON.parse(readFileSync(join(dir, name + ".local.json"), "utf8"));
const value = compileSeats(load("cabin"), load("actions"));
writeFileSync(join(dir, "seats.local"), value, { mode: 0o600, flag: "wx" });
