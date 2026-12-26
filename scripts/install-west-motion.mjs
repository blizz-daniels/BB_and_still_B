// Node 24. Bring the approved private bake into a development checkout only.
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { validatePack } from "../src/gameplay/kalagun/cast/motion-pack.ts";
const source = resolve(
  process.argv[2] ??
    "../KoK-Character-Creator/private-assets/animations/performance.local.json",
);
const output = resolve("src/gameplay/kalagun/cast/performance.local.json");
const bytes = await readFile(source);
const data = JSON.parse(bytes.toString("utf8"));
validatePack(data);
try {
  await writeFile(output, bytes, { flag: "wx", mode: 0o600 });
} catch (error) {
  if (error.code !== "EEXIST") throw error;
  if (!(await readFile(output)).equals(bytes))
    throw Error(
      "A different local performance bake already exists. Move it aside before changing sources.",
    );
}
console.log(
  "Verified",
  Object.keys(data.clips).length,
  "takes on",
  data.bones.length,
  "joints. Restart Vite to use the private build.",
);
