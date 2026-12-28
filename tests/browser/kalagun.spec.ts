import { expect, test } from "@playwright/test";
test.use({
  launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
  viewport: { width: 960, height: 540 },
});
test("Road 8 is part of Kalos free roam and keeps purchases through travel",async({page})=>{
  test.setTimeout(240000);
  const errors:string[]=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  await page.goto("http://127.0.0.1:4174/");
  await page.getByRole("link",{name:/Road 8 market/}).click();
  const canvas=page.locator("canvas[data-mode]");
  await expect(canvas).toHaveAttribute("data-district","kalagun",{timeout:90000});
  await expect(page.getByText(/Start the day|Track current errand|Chapter One/)).toHaveCount(0);
  await page.keyboard.down("w");
  await page.keyboard.down("d");
  const buy=page.getByRole("button",{name:/^(?:F · )?Buy$/});
  await buy.waitFor({timeout:60000});
  await page.keyboard.up("d");
  await page.keyboard.up("w");
  await page.keyboard.press("f");
  await expect(canvas).toHaveAttribute("data-items","1",{timeout:20000});
  const radar=page.getByRole("button",{name:"Map & pause",exact:true});
  await radar.click();
  await expect(page.getByLabel("Local isometric map")).toBeVisible();
  await page.getByRole("button",{name:"Zoom in"}).click();
  await expect(page.getByRole("button",{name:"Reset zoom"})).toHaveText("115 m");
  await page.getByRole("combobox",{name:"Places",exact:true}).selectOption("Stalls");
  await page.getByRole("combobox",{name:"Pin",exact:true}).selectOption({index:1});
  await page.getByRole("button",{name:"Resume"}).click();
  await expect(page.locator(".westGuide")).toContainText("m",{timeout:20000});
  const cash=await canvas.getAttribute("data-cash");
  expect(Number(cash)).toBeLessThan(1000);
  for(const [destination,district] of [["West Island","west"],["Kalagun","kalagun"]] as const){
    await page.keyboard.press("m");
    await page.getByRole("button",{name:"Travel to "+destination}).click();
    await expect(canvas).toHaveAttribute("data-district",district,{timeout:50000});
    await expect(radar).toBeVisible();
    await expect(page.locator(".westGuide")).toHaveCount(0);
    await expect(canvas).toHaveAttribute("data-items","1");
    expect(await canvas.getAttribute("data-cash")).toBe(cash);
  }
  expect(errors).toEqual([]);
});

