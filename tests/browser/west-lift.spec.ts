import { test, expect } from "@playwright/test";

test.use({
  viewport: { width: 820, height: 410 },
  hasTouch: true,
  launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
});

test("Grand lift from room 601 to the lobby and reload", async ({ page }, info) => {
  test.setTimeout(360000);
  await page.goto("http://127.0.0.1:4174/");
  await page.getByRole("link", { name: /Play Kalos/ }).click();
  const game = page.locator("canvas[data-mode]");
  const position = async (axis: string) => Number(await game.getAttribute("data-" + axis));
  await expect(game).toHaveAttribute("data-mode", "foot", { timeout: 60000 });
  await page.keyboard.press("Escape");
  await page.getByText("Start in 601").click();
  await expect.poll(() => position("y"), { timeout: 45000 }).toBeGreaterThan(18);

  // Stop at the corridor, cabin centreline and finally inside the cabin.
  async function move(key: string, axis: string, target: number, sign: number) {
    await page.keyboard.down(key);
    try {
      await expect.poll(async () => sign * (await position(axis) - target), {
        timeout: 85000, intervals: [50],
      }).toBeGreaterThanOrEqual(0);
    } finally {
      await page.keyboard.up(key);
    }
  }
  await move("w", "z", 4087.4, 1);
  await move("d", "x", 928.65, -1);
  await move("s", "z", 4084.6, -1);
  await expect(page.getByText("Lobby", { exact: true })).toBeVisible({ timeout: 20000 });
  await page.keyboard.press("f");
  await expect.poll(() => position("y"), { timeout: 90000 }).toBeLessThan(2);
  await expect(page.getByText("Floor 6", { exact: true })).toBeVisible({ timeout: 25000 });
  await page.screenshot({ path: info.outputPath("lift.png") });
  await page.reload();
  await expect(game).toHaveAttribute("data-mode", "foot", { timeout: 60000 });
});
