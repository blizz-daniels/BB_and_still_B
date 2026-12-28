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
  await expect(canvas).toHaveAttribute("data-mode", "foot", { timeout: 90000 });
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

test("touch map pins a service entrance and keeps the clock independent of rain", async ({
  page,
}) => {
  test.setTimeout(240000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.text().includes("Shader Error")) errors.push(m.text());
  });
  await page.goto("/");
  await page.locator('a[href="#west-island"]').click();
  await page
    .getByRole("button", { name: "Explore West Island" })
    .tap({ timeout: 80000 });
  const canvas = page.locator("canvas[data-mode]");
  await expect(canvas).toHaveAttribute("data-mode", "foot", { timeout: 90000 });
  await page.getByText("Map & pause").tap();
  const pin = page.getByRole("combobox", { name: "Pin" });
  await expect(pin.locator("option")).toHaveCount(4);
  await pin.selectOption({ index: 1 });
  await expect(page.getByLabel("Local isometric map")).toHaveAttribute("data-route", /^(?:[2-9]|[1-9]\d+)$/);
  await expect(page.getByRole("button", { name: "Show route" })).toBeVisible();
  await page
    .getByRole("combobox", { name: "Time of day" })
    .selectOption("1340");
  await page.getByRole("combobox", { name: "Weather" }).selectOption("rain");
  await page.getByText("Resume", { exact: true }).tap();
  await expect(canvas).toHaveAttribute("data-time", /^22:/, { timeout: 60000 });
  await expect(page.locator(".westGuide")).toContainText(
    "West Island Hospital",
    { timeout: 30000 },
  );
  await page.getByText("Map & pause").tap();
  const t = await canvas.getAttribute("data-time");
  await page.getByRole("combobox", { name: "Places" }).selectOption("Food");
  await expect(pin.locator("option")).toHaveCount(68);
  expect(await canvas.getAttribute("data-time")).toBe(t);
  expect(errors).toEqual([]);
});

test("touch action panel switches equipment and returns to exploration", async ({
  page,
}) => {
  test.setTimeout(210000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator('a[href="#west-island"]').click();
  await page
    .getByRole("button", { name: "Explore West Island" })
    .tap({ timeout: 85000 });
  const game = page.locator("canvas[data-mode]");
  await expect(game).toHaveAttribute("data-mode", "foot", { timeout: 90000 });
  await page
    .getByRole("button", { name: "Actions", exact: true })
    .tap({ timeout: 30000 });
  await page
    .getByRole("button", { name: "Next device" })
    .tap({ timeout: 30000 });
  await expect(page.locator(".westPlay aside")).toContainText("Street Bat", {
    timeout: 30000,
  });
  await page.keyboard.press("Digit4");
  await expect(page.locator(".westPlay aside")).toContainText("Spark Pistol", {
    timeout: 30000,
  });
  await expect(
    page.getByRole("button", { name: "Fire", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Holster device" })
    .tap({ timeout: 30000 });
  await expect(page.getByRole("button", { name: "Light attack" })).toBeVisible({
    timeout: 30000,
  });
  await page
    .getByRole("button", { name: "Explore", exact: true })
    .tap({ timeout: 30000 });
  await expect(page.locator(".wPad.right")).toHaveCount(1);
  expect(errors).toEqual([]);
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
  await page.keyboard.down("a");
  await expect(canvas).toHaveAttribute("data-direction","left", {timeout: 30000});
  await expect.poll(async () => Number(await canvas.getAttribute("data-footfalls")), {timeout: 30000}).toBeGreaterThan(0);
  await page.keyboard.up("a");
  await page.keyboard.press("Escape");
  const map = page.getByRole("dialog", { name: "Island map" });
  await expect(map).toContainText("A / D · Turn and move");
  await expect(map).toContainText("Q · Dodge");
  await expect(map).toContainText("E · Pick up");
  const volume = map.getByRole("slider", { name: "Volume" });
  await volume.fill("35", { timeout: 25000 });
  await volume.press("ArrowRight");
  await expect(volume).toHaveValue("36");
  await page.screenshot({ path: info.outputPath("map.png") });
  await page.getByRole("button",{name: "Main menu", exact:true}).click();
  await expect(page.getByRole("link",{name: /Play Kalos/})).toBeVisible();
  expect(failures).toEqual([]);
});
