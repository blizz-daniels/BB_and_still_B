import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  plugins: [react()],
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

