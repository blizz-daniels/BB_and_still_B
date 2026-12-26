import { test, expect } from "@playwright/test";
test.use({
  launchOptions: {args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]},
  viewport: {width:720,height:404}
});
test("West Island ride runs, pauses, restarts and returns to the menu", async ({page}) => {
  test.setTimeout(240000);
  await page.goto("/");
  await page.locator('a[href="#west-island"]').click();
  const car = page.locator("canvas[data-meters]");
  await expect(car).toHaveAttribute("data-meters","0.00",{timeout:60000});
  const picker = page.getByLabel("Vehicle", {exact:true});
  await expect(picker.locator("optgroup")).toHaveCount(5);
  await expect(picker.locator("option")).toHaveCount(100);
  for (const id of [0, 39, 55, 67, 99, 21]) {
    await picker.selectOption(String(id));
    await expect(car).toHaveAttribute("data-model","WI-"+String(id+1).padStart(3,"0"),{timeout:15000});
  }
  await page.getByText("Ride",{exact:true}).click();
  await expect.poll(async () => Number(await car.getAttribute("data-meters")), {timeout:30000}).toBeGreaterThan(1);
  await page.getByText("Pause",{exact:true}).click();
  const meters = await car.getAttribute("data-meters");
  const frame = page.frameLocator('iframe[title="West Island map"]');
  await page.getByRole("button",{name:"Street guide",exact:true}).click();
  await expect(frame.locator("#count")).toHaveText(/^[5-9]\d{2} buildings$/);
  await frame.locator("#old").click();
  await expect(frame.locator("#count")).toHaveText(/^1\d{3} buildings$/);
  await expect(frame.locator("#car")).toBeHidden();
  await frame.locator("#west").click();
  await frame.getByText("Plan",{exact:true}).click();
  await expect(frame.locator("#flat")).toHaveAttribute("aria-pressed","true");
  await frame.locator("#menu").click();
  await frame.getByRole("searchbox").fill("clinic");
  await frame.locator("#list button").first().click();
  await frame.locator("#car").click();
  await frame.getByText("Back",{exact:true}).click();
  await expect(car).toHaveAttribute("data-meters",meters!);
  await page.getByText("Resume",{exact:true}).click();
  await expect.poll(async()=>Number(await car.getAttribute("data-meters")),{timeout:15000}).toBeGreaterThan(Number(meters));
  await page.keyboard.press("m");
  const capital=page.frameLocator('iframe[title="Kalos Capital atlas"]');
  await expect(capital.locator("#chart")).toHaveAttribute("data-car","visible",{timeout:20000});
  await capital.locator('[data-n="3"]').click();
  await expect(capital.locator('[data-n="3"]')).toHaveAttribute("aria-pressed","true");
  await capital.locator("#locate").click();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog")).toBeHidden();
  await page.getByText("Camera",{exact:true}).click();
  await page.getByText("Restart",{exact:true}).click();
  await expect(car).toHaveAttribute("data-meters","0.00",{timeout:15000});
  await page.getByRole("button",{name:"Old Town",exact:true}).click();
  await expect(page.locator(".westStatus")).toContainText("Old Town",{timeout:20000});
  await page.getByRole("button",{name:"Pause",exact:true}).click();
  await page.getByRole("button",{name:"Street guide",exact:true}).click();
  await expect(frame.locator("#old")).toHaveAttribute("aria-pressed","true");
  await expect(frame.locator("#car")).toBeVisible();
  await frame.getByText("Back",{exact:true}).click();
  await page.getByRole("button",{name:"University Hill",exact:true}).click();
  await expect(car).toHaveAttribute("data-district","University Hill",{timeout:30000});
  await page.getByRole("button",{name:"Map",exact:true}).click();
  await expect(capital.locator("#chart")).toHaveAttribute("data-car","visible",{timeout:20000});
  const pausedAt=await car.getAttribute("data-meters");
  await capital.locator("#locate").click();
  await capital.locator("#back").click();
  await expect(car).toHaveAttribute("data-meters",pausedAt!);
  await page.getByText("Menu",{exact:true}).click();
  await expect(page.locator('a[href="#west-island"]')).toBeVisible();
});
