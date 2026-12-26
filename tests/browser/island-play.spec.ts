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
  await expect(canvas).toHaveAttribute("data-graphics", "balanced");
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-traffic")))
    .toBeGreaterThan(0);
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-residents")))
    .toBeGreaterThan(3);
  await expect(canvas).toHaveAttribute("data-density", "normal");
  await page.getByText("Enter", { exact: true }).tap();
  await expect(canvas).toHaveAttribute("data-mode", "boarding", {
    timeout: 30000,
  });
  await expect(canvas).toHaveAttribute("data-mode", "drive", {
    timeout: 120000,
  });
  await expect.poll(async () => Number(await canvas.getAttribute("data-rpm")), {
    timeout: 20000,
  }).toBeGreaterThan(0);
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
  test.setTimeout(360000);
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.text().includes("Shader Error")) errors.push(msg.text());
  });
  await page.goto("/");
  await page.locator('a[href="#west-island"]').click();
  await page
    .getByRole("button", { name: "Explore West Island" })
    .tap({ timeout: 60000 });
  const canvas = page.locator("canvas[data-mode]");
  await expect(canvas).toHaveAttribute("data-mode", "foot", { timeout: 60000 });
  await page.getByText("Map & pause").tap();
  const graphics = page.getByRole("combobox", { name: "Graphics" });
  await expect(graphics).toHaveValue("balanced");
  await page
    .getByRole("combobox", { name: "Street activity" })
    .selectOption("busy");
  await graphics.selectOption("high");
  await page.getByText("Start in 601").tap();
  await expect(canvas).toHaveAttribute("data-graphics", "high", {
    timeout: 35000,
  });
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-y")), {
      timeout: 30000,
    })
    .toBeGreaterThan(18);
  await page.getByText("Map & pause").tap();
  await expect(canvas).toHaveAttribute("data-density", "busy");
  await expect(canvas).toHaveAttribute("data-traffic", "0");
  await graphics.selectOption("balanced");
  await page.getByText("Resume", { exact: true }).tap();
  await expect(canvas).toHaveAttribute("data-graphics", "balanced", {
    timeout: 35000,
  });
  expect(errors).toEqual([]);
  await page.keyboard.down("w");
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-z")), {
      timeout: 140000,
    })
    .toBeGreaterThan(4086.55);
  await page.keyboard.up("w");
  await page.keyboard.press("r");
  await expect(page.getByText("Enter", { exact: true })).toBeVisible({
    timeout: 25000,
  });
});

test("Play Kalos launches the player straight into the island with audible footsteps", async ({page}, info) => {
  test.setTimeout(180000);
  const failures: string[] = [];
  page.on("pageerror", error => failures.push(error.message));
  page.on("response", r => {
    if (r.status() >= 400 && r.url().includes("/kalagun/")) failures.push(r.url());
  });
  await page.goto("http://127.0.0.1:4174/");
  await page.getByRole("link", { name: /Play Kalos/ }).click();
  const canvas = page.locator("canvas[data-mode]");
  await expect(canvas).toHaveAttribute("data-mode","foot", {timeout: 60000});
  await page.screenshot({path: info.outputPath("arrival.png")});
  await page.keyboard.down("q");
  await expect(canvas).toHaveAttribute("data-motion","StepL", {timeout: 30000});
  await expect.poll(async () => Number(await canvas.getAttribute("data-footfalls")), {timeout: 30000}).toBeGreaterThan(0);
  await page.keyboard.up("q");
  await page.keyboard.press("Escape");
  await page.getByRole("slider",{name: "Volume"}).fill("35", {timeout: 25000});
  await page.getByRole("button",{name: "Main menu", exact:true}).click();
  await expect(page.getByRole("link",{name: /Play Kalos/})).toBeVisible();
  expect(failures).toEqual([]);
});
