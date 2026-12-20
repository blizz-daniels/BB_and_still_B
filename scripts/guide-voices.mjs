import { execFileSync } from "node:child_process";
import { lines } from "../src/simulation/supper.ts";
import { writeFileSync, unlinkSync } from "node:fs";
for (const [key, [name, speech]] of Object.entries(lines)) {
  const textfile = "public/kalagun/" + key + ".txt";
  writeFileSync(textfile, speech);
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    "-f",
    "lavfi",
    "-i",
    "flite=textfile=" + textfile + ":voice=" + (name === "Charles" ? "rms" : "awb"),
    "-c:a",
    "libopus",
    "-b:a",
    "32k",
    "public/kalagun/" + key + ".ogg",
  ]);
  unlinkSync(textfile);
}
