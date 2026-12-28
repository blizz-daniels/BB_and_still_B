import { seatDefines } from "./scripts/seat-motion.ts";
import { defineConfig } from "vitest/config";
import { ensureSoundBank } from "./scripts/synth-kalagun.ts";

ensureSoundBank();

export default defineConfig({
  define: seatDefines(process.env.KALOS_SEATS_V1),
  test: { include: ["tests/unit/**/*.test.{ts,mjs}"] },
});

