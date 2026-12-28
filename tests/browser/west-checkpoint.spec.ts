import { chromium, expect, test } from "@playwright/test";

test("West Island restores a pin and clock after closing the browser", async ({}, info) => {
  test.setTimeout(240000);
  const profile = info.outputPath("island-profile");
  let car = "";
  for (const restore of [false, true]) {
    const browser = await chromium.launchPersistentContext(profile, {
      args: ["--use-angle=swiftshader","--enable-unsafe-swiftshader"],
      viewport: { width:820, height:410 },
    });
    try {
      const page = browser.pages()[0]!;
      await page.goto("http://127.0.0.1:4174/");
      await page.getByRole("link",{name:/Play Kalos/}).click();
      const canvas = page.locator("canvas[data-mode=foot]");
      await expect(canvas).toHaveAttribute("data-grounded","true",{timeout:60000});
      const pause = () => page.getByText("Map & pause").click();
      const resume = () => page.getByText("Resume",{exact:true}).click();
      await pause();
      if (!restore) {
        await page.getByRole("combobox",{name:"Pin"}).selectOption({index:1});
        await page.getByLabel("Time of day").selectOption("1340");
        await resume();
        await expect(canvas).toHaveAttribute("data-time",/^22:/,{timeout:30000});
        await pause();
        car = (await canvas.getAttribute("data-personal-z"))!;
        await page.getByText("Save West Island",{exact:true}).click();
        await expect(page.getByRole("status")).toContainText("West Island saved");
        await page.getByText("Save & ride to Mega Park").click();
        await expect(page.locator("canvas[data-tour=park]")).toBeVisible({timeout:60000});
        await page.getByText("Explore Kalagun",{exact:true}).click();
        await expect(page.locator("canvas[data-district=kalagun]")).toBeVisible({timeout:90000});
        await expect(page.getByText(/Start the day|Track current errand/)).toHaveCount(0);
      } else {
        await page.getByText("Restore West Island",{exact:true}).click();
        await expect(page.getByRole("status")).toContainText("West Island restored");
        await resume();
        await expect(canvas).toHaveAttribute("data-time",/^22:/,{timeout:30000});
        await expect(canvas).toHaveAttribute("data-personal-z",car);
        await expect(page.locator(".westGuide")).toContainText("West Island Hospital",{timeout:30000});
      }
    } finally { await browser.close(); }
  }
});
