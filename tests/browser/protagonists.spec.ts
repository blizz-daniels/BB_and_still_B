import { expect, test } from "@playwright/test";
import type { Locator } from "@playwright/test";

test.use({ actionTimeout: 12_000, launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } });
test.describe.configure({ timeout: 70_000 });

async function coordinates(marker: Locator) {
  return (await marker.textContent())?.split(" · ").at(-1)?.split(",").map(Number) ?? [];
}

test("moves, switches, sprints and jumps with the two protagonists in one yard", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("link", { name: "Charles & Reggie" }).click();
  await expect(page.getByRole("heading", { name: "Charles & Reggie" })).toBeVisible();

  const viewport = page.getByLabel("Yard viewport");
  const charles = page.getByLabel("Charles position");
  const reggie = page.getByLabel("Reggie position");
  const selectCharles = page.getByRole("button", { name: "Charles", exact: true });
  const selectReggie = page.getByRole("button", { name: "Reggie", exact: true });
  await expect(selectCharles).toHaveAttribute("aria-pressed", "true");
  await expect(charles).toContainText("Idle", { timeout: 15_000 });
  await expect(reggie).toContainText("Idle");
  const startCharles = await coordinates(charles);
  const startReggie = await coordinates(reggie);
  await viewport.focus();
  await page.keyboard.down("KeyW");
  try {
    await expect(charles).toContainText("Walk");
    await expect.poll(async () => (await coordinates(charles))[2] ?? Infinity).toBeLessThan(startCharles[2]! - 0.55);
  } finally {
    await page.keyboard.up("KeyW");
  }
  await expect(charles).toContainText("Idle");
  const movedCharles = await coordinates(charles);
  expect(await coordinates(reggie)).toEqual(startReggie);

  await page.keyboard.press("KeyQ");
  await expect(selectReggie).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.down("ShiftLeft");
  await page.keyboard.down("KeyD");
  try {
    await expect(reggie).toContainText("Run");
    await expect.poll(async () => (await coordinates(reggie))[0] ?? -Infinity).toBeGreaterThan(startReggie[0]! + 0.55);
  } finally {
    await page.keyboard.up("KeyD");
    await page.keyboard.up("ShiftLeft");
  }
  await page.keyboard.press("Space");
  await expect(reggie).toContainText("Jump");
  await expect.poll(async () => (await coordinates(reggie))[1] ?? 0).toBeGreaterThan(startReggie[1]! + 0.18);
  await expect(reggie).toContainText("Idle");
  expect(await coordinates(charles)).toEqual(movedCharles);
  await selectCharles.click();
  await expect(selectCharles).toHaveAttribute("aria-pressed", "true");
  expect(await coordinates(charles)).toEqual(movedCharles);
  await page.screenshot({ path: info.outputPath("protagonist-yard.png") });
  expect(errors).toEqual([]);
});

test("saves outfit and accessory changes independently and frames an actual model", async ({ page }, info) => {
  await page.goto("/#characters");
  const outfit = page.getByRole("combobox", { name: "Outfit", exact: true });
  const selectCharles = page.getByRole("button", { name: "Charles", exact: true });
  const selectReggie = page.getByRole("button", { name: "Reggie", exact: true });
  const watch = page.getByRole("checkbox", { name: "Watch", exact: true });
  const headphones = page.getByRole("checkbox", { name: "Headphones", exact: true });
  await expect(outfit).toBeEnabled({ timeout: 15_000 });
  await expect(outfit).toHaveValue("signature");
  await outfit.selectOption("alternate");
  await expect(outfit).toHaveValue("alternate");
  await expect(outfit).toBeEnabled();
  await watch.uncheck();
  await expect(watch).not.toBeChecked();
  await expect(watch).toBeEnabled();
  await selectReggie.click();
  await expect(selectReggie).toHaveAttribute("aria-pressed", "true");
  await expect(headphones).toBeChecked();
  await expect(outfit).toHaveValue("signature");
  await headphones.uncheck();
  await expect(headphones).not.toBeChecked();
  await expect(headphones).toBeEnabled();

  await page.reload();
  await expect(selectCharles).toHaveAttribute("aria-pressed", "true");
  await expect(outfit).toBeEnabled();
  await expect(outfit).toHaveValue("alternate");
  await expect(watch).not.toBeChecked();
  await selectReggie.click();
  await expect(selectReggie).toHaveAttribute("aria-pressed", "true");
  await expect(outfit).toHaveValue("signature");
  await expect(headphones).not.toBeChecked();
  await page.getByRole("button", { name: "Frame face", exact: true }).click();
  const viewport = page.getByLabel("Yard viewport");
  expect(await viewport.evaluate((canvas: HTMLCanvasElement) => !!canvas.getContext("webgl2"))).toBe(true);
  await page.screenshot({ path: info.outputPath("protagonist-wardrobe.png") });
});
