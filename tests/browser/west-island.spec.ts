import { test, expect } from "@playwright/test";
test.use({
  launchOptions: {args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]},
  viewport: {width:720,height:404}
});
test("West Island ride runs, pauses, restarts and returns to the menu", async ({page}) => {
  test.setTimeout(120000);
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
  await page.getByText("Camera",{exact:true}).click();
  await page.getByText("Restart",{exact:true}).click();
  await expect(car).toHaveAttribute("data-meters","0.00",{timeout:15000});
  await page.getByText("Menu",{exact:true}).click();
  await expect(page.locator('a[href="#west-island"]')).toBeVisible();
});
