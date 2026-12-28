import { test, expect } from "@playwright/test";

test.use({
  viewport: { width: 820, height: 410 },
  hasTouch: true,
  launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
});

test("Play Kalos uses the supplied seat tracks for a complete car handoff", async ({ page }, info) => {
  test.skip(!process.env.KALOS_SEATS_V1, "Requires the optional seat supplement");
  test.setTimeout(540000);
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto("http://127.0.0.1:4174/");
  await page.getByRole("link", {name: /Play Kalos/}).tap();
  const car = page.getByLabel("West Island free roam");
  const state = (name: string, value: string) =>
    expect(car).toHaveAttribute("data-" + name, value, {timeout: 120000});
  const tap = (name: string) => page.getByRole("button", {name, exact: true}).tap({timeout: 60000});
  await state("cabin", "fbx");
  await state("mode", "foot");
  await tap("Enter");
  await state("mode", "boarding");
  await page.screenshot({path: info.outputPath("boarding.png")});
  await state("mode", "drive");
  await tap("Pick up");
  await state("passenger", "seated");
  await tap("Rear pickup");
  await state("rear-passenger", "seated");
  await state("passenger", "seated");
  await page.screenshot({path: info.outputPath("seated.png")});
  await tap("Drop off");
  await state("passenger", "none");
  await tap("Rear drop");
  await state("rear-passenger", "none");
  await tap("Exit");
  await state("mode", "boarding");
  await state("mode", "foot");
  expect(errors).toEqual([]);
});
