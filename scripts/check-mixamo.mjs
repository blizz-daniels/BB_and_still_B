import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";

// Allow historical checkouts to use the intact v2 pack. Detect a selection
// change even when the new assignment reuses a slot's existing numeric ID.
const file = "src/gameplay/kalagun/cast/mixamo-v1.local.bin";
const sha = value => createHash("sha256").update(value).digest("hex");
if (existsSync(file)) {
  const settings = JSON.parse(readFileSync("motion/mixamo.json", "utf8"));
  const [binary, mapping] = readFileSync("motion/mixamo.sha256", "utf8").trim().split(/\s+/);
  if (sha(readFileSync(file)) !== binary || sha(JSON.stringify(settings)) !== mapping)
    throw Error("Rebuild and pin the private Mixamo selection before running the game");
} else console.warn("Mixamo supplement absent. Running the original KOK motion set.");
