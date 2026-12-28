import { defineConfig } from "vitest/config";
import { ensureSoundBank } from "./scripts/synth-kalagun.ts";

ensureSoundBank();

export default defineConfig({
  test: { include: ["tests/unit/**/*.test.{ts,mjs}"] },
});

