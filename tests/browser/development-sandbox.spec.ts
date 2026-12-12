import { expect, test } from "@playwright/test";

test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } });

test("opens the real WebGL yard on demand and exercises controls and physics", async ({ page }, info) => {
  const errors: string[] = [];
  const remoteRequests: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (new URL(request.url()).hostname !== "127.0.0.1") remoteRequests.push(request.url());
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  expect(await page.evaluate(() => performance.getEntriesByType("resource")
    .some((entry) => entry.name.includes("sandbox-screen")))).toBe(false);
  await page.getByRole("link", { name: "Development Sandbox" }).click();
  const viewport = page.getByLabel("Yard viewport", { exact: true });
  await expect(page.getByRole("heading", { name: "Development Sandbox" })).toBeVisible();
  const height = page.getByLabel("Crate height");
  await expect(height).toBeVisible({ timeout: 15_000 });
  expect(await viewport.evaluate((canvas: HTMLCanvasElement) => canvas.getContext("webgl2") !== null)).toBe(true);
  const physics = page.getByText("Physics bodies", { exact: true }).locator("..").locator("dd");
  const physicsCount = await physics.textContent();
  await page.screenshot({ path: info.outputPath("yard-low.png") });

  const position = page.getByLabel("Probe position");
  const initial = await position.textContent();
  await viewport.focus();
  await page.keyboard.down("KeyS");
  try {
    await expect(page.getByLabel("Camera clearance")).toHaveText("Camera blocked");
  } finally {
    await page.keyboard.up("KeyS");
  }
  await expect(position).not.toHaveText(initial ?? "");
  await page.getByRole("button", { name: "Reset yard" }).click();
  await expect.poll(async () => Number((await position.textContent())?.split(",")[2])).toBeCloseTo(3.7, 1);
  await page.getByRole("button", { name: "Drop crates" }).click();
  await expect.poll(async () => Number.parseFloat(await height.textContent() ?? "")).toBeGreaterThan(1);
  await expect.poll(async () => Number.parseFloat(await height.textContent() ?? "")).toBeCloseTo(0.42, 1);
  await expect(physics).toHaveText(physicsCount ?? "");
  expect(errors).toEqual([]);
  expect(remoteRequests).toEqual([]);
});

test("changes framebuffer size, saves the preset and can reopen the yard", async ({ page }, info) => {
  await page.goto("/#sandbox");
  const preset = page.getByLabel("Graphics preset");
  const canvas = page.getByLabel("Yard viewport", { exact: true });
  await expect(page.getByLabel("Probe position")).toBeVisible();
  const initialHeight = await canvas.evaluate((element: HTMLCanvasElement) => element.height);
  await preset.selectOption("Potato");
  await expect.poll(() => canvas.evaluate((element: HTMLCanvasElement) => element.height)).toBeLessThan(initialHeight);
  await preset.selectOption("High");
  await expect.poll(() => canvas.evaluate((element: HTMLCanvasElement) => element.height)).toBeGreaterThan(initialHeight);
  await expect(preset).toBeEnabled();
  await page.getByLabel("Camera shoulder").selectOption("Left");
  await page.screenshot({ path: info.outputPath("yard-high.png") });
  await page.getByRole("link", { name: "Back to menu" }).click();
  await expect(page.getByRole("heading", { name: "BB and Still B" })).toBeVisible();
  await expect(canvas).toHaveCount(0);
  await page.reload();
  await page.getByRole("link", { name: "Development Sandbox" }).click();
  await expect(preset).toHaveValue("High");
  await expect(page.getByLabel("Probe position")).toBeVisible();
});

test("reports an unavailable WebGL context and returns to the main menu", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, ...args: unknown[]) {
        return args[0] === "webgl2" ? null : Reflect.apply(getContext, this, args);
      },
    });
  });
  await page.goto("/#sandbox");
  await expect(page.getByRole("alert")).toContainText("WebGL 2 is unavailable");
  await page.getByRole("link", { name: "Back to menu" }).click();
  await expect(page.getByRole("button", { name: "Settings" })).toBeVisible();
});
