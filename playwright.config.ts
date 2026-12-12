import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  use: {
    baseURL: "http://127.0.0.1:4173",
    channel: process.env.PLAYWRIGHT_BROWSER_CHANNEL,
    viewport: { width: 1440, height: 900 },
  },
  webServer: [
    {
      command: "npm run preview",
      url: "http://127.0.0.1:4173",
    },
    {
      command: "npm run preview -- --mode player --port 4174",
      url: "http://127.0.0.1:4174",
    },
  ],
});

