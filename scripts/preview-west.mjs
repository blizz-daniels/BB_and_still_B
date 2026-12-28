import { build } from "vite";
import react from "@vitejs/plugin-react";
import { readFile, writeFile } from "node:fs/promises";
const capital = process.argv.includes("--capital");
const title = capital ? "Kalos Capital" : "West Island";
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
    rolldownOptions: { output: { codeSplitting: false } },
    lib: {
      entry: capital
        ? "src/gameplay/kalos/explore/capital.tsx"
        : "src/gameplay/kalos/explore/standalone.tsx",
      name: "WestIsland",
      formats: ["iife"],
    },
  },
});
const output = (Array.isArray(result) ? result[0] : result).output;
if (output.filter((o) => o.type === "chunk").length !== 1)
  throw Error("Expected a single offline script");
const js = output
  .find((o) => o.type === "chunk")
  .code.replace(/<\/script/gi, "<\\/script");
const css = output.find((o) => o.fileName.endsWith(".css")).source;
const license = (
  await Promise.all(
    ["three", "react", "react-dom", "@dimforge/rapier3d-compat"].map((pkg) =>
      readFile("node_modules/" + pkg + "/LICENSE", "utf8").catch((error) => {
        // Rapier 0.19.3 declares Apache-2.0 without including its license text.
        if (pkg !== "@dimforge/rapier3d-compat" || error.code !== "ENOENT")
          throw error;
        return readFile(
          "node_modules/@types/three/node_modules/@dimforge/rapier3d-compat/LICENSE",
          "utf8",
        );
      }),
    ),
  )
).join("\n");
await writeFile(
  process.argv.slice(2).find((arg) => arg !== "--capital") ||
    title.replace(" ", "-") + ".html",
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${title} · Kings of Kala</title><style>.rideMenu a[href="#"]{display:none}body{margin:0;background:#142325}${css}</style><div id="play"></div><script>${js}</script><!--${license}--></html>`,
);
