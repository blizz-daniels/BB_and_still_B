import { test, expect } from "@playwright/test";
test.use({
  viewport: { width: 820, height: 410 },
  hasTouch: true,
  launchOptions: {
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  },
});
test("West Island joystick and keyboard share the same local movement frame", async ({
  page,
  browserName,
}) => {
  test.setTimeout(240000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator('a[href="#west-island"]').click();
  await page
    .getByRole("button", { name: "Explore West Island" })
    .tap({ timeout: 60000 });
  const game = page.locator("canvas[data-mode]");
  const facing = (value: string) =>
    expect(game).toHaveAttribute("data-direction", value, { timeout: 30000 });
  await expect(game).toHaveAttribute("data-mode", "foot", { timeout: 60000 });
  const pad = page.getByRole("group", { name: "Movement joystick" });
  await expect(pad).toBeVisible();
  const box = (await pad.boundingBox())!;
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2,
    r = box.width * 0.35;
  if (browserName === "chromium") {
    // Exercise real pointer capture through an emulated touch drag and release.
    const session = await page.context().newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: x + r, y }],
    });
    await facing("right");
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x - r, y: y - r }],
    });
    await facing("forward-left");
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await session.detach();
  } else {
    await page.mouse.move(x + r, y);
    await page.mouse.down();
    await facing("right");
    await page.mouse.move(x - r, y - r);
    await facing("forward-left");
    await page.mouse.up();
  }
  await facing("idle");
  await page.keyboard.down("d");
  await page.keyboard.down("w");
  await facing("forward-right");
  await page.keyboard.up("d");
  await page.keyboard.up("w");
  await facing("idle");
  await page.keyboard.down("s");
  await facing("back");
  const towardCamera = async () => Math.cos(Number(await game.getAttribute("data-facing")));
  await expect.poll(towardCamera, {timeout:30000}).toBeLessThan(-0.99);
  await expect(game).toHaveAttribute("data-take","Stroll",{timeout:30000});
  await page.keyboard.up("s");
  await facing("idle");
  expect(await towardCamera()).toBeLessThan(-0.99);
  expect(errors).toEqual([]);
});
