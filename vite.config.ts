import { seatDefines } from "./scripts/seat-motion.ts";
import { existsSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { ensureSoundBank } from "./scripts/synth-kalagun.ts";

ensureSoundBank();

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  define: {
    __KALAGUN_CONTACTS__: JSON.stringify(existsSync("public/kalagun/contacts/takes.json")),
    ...seatDefines(mode === "player" ? process.env.KALOS_SEATS_V1 : undefined),
  },
  base: "./",
  cacheDir: ".vite-cache",
  optimizeDeps: mode === "player" ? undefined : { include: [
    "@dimforge/rapier3d-compat",
    "three",
    "three/addons/controls/OrbitControls.js",
    "three/addons/loaders/GLTFLoader.js",
    "three/addons/exporters/GLTFExporter.js",
  ] },
  build: { outDir: mode === "player" ? "dist-player" : "dist" },
  server: { host: "127.0.0.1", port: 5173, strictPort: true },
  preview: { host: "127.0.0.1", port: 4173, strictPort: true },
}));

