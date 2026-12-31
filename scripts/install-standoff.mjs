// Run from the game root. Only the local checkout receives fitted keyframes.
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { unzipSync } from "three/addons/libs/fflate.module.js";
import { inflateSync, deflateSync } from "node:zlib";
const dir = process.argv[2];
if (!dir) throw Error("Pass the private phase8 directory");
const sha = (data) => createHash("sha256").update(data).digest("hex");
const source = read(join(dir, "originals/Rifle_8-Way_Locomotion_Pack.zip"));
const supplement = read(join(dir, "motion/mixamo-v1.local.bin"));
if (
  sha(source) !==
    "b45b10c2c14ff6a06707d9713c8f59c160e66d6cf4489e4e74cf297da5c83480" ||
  sha(supplement) !== read("motion/mixamo.sha256", "utf8").trim().split(/\s/)[0]
)
  throw Error("Unexpected private motion revision");
const clips = JSON.parse(inflateSync(supplement)).takes;
const takes = {};
for (const name of [
  "LowLeft",
  "LowRight",
  "ShoulderAim",
  "WeaponKick",
  "ArmedRun",
  "ArmedWalk",
])
  takes[name] = clips[name];
const work = mkdtempSync(join(tmpdir(), "kala-cover-"));
try {
  const sources = unzipSync(source, {
    filter: (f) => /^idle crouching( aiming)?\.fbx$/.test(f.name),
  });
  mkdirSync(join(work, "takes"));
  const rows = ["idle crouching.fbx", "idle crouching aiming.fbx"].map(
    (name, i) => {
      const bytes = sources[name],
        sha256 = sha(bytes);
      write(join(work, "takes", sha256 + ".fbx"), bytes);
      return { key: i ? "CrouchAim" : "CrouchIdle", sha256 };
    },
  );
  write(join(work, "sources.json"), JSON.stringify(rows));
  execFileSync(process.execPath, ["scripts/mixamo-fit.mjs", work], {
    stdio: "inherit",
  });
  for (const [i, { key, sha256 }] of rows.entries()) {
    const { meta, rows: poses } = JSON.parse(
      read(join(work, "fitted", sha256 + ".json")),
    );
    if (meta.frames !== 63 || meta.seam > 0.12)
      throw Error(
        "Unexpected loop " + key + " " + meta.frames + " " + meta.seam,
      );
    const keys = Buffer.alloc((meta.frames + 1) * 182);
    for (let j = 0; j <= meta.frames; j++) {
      const p = poses[j % meta.frames];
      const height = -Math.min(...p.soles.map((s) => s[1]));
      const data = [0, height, 0, ...p.rot.flat()];
      if (data.length !== 91 || !data.every(Number.isFinite))
        throw Error("Bad KOK rig");
      data.forEach((v, k) =>
        keys.writeInt16LE(Math.round(v * 20000), j * 182 + 2 * k),
      );
    }
    takes[key] = {
      id: 397 + i,
      frames: meta.frames,
      length: meta.length,
      keys: keys.toString("base64"),
    };
  }
  const data = deflateSync(JSON.stringify({ version: 1, takes }), { level: 9 });
  mkdirSync(".kala-cache", { recursive: true });
  write(".kala-cache/standoff.local.bin", data, { mode: 0o600 });
  console.log("Installed private standoff takes", sha(data));
} finally {
  rmSync(work, { recursive: true, force: true });
}