// Preserve coverage for the suspended chapter until campaign play returns.
test.describe.skip("Archived story entry and checkpoints",()=>{
for (const edition of [4173, 4174]) {
  test("Kalagun chapter continues in a new tab on " + edition, async ({ page, context }) => {
    test.setTimeout(75000);
    const origin = "http://127.0.0.1:" + edition;
    const outside: string[] = [];
    context.on("request", (r) => {
      if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== origin) outside.push(r.url());
    });
    await page.goto(origin);
    await page.getByRole("link", { name: /New Game/ }).click();
    await page.getByRole("button", { name: /Start the day/ }).click();
    const canvas = page.locator("canvas[data-district=kalagun]");
    await expect(canvas).toHaveAttribute("data-pose", /charles/);
    await expect(canvas).toHaveAttribute("data-stats", /"rigs":\["KoK-22","KoK-22"\]/);
    await page.keyboard.press("q");
    await expect(page.getByText(/^Reggie\s+₦/)).toBeVisible();
    await expect(canvas).toHaveAttribute("data-pose", /reggie/, { timeout: 20000 });
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Kalos Capital map" }).click();
    const capital = page.frameLocator('iframe[title="Kalos Capital atlas"]');
    await expect(capital.locator("#chart")).toBeVisible();
    await expect(capital.locator("#locate")).toBeHidden();
    await capital.locator("#back").click();
    await page.getByRole("button", { name: "Disconnect grid" }).click();
    await expect(page.getByRole("button", { name: "Restore grid" })).toBeVisible();
    await expect(page).toHaveURL(/#day\/[a-f0-9-]+$/);
    await page.getByRole("button", { name: /Save & exit/ }).click();
    await expect(page.getByRole("link", { name: /Continue Game/ })).toBeVisible();
    await page.close();
    const second = await context.newPage();
    await second.goto(origin);
    await second.getByRole("link", { name: /Continue Game/ }).click();
    await expect(second.locator("canvas")).toHaveAttribute("data-pose", /reggie/, { timeout: 20000 });
    await expect(second.locator("canvas")).toHaveAttribute("data-stats", /"lamp":false/);
    await expect(second.getByRole("button", { name: /Start the day/ })).toHaveCount(0);
    await second.keyboard.press("j");
    await expect(second.getByRole("dialog")).toContainText("₦700");
    expect(outside).toEqual([]);
  });
}
test("missing companion can be restored and retried", async ({ page }) => {
  test.setTimeout(60000);
  const path = "**/corner-grocer.kok-building.json";
  await page.route(path, (r) => r.fulfill({ status: 404, body: "" }));
  await page.goto("/");
  await page.getByRole("link", { name: /New Game/ }).click();
  await expect(page.getByRole("alert")).toContainText("metadata missing", { timeout: 20000 });
  await page.unroute(path);
  await page.getByRole("button", { name: "Retry" }).click();
  await expect(page.getByRole("button", { name: /Start the day/ })).toBeVisible({ timeout: 20000 });
});
test("displays write failures while keeping the playable session", async ({ page }) => {
  test.setTimeout(60000);
  await page.addInitScript(() =>
    Object.defineProperty(window, "indexedDB", {
      get() {
        return undefined;
      },
    }),
  );
  await page.goto("/");
  await page.getByRole("link", { name: /New Game/ }).click();
  await page.getByRole("button", { name: /Start the day/ }).click();
  await expect(page.getByRole("alert")).toContainText("Unsaved");
  await page.keyboard.press("q");
  await expect(page.getByText(/^Reggie\s+₦/)).toBeVisible();
  await expect(page.locator("canvas")).toHaveAttribute("data-pose", /reggie/, { timeout: 20000 });
});

test("isometric route planner keeps the two friends' pins separate", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("http://127.0.0.1:4174");
  await page.getByRole("link", { name: /New Game/ }).click();
  await page.getByRole("button", { name: /Start the day/ }).click();
  const canvas = page.locator("canvas[data-pose]");
  await expect(canvas).toHaveAttribute("data-pose", /charles/, { timeout: 20000 });
  const atlas = page.frameLocator('iframe[title="Kalagun atlas"]');
  const stops = atlas.locator("#stopList > div");
  const open = async () => {
    await page.keyboard.press("m");
    await expect(atlas.locator("#go")).toBeVisible({ timeout: 12000 });
  };
  const exit = async () => {
    await atlas.locator("#go").click();
    await expect(page.locator("iframe")).toHaveCount(0);
  };
  await open();
  for (const [id, name] of [
    ["NH-054", "New Haven Police"],
    ["NH-063", "New Haven Fire Station"],
    ["NH-051", "Kalagun General Hospital"],
  ] as const) {
    await atlas.locator(`[data-code="${id}"]`).first().click();
    await expect(stops).toContainText(name);
    await atlas.locator("#clear").click();
  }
  await atlas.locator("[data-code=shop]").first().click();
  await atlas.locator("[data-code=works]").first().click();
  await expect(stops).toHaveCount(2);
  await stops.first().locator("button").last().click();
  await expect(stops).toHaveCount(1);
  await exit();
  await page.keyboard.press("q");
  await expect(page.getByText(/^Reggie\s+₦/)).toBeVisible();
  await expect(canvas).toHaveAttribute("data-pose", /reggie/, { timeout: 20000 });
  await open();
  await expect(stops).toHaveCount(0);
  await exit();
  await page.keyboard.press("q");
  await expect(page.getByText(/^Charles\s+₦/)).toBeVisible();
  await expect(canvas).toHaveAttribute("data-pose", /charles/, { timeout: 20000 });
  await open();
  await expect(stops).toContainText("Sodiq");
  await atlas.locator("#clear").click();
  await expect(stops).toHaveCount(0);
  await exit();
});

});
