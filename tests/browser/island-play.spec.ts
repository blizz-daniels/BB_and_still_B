import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 820, height: 410 },
  hasTouch: true,
  launchOptions: {
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  },
});
test("West Island starts on foot, drives, stops, exits and returns to the capital", async ({
  page,
}) => {
  test.setTimeout(360000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator('a[href="#west-island"]').click();
  await page
    .getByRole("button", { name: "Explore West Island" })
    .tap({ timeout: 60000 });
  const canvas = page.locator("canvas[data-mode]");
  await expect(canvas).toHaveAttribute("data-mode", "foot", { timeout: 60000 });
  await page.getByText("Enter", { exact: true }).tap();
  await expect(canvas).toHaveAttribute("data-mode", "drive", {
    timeout: 20000,
  });
  await page.keyboard.down("w");
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-z")), {
      timeout: 90000,
    })
    .toBeGreaterThan(4123);
  await page.keyboard.up("w");
  await page.keyboard.down("Space");
  await expect(canvas).toHaveAttribute("data-speed", "0", { timeout: 90000 });
  await page.keyboard.up("Space");
  await page.keyboard.press("f");
  await expect(canvas).toHaveAttribute("data-mode", "foot", { timeout: 25000 });
  await page.getByText("Map & pause").tap();
  await page.getByText("Capital drives", { exact: true }).tap();
  await expect(page.getByText("Explore West Island")).toBeVisible({
    timeout: 50000,
  });
  expect(errors).toEqual([]);
});

test("the map can start Charles inside 601 and return him to the cars", async ({
  page,
}) => {
  test.setTimeout(210000);
  await page.goto("/");
  await page.locator('a[href="#west-island"]').click();
  await page
    .getByRole("button", { name: "Explore West Island" })
    .tap({ timeout: 60000 });
  const canvas = page.locator("canvas[data-mode]");
  await expect(canvas).toHaveAttribute("data-mode", "foot", { timeout: 60000 });
  await page.getByText("Map & pause").tap();
  await page.getByText("Start in 601").tap();
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-y")), {
      timeout: 30000,
    })
    .toBeGreaterThan(18);
  await page.keyboard.down("w");
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-z")), {
      timeout: 105000,
    })
    .toBeGreaterThan(4086.55);
  await page.keyboard.up("w");
  await page.keyboard.press("r");
  await expect(page.getByText("Enter", { exact: true })).toBeVisible({
    timeout: 25000,
  });
});
