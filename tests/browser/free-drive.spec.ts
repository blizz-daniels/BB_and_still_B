import { expect, test } from "@playwright/test";
test.use({
  viewport: { width: 960, height: 540 },
  launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
});
test.describe.configure({ timeout: 90000 });
test("a player can drive outside the story, switch cameras and return to the garage", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:4174/");
  await page.getByRole("link", { name: /Free Drive/ }).click();
  await expect(page.getByRole("combobox", { name: "Vehicle" }).locator("option")).toHaveCount(28);
  await page.getByRole("button", { name: /Take the wheel/ }).click();
  const canvas = page.getByLabel("Driving gameplay");
  await expect(page.getByText(/Nightshift Coupe/)).toBeVisible({ timeout: 30000 });
  await canvas.focus();
  await page.keyboard.down("w");
  try {
    await expect
      .poll(async () => Number(await page.locator(".drive-speed strong").textContent()), { timeout: 20000 })
      .toBeGreaterThan(5);
  } finally {
    await page.keyboard.up("w");
  }
  await page.keyboard.press("c");
  await expect(page.getByRole("button", { name: /Front/ })).toBeVisible({ timeout: 15000 });
  await page.screenshot({ path: info.outputPath("drive.jpg") });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Take the wheel/ })).toBeVisible({ timeout: 15000 });
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("kala:drive")))).toEqual([
    "kala:drive:fleet-06-coupe",
  ]);
  await page.goto("http://127.0.0.1:4174/#proving-ground");
  await expect(page.getByRole("heading", { name: "Kings of Kala" })).toBeVisible();
  expect(errors).toEqual([]);
});
test("sandbox runs a loaded danfo, allows station resets and persists one tuning profile", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#sandbox");
  await page.getByRole("link", { name: "Vehicle testing" }).click({ timeout: 20000 });
  await page.getByRole("combobox", { name: "Vehicle" }).selectOption("fleet-08-minibus");
  await page.getByRole("combobox", { name: "Driver" }).selectOption("charles");
  await page.getByLabel("Passengers").fill("8");
  await page.getByRole("button", { name: /Take the wheel/ }).click();
  await expect(page.getByText(/2528 kg/)).toBeVisible({ timeout: 30000 });
  await page.getByLabel("Test course").selectOption("4");
  await page.getByText("Adjust handling").click();
  await page.getByLabel("spring", { exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("kala:tune:fleet-08-minibus"))).toContain("spring");
  await page.screenshot({ path: info.outputPath("proving-ground.jpg") });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Take the wheel/ })).toBeVisible();
  expect(errors).toEqual([]);
});
