import { build } from "vite";
import react from "@vitejs/plugin-react";
import { readFile, writeFile } from "node:fs/promises";
const result = await build({
  configFile: false,
  publicDir: false,
  plugins: [react()],
  define: {
    "process.env.NODE_ENV": '"production"',
    __KALAGUN_CONTACTS__: "false",
  },
  build: {
    target: "es2022",
    write: false,
    minify: true,
    lib: {
      entry: "src/gameplay/kalos/explore/standalone.tsx",
      name: "WestIsland",
      formats: ["iife"],
    },
  },
});
const output = (Array.isArray(result) ? result[0] : result).output;
const js = output
  .find((o) => o.type === "chunk")
  .code.replace(/<\/script/gi, "<\\/script");
const css = output.find((o) => o.fileName.endsWith(".css")).source;
const license = (
  await Promise.all(
    ["three", "react", "react-dom", "@dimforge/rapier3d-compat"].map((pkg) =>
      readFile("node_modules/" + pkg + "/LICENSE", "utf8"),
    ),
  )
).join("\n");
await writeFile(
  process.argv[2] || "West-Island.html",
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>West Island · Kings of Kala</title><style>body{margin:0;background:#142325}${css}</style><div id="play"></div><script>${js}</script><!--${license}--></html>`,
);
