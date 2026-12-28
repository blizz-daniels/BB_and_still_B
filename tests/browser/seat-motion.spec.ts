import { test, expect } from "@playwright/test";

test.use({
  viewport: { width: 820, height: 410 },
  hasTouch: true,
  launchOptions: {
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  },
});

test("Play Kalos uses the supplied seat tracks for a complete car handoff", async ({
  page,
}, info) => {
  test.setTimeout(540000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:4174/");
  await page.getByRole("link", { name: /Play Kalos/ }).tap();
  const car = page.getByLabel("West Island free roam");
  const state = (name: string, value: string) =>
    expect(car).toHaveAttribute("data-" + name, value, { timeout: 120000 });
  const tap = (name: string) =>
    page.getByRole("button", { name, exact: true }).tap({ timeout: 60000 });
  await state("cabin", "glb");
  await state("mode", "foot");
  await state("animation-set", "kala-glb-v2");
  const history = await car.evaluateHandle((canvas) => {
    const changes: string[] = [];
    const observer = new MutationObserver(() => {
      const id = canvas.getAttribute("data-motion-source");
      if (id && changes.at(-1) !== id) changes.push(id);
    });
    observer.observe(canvas, {
      attributes: true,
      attributeFilter: ["data-motion-source"],
    });
    return { changes, observer };
  });
  await tap("Enter");
  await state("mode", "boarding");
  await page.screenshot({ path: info.outputPath("boarding.png") });
  await state("mode", "drive");
  await tap("Pick up");
  await state("passenger", "seated");
  await tap("Rear pickup");
  await state("rear-passenger", "seated");
  await state("passenger", "seated");
  await page.screenshot({ path: info.outputPath("seated.png") });
  await tap("Drop off");
  await state("passenger", "none");
  await tap("Rear drop");
  await state("rear-passenger", "none");
  await tap("Exit");
  await state("mode", "boarding");
  await state("mode", "foot");
  const observed = await history.evaluate(({ changes, observer }) => {
    observer.disconnect();
    return changes;
  });
  const first = observed.indexOf("49");
  expect(first).toBeGreaterThanOrEqual(0);
  expect(observed.slice(first, first + 6)).toEqual([
    "49",
    "32",
    "19",
    "61",
    "36",
    "21",
  ]);
  expect(errors).toEqual([]);
});
