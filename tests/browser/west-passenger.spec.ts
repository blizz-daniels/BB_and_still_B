import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 820, height: 410 },
  hasTouch: true,
  launchOptions: {
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  },
});
test("a touch passenger can board, leave, and be interrupted by hotel reset", async ({
  page,
}) => {
  test.setTimeout(600000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator('a[href="#west-island"]').click();
  const tap = async (name: string) =>
    page.getByRole("button", { name, exact: true }).tap({ timeout: 150000 });
  await tap("Explore West Island");
  const canvas = page.locator("canvas[data-mode]");
  const check = (v: string) =>
    expect(canvas).toHaveAttribute("data-passenger", v, { timeout: 150000 });
  await tap("Enter");
  await tap("Pick up");
  await check("approaching");
  await page.keyboard.down("w");
  await check("boarding");
  await expect(canvas).toHaveAttribute("data-speed", "0");
  await page.keyboard.up("w");
  await check("seated");
  const rear = (v: string) =>
    expect(canvas).toHaveAttribute("data-rear-passenger", v, {
      timeout: 150000,
    });
  await tap("Rear pickup");
  await rear("approaching");
  await check("seated");
  await rear("boarding");
  await rear("seated");
  await tap("Exit");
  await check("seated");
  await tap("Drop off");
  await check("leaving");
  await check("none");
  await rear("seated");
  await tap("Exit");
  await expect(canvas).toHaveAttribute("data-mode", "drive");
  await tap("Rear drop");
  await rear("leaving");
  await rear("none");
  await tap("Map & pause");
  await page.getByRole("combobox", { name: "Conditions" }).selectOption("rain");
  await tap("Reset at hotel");
  await tap("Enter");
  await tap("Pick up");
  await check("approaching");
  await check("seated");
  await tap("Rear pickup");
  await rear("boarding");
  await page.keyboard.press("r");
  await rear("none");
  await check("none");
  await expect(canvas).toHaveAttribute("data-mode", "foot");
  expect(errors).toEqual([]);
});
