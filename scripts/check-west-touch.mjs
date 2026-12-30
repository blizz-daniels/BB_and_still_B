import { chromium } from "playwright";
import { preview } from "vite";
const server = await preview({
  mode: "player",
  preview: { host: "127.0.0.1", port: 4781, strictPort: true },
});
const browser = await chromium.launch({
  executablePath: process.env.WEST_CHROMIUM,
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const p = await browser.newPage({
    viewport: { width: 740, height: 360 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    userAgent:
      "Mozilla/5.0 (Linux; Android 10; Mobile) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36",
  });
  p.setDefaultTimeout(180000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://127.0.0.1:4781/");
  await p.getByRole("link", { name: /Play Kalos/ }).tap();
  const canvas = p.locator("canvas[data-mode]");
  const mode = async (m) => {
    await p.waitForFunction(
      (m) => document.querySelector("canvas[data-mode]")?.dataset.mode === m,
      m,
      { polling: 500 },
    );
    console.log(
      m,
      await canvas.evaluate((c) => [
        c.dataset.residents,
        c.dataset.traffic,
        c.dataset.graphics,
        c.dataset.z,
      ]),
    );
  };
  await mode("foot");
  await p.getByText("Enter", { exact: true }).tap();
  await mode("drive");
  await p.getByText("Exit", { exact: true }).tap();
  await mode("foot");
  await p.getByText("Actions", { exact: true }).tap();
  await p.getByRole("button", { name: "Next device" }).tap();
  await p
    .locator(".westPlay aside")
    .filter({ hasText: /Street Bat/ })
    .first()
    .waitFor();
  if (errors.length) throw Error(errors.join(" | "));
  console.log("Touch control smoke passed");
} finally {
  await browser.close();
  await server.close();
}
