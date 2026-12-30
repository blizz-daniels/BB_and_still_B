import { test, expect } from "@playwright/test";
for (const touch of [true, false])
  test(
    touch ? "Touch layout persists" : "Desktop HUD recovery",
    async ({ browser }) => {
      test.setTimeout(360000);
      const p = await browser.newPage({
        viewport: touch
          ? { width: 844, height: 390 }
          : { width: 1152, height: 648 },
        hasTouch: touch,
      });
      const errors: string[] = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto("http://127.0.0.1:4174/");
      await expect(p.locator(".menu-row")).toHaveCount(1);
      await p.getByText("START GAME", { exact: true }).click();
      const radar = p.locator(".streetRadar");
      await radar.waitFor({ timeout: 120000 });
      await expect(p.locator(".koKey.Hit")).toHaveCount(touch ? 1 : 0);
      if (!touch) {
        await p.keyboard.press("F2");
        await expect(p.locator(".koRestore")).toBeVisible({ timeout: 30000 });
        await p.keyboard.press("F2");
      }
      await radar.click({ timeout: 60000 });
      await p.getByRole("button", { name: "Controls", exact: true }).click();
      await p.getByText("Edit driving").click();
      await p.locator(".koEdit select").first().selectOption("Compact");
      await p.getByText("Save", { exact: true }).click();
      await p.getByText("Edit driving").click();
      await expect(p.locator(".koEdit input").first()).toHaveValue("55");
      await p.getByText("Cancel").click();
      await p.locator(".koNav").getByText("HUD").click();
      await p.locator(".koRow select").first().selectOption("Cinematic");
      await p.locator(".koResume").click();
      await expect(p.locator(".koRestore")).toBeVisible({ timeout: 30000 });
      expect(errors).toEqual([]);
      await p.close();
    },
  );
