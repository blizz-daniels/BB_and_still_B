import { expect, test } from "@playwright/test";
test.use({
  viewport: { width: 842, height: 450 },
  hasTouch: true,
  launchOptions: {
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  },
});
test("street GPS follows a tapped landmark and ignores pan and pinch gestures", async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:4174/#new");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Map & pause").tap({ timeout: 90000 });
  const map = page.getByLabel("Local isometric map");
  await expect(map).toHaveAttribute("data-span", "205");
  const initial = await map.getAttribute("data-center");
  const box = (await map.boundingBox())!;
  const x = box.x + box.width * 0.5,
    y = box.y + box.height * 0.51;
  // Road 8 arrival looking at the motor park on the original 205 m map.
  await page.touchscreen.tap(x + box.width * 0.201, y - box.width * 0.231);
  const panel = page.locator(".gpsSummary");
  await expect(panel).toContainText("Motor park");
  await expect(panel).toContainText("Left");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 76, y + 33, { steps: 4 });
  await page.mouse.up();
  await expect(map).not.toHaveAttribute("data-center", initial!);
  await page.mouse.wheel(0, 220);
  await expect
    .poll(async () => Number(await map.getAttribute("data-span")))
    .toBeGreaterThan(205);
  await button("Recenter on player").click();
  await expect(map).toHaveAttribute("data-center", initial!);
  const cdp = await page.context().newCDPSession(page);
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd",
    ps: number[][],
  ) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: ps.map(([u, v], id) => ({ x: u!, y: v!, id })),
    });
  await touch("touchStart", [[x, y]]);
  await touch("touchMove", [[x - 77, y + 38]]);
  await touch("touchEnd", []);
  await expect(map).not.toHaveAttribute("data-center", initial!);
  await touch("touchStart", [
    [x - 70, y],
    [x + 70, y],
  ]);
  await touch("touchMove", [
    [x - 35, y],
    [x + 35, y],
  ]);
  await touch("touchEnd", []);
  await expect
    .poll(async () => Number(await map.getAttribute("data-span")))
    .toBeGreaterThan(350);
  await cdp.detach();
  await expect(panel).toContainText("Motor park");
  await button("Show district").click();
  await expect(button("Zoom out")).toBeDisabled();
  await button("Show route").click();
  await expect(button("Zoom out")).toBeEnabled();
  await button("Resume").click();
  const guide = page.locator(".westGuide");
  await expect(guide).toContainText("Motor park");
  const start = await guide.textContent();
  await page.keyboard.down("w");
  await expect(guide).not.toHaveText(start!, { timeout: 45000 });
  await page.keyboard.up("w");
  await button("Map & pause").tap();
  await expect(map).toHaveAttribute("data-span", "205");
  await button("Clear route").click();
  await button("Resume").click();
  await expect(guide).toHaveCount(0);
  expect(errors).toEqual([]);
});
