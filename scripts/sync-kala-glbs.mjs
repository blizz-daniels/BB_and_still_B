import "./check-mixamo.mjs";
// Run in the game checkout. Git uses the developer's normal credential helper.
// A build never sends private GitHub credentials to the game or a web page.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { resolve, join } from "node:path";
import { inflateSync } from "node:zlib";
const source = JSON.parse(readFileSync("motion/source.json", "utf8"));
const sha = (data) => createHash("sha256").update(data).digest("hex");
const output = "src/gameplay/kalagun/cast/kala-glb-v2.local.bin";
const verify = (binary) => {
  try {
    const data = inflateSync(binary);
    const [version, records, digest] = JSON.parse(
      data.subarray(0, data.indexOf(10)),
    );
    return (
      version === 2 &&
      records.length === source.roles &&
      digest === source.indexSha256 &&
      sha(data) === source.tableSha256
    );
  } catch {
    return false;
  }
};
const ready = () => existsSync(output) && verify(readFileSync(output));
const ensure = process.argv[2] === "--ensure";
if (ensure && ready()) process.exit(0);

// A clean hosted build has access to the project's private Blob store.
// Only the verified, compiled table is needed. No GitHub token or client fetch.
if (ensure && process.env.VERCEL && process.env.BLOB_READ_WRITE_TOKEN) {
  const { get } = await import("@vercel/blob");
  const path = `motion/${source.commit}/${source.tableSha256}.bin`;
  const file = await get(path, { access: "private" });
  if (file?.statusCode !== 200) throw Error("Missing private motion table for " + source.commit);
  const table = Buffer.from(await new Response(file.stream).arrayBuffer());
  if (!verify(table)) throw Error("Private motion table failed verification");
  writeFileSync(output, table);
  console.log("Verified private GLB build", source.commit, source.roles, "roles");
  process.exit(0);
}
function bake(dir) {
  execFileSync(
    process.execPath,
    ["scripts/bake-kala-motion.mjs", dir, "--replace"],
    { stdio: "inherit" },
  );
  if (!ready())
    throw new Error(
      "Compiled GLB data differs from the pinned build. Check the source and retargeting tools.",
    );
}
if (process.argv[2] && process.argv[2] !== "--ensure") {
  bake(resolve(process.argv[2]));
} else {
  if (!/^[a-f0-9]{40}$/.test(source.commit)) throw new Error("Missing Git pin");
  const cache = resolve(".kala-cache");
  mkdirSync(cache, { recursive: true });
  const folder = mkdtempSync(join(cache, "import-"));
  const git = (...args) =>
    execFileSync("git", ["-C", folder, ...args], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
    }).trim();
  try {
    git("init", "--quiet");
    git("fetch", "--no-tags", "--depth=1", source.repository, source.commit);
    if (
      git("rev-parse", "FETCH_HEAD") !== source.commit ||
      git("rev-parse", "FETCH_HEAD^{tree}") !== source.tree
    )
      throw new Error("Unexpected Character Creator asset revision");
    git(
      "-c",
      "core.autocrlf=false",
      "checkout",
      "FETCH_HEAD",
      "--",
      source.folder,
    );
    const base = join(folder, source.folder);
    if (sha(readFileSync(join(base, "index.json"))) !== source.indexSha256)
      throw new Error("Unexpected GLB inventory");
    bake(join(base, "GLB"));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
