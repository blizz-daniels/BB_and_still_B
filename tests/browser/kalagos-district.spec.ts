import { expect, test } from "@playwright/test";

test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } });
test.describe.configure({ timeout: 90_000 });

test("walks to a landmark and switches protagonists in the player build", async ({ page }, info) => {
  const errors: string[] = [];
  const external: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (!request.url().startsWith("http://127.0.0.1:4174/")) external.push(request.url());
  });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("http://127.0.0.1:4174/");
  await page.getByRole("link", { name: "Explore Kalagos" }).click();
  await expect(page.getByRole("heading", { name: "Market Quarter" })).toBeVisible();

  const viewport = page.getByLabel("Market Quarter viewport");
  const map = page.getByRole("img", { name: /North-up minimap/ });
  const destination = page.getByRole("combobox", { name: "Destination" });
  const route = page.getByLabel("Route status");
  const position = async (axis: "x" | "z") => Number(await map.getAttribute(`data-player-${axis}`));
  await expect(destination).toBeEnabled({ timeout: 20_000 });
  await destination.selectOption("court");
  await expect(route).toContainText("on foot");
  expect(await viewport.evaluate((canvas: HTMLCanvasElement) => !!canvas.getContext("webgl2"))).toBe(true);
  expect(await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]))
    .toEqual([1280, 720]);

  await viewport.focus();
  await page.keyboard.down("ShiftLeft");
  try {
    await page.keyboard.down("KeyD");
    try {
      await expect.poll(() => position("z"), { timeout: 22_000, intervals: [40] }).toBeGreaterThan(9.6);
    } finally {
      await page.keyboard.up("KeyD");
    }
    await page.keyboard.down("KeyW");
    try {
      await expect.poll(() => position("x"), { timeout: 22_000, intervals: [40] }).toBeGreaterThan(-20.8);
    } finally {
      await page.keyboard.up("KeyW");
    }
  } finally {
    await page.keyboard.up("ShiftLeft");
  }
  await expect(route).toContainText("Arrived at Clockmaker Court");
  await page.screenshot({ path: info.outputPath("clockmaker-court.png") });
  const oldX = await position("x");
  await page.keyboard.press("KeyQ");
  await expect(page.getByLabel("Active protagonist")).toHaveText("Reggie");
  expect(await position("x")).toBeLessThan(oldX - 2);

  await destination.selectOption("garden");
  await expect(route).toContainText("on foot");
  await destination.selectOption("");
  await expect(route).toHaveCount(0);
  await page.getByRole("link", { name: "Main menu" }).click();
  await expect(page.getByRole("link", { name: "Explore Kalagos" })).toBeVisible();
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test("shows a return path when graphics are unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(this: HTMLCanvasElement, ...args: unknown[]) {
        return args[0] === "webgl2" ? null : Reflect.apply(getContext, this, args);
      },
    });
  });
  await page.goto("/#kalagos");
  await expect(page.getByRole("alert")).toContainText("WebGL 2 is unavailable");
  await page.getByRole("link", { name: "Main menu" }).click();
  await expect(page.getByRole("link", { name: "Explore Kalagos" })).toBeVisible();
});

test("recovers from a failed district download by reloading", async ({ page }) => {
  const districtModule = "**/assets/district-screen-*.js";
  await page.route(districtModule, (route) => route.abort());
  await page.goto("/");
  await page.getByRole("link", { name: "Explore Kalagos" }).click();
  await expect(page.getByRole("alert")).toContainText("Market Quarter could not download");
  await expect(page.getByRole("link", { name: "Back to menu" })).toBeVisible();
  await page.unroute(districtModule);
  await page.getByRole("button", { name: "Reload Kalagos" }).click();
  await expect(page).toHaveURL(/#kalagos$/);
  await expect(page.getByRole("heading", { name: "Market Quarter" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Destination" })).toBeEnabled({ timeout: 20_000 });
});
