import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 960, height: 540 },
  launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
});
test.describe.configure({ timeout: 95_000 });

test("drives and parks Charles's compact, then reloads the district", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("http://127.0.0.1:4174/");
  await page.getByRole("link", { name: "Explore Kalagos" }).click();
  const enter = page.getByRole("button", { name: "Enter vehicle" });
  const exit = page.getByRole("button", { name: "Exit vehicle" });
  const panel = page.getByRole("region", { name: "Vehicle", exact: true });
  const canvas = page.getByLabel("Market Quarter viewport");
  const map = page.getByRole("img", { name: /North-up minimap/ });
  const x = async () => Number(await map.getAttribute("data-player-x"));
  await expect(enter).toBeEnabled({ timeout: 20_000 });
  await enter.click();
  await expect(panel).toHaveAttribute("data-mode", "driving");
  const initial = await x();
  await canvas.focus();
  await page.keyboard.down("KeyW");
  try {
    // Brake within walking reach of the fixed Market Quarter spawn, even on a fast renderer.
    await expect.poll(x, { timeout: 30_000, intervals: [40] }).toBeGreaterThan(initial + 1.3);
    await expect(exit).toBeDisabled();
  } finally {
    await page.keyboard.up("KeyW");
  }
  await page.keyboard.down("Space");
  try {
    await expect(exit).toBeEnabled({ timeout: 18_000 });
    await expect(panel).toHaveAttribute("data-speed", "0", { timeout: 8_000 });
  } finally {
    await page.keyboard.up("Space");
  }
  const parkingX = await x();
  await page.screenshot({ path: info.outputPath("market-compact-parked.png") });
  await exit.click();
  await expect(panel).toHaveAttribute("data-mode", "nearby");
  await expect(page.getByRole("button", { name: "Switch protagonist" })).toBeEnabled();
  await page.reload();
  await expect(enter).toBeEnabled({ timeout: 20_000 });
  await enter.click();
  await expect.poll(x, { timeout: 12_000 }).toBeCloseTo(parkingX, 1);
  expect(errors).toEqual([]);
});

test("boards the danfo from the Clockmaker Court stop and alights at the curb", async ({ page }, info) => {
  await page.goto("/#kalagos");
  const map = page.getByRole("img", { name: /North-up minimap/ });
  const viewport = page.getByLabel("Market Quarter viewport");
  await expect(page.getByRole("combobox", { name: "Destination" })).toBeEnabled({ timeout: 20_000 });
  await page.mouse.move(460, 240);
  await page.mouse.down();
  await page.mouse.move(535, 240);
  await page.mouse.up();
  await expect(page.getByLabel("View heading E", { exact: true })).toBeVisible();
  await viewport.focus();
  await page.keyboard.down("ShiftLeft");
  await page.keyboard.down("KeyS");
  try {
    await expect.poll(async () => Number(await map.getAttribute("data-player-x")), { timeout: 27_000 }).toBeLessThan(-28.9);
  } finally {
    await page.keyboard.up("KeyS");
    await page.keyboard.up("ShiftLeft");
  }
  const board = page.getByRole("button", { name: "Board danfo" });
  await expect(board).toBeEnabled({ timeout: 12_000 });
  await board.click();
  const panel = page.getByRole("region", { name: "Vehicle", exact: true });
  await expect(panel).toHaveAttribute("data-mode", "passenger");
  await page.screenshot({ path: info.outputPath("market-avenue-danfo.png") });
  await page.getByRole("button", { name: "Alight" }).click();
  await expect(panel).toHaveAttribute("data-mode", "stop");
  await expect(page.getByRole("button", { name: "Switch protagonist" })).toBeEnabled();
});

test("lists the playable vehicle kits with assembled bounds in the Asset Library", async ({ page }) => {
  await page.goto("/#assets");
  await page.getByRole("searchbox", { name: "Find assets" }).fill("Vehicle");
  await page.getByRole("button", { name: /Market Compact/ }).click();
  await expect(page.getByLabel("Asset ID")).toHaveValue("VEH-KALAGOS-COMPACT-001");
  await expect(page.locator(".asset-metrics")).toContainText(/3\.9\d m/);
  await expect(page.getByTestId("asset-triangles")).toHaveText("436");
  await page.getByRole("button", { name: /Market Avenue Danfo/ }).click();
  await expect(page.getByLabel("Asset ID")).toHaveValue("VEH-KALAGOS-DANFO-001");
});
