import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  launchOptions: { args: ["--disable-webgl"] },
});

test("West Island switches perspective, braces a carbine, fires and returns to fists", async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator('a[href="#west-island"]').click();
  await page
    .getByRole("button", { name: "Explore West Island" })
    .tap({ timeout: 60000 });
  const game = page.getByLabel("West Island free roam");
  const state = (key: string, value: string) =>
    expect(game).toHaveAttribute("data-" + key, value, { timeout: 30000 });
  await state("mode", "foot");
  await state("view", "third");
  await page.keyboard.press("5");
  await state("motion-take", "ArmedIdle");
  await page.getByRole("button", { name: "Switch camera" }).tap();
  await state("view", "first");
  await page.keyboard.down("z");
  await page.keyboard.down("c");
  await state("motion-take", "LowReady");
  await state("motion-source", "280");
  await page.keyboard.down("w");
  await state("motion-take", "LowAdvance");
  await page.keyboard.up("w");
  await page.keyboard.up("c");
  await page.keyboard.down("a");
  await state("motion-take", "GunLeft");
  await page.keyboard.up("a");
  await page.keyboard.press("j");
  await expect(page.locator(".westPlay aside")).toContainText("96%", {
    timeout: 30000,
  });
  await page.keyboard.up("z");
  await page.keyboard.press("b");
  await state("view", "third");
  await page.keyboard.press("x");
  await expect(page.locator(".westPlay aside")).not.toContainText("Carbine", {
    timeout: 30000,
  });
  await page.keyboard.down("l");
  const boxing = existsSync("src/gameplay/kalagun/cast/mixamo-v1.local.bin");
  await state("motion-take", boxing ? "FightGuard" : "Check");
  if (boxing) await state("motion-source", "365");
  await page.keyboard.up("l");
  expect(errors).toEqual([]);
});
