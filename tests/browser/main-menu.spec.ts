import { expect, test } from "@playwright/test";

test.use({
  launchOptions: {
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  },
});

test("launches locally with the live rooftop and opens credits from the keyboard", async ({
  page,
}, info) => {
  const errors: string[] = [];
  const remoteRequests: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (!request.url().startsWith("http://127.0.0.1:"))
      remoteRequests.push(request.url());
  });

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Kings of Kala" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Development tools" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Road 8 market/ }),
  ).toHaveAttribute("href", "#kalagun");
  await expect(
    page.getByText(/Continue Game|Chapter One|New Game/),
  ).toHaveCount(0);
  const scene = page.getByRole("img", { name: /Reggie sits beside Charles/ });
  await expect(scene).toHaveAttribute("data-ready", "true", { timeout: 30000 });
  await page.getByRole("button", { name: "Pause scene" }).click();
  await expect(
    page.getByRole("button", { name: "Resume scene" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Hide menu" }).click();
  await expect(page.getByRole("navigation", { name: "Main menu" })).toHaveCount(
    0,
  );
  await page.keyboard.press("Escape");
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("link", { name: "Play Kalos" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("link", { name: /Road 8 market/ })).toBeFocused();
  await expect
    .poll(() =>
      page.evaluate(
        () => performance.getEntriesByName("bb:app-ready")[0]?.duration ?? 0,
      ),
    )
    .toBeGreaterThan(0);
  await page.screenshot({
    path: info.outputPath("main-menu.png"),
    fullPage: true,
  });

  const credits = page.getByRole("button", { name: "Credits" });
  await credits.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Credits" })).toContainText(
    "Rooftop scene",
  );
  await page.keyboard.press("Escape");
  await expect(credits).toBeFocused();
  expect(errors).toEqual([]);
  expect(remoteRequests).toEqual([]);
});

test("restores settings on reload and applies both preferences", async ({
  page,
}, info) => {
  await page.goto("/");
  const settings = page.getByRole("button", { name: "Settings", exact: true });
  await settings.click();
  const main = page.getByRole("main");
  const textSize = page.getByLabel("Menu text size");
  const reduceMotion = page.getByLabel("Reduce menu motion");
  await textSize.selectOption("large");
  await reduceMotion.check();
  await page.getByRole("button", { name: "Apply settings" }).click();
  await expect(page.getByRole("dialog", { name: "Settings" })).toHaveCount(0);
  await expect(settings).toBeFocused();
  await expect(main).toHaveAttribute("data-text-size", "large");
  await expect(main).toHaveAttribute("data-reduced-motion", "true");

  await page.reload();
  await expect(main).toHaveAttribute("data-text-size", "large");
  await expect(main).toHaveAttribute("data-reduced-motion", "true");
  await settings.click();
  const dialog = page.getByRole("dialog", { name: "Settings" });
  await expect(dialog).toHaveCSS("animation-name", "none");
  await expect(textSize).toHaveValue("large");
  await expect(reduceMotion).toBeChecked();
  await page.screenshot({ path: info.outputPath("settings.png") });
  await page.getByRole("button", { name: "Restore defaults" }).click();
  await page.getByRole("button", { name: "Apply settings" }).click();
  await expect(main).toHaveAttribute("data-text-size", "standard");
  await expect(main).toHaveAttribute("data-reduced-motion", "false");
});

test("opens with defaults and reports a settings write failure when storage is blocked", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "indexedDB", {
      get: () => {
        throw new DOMException("Storage denied", "SecurityError");
      },
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("status")).toContainText("using defaults");
  await page.getByLabel("Menu text size").selectOption("large");
  await page.getByRole("button", { name: "Apply settings" }).click();
  await expect(page.getByRole("alert")).toContainText("Couldn’t save settings");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("main")).toHaveAttribute(
    "data-text-size",
    "standard",
  );
});

test("fits the development menu in a 720p viewport", async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Credits" })).toBeInViewport();
  await expect(
    page.getByText("Development build · Kalos Capital"),
  ).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
    720,
  );
  await page.screenshot({ path: info.outputPath("main-menu-720p.png") });
});

test("fits a narrow viewport and the player build omits studio destinations", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const sandboxRequests: string[] = [];
  page.on("request", (request) => {
    if (
      /protagonist|world-editor|asset-library|sandbox|rapier/i.test(
        new URL(request.url()).pathname,
      )
    )
      sandboxRequests.push(request.url());
  });
  await page.goto("http://127.0.0.1:4174/#assets");
  await expect(
    page.getByRole("heading", { name: "Kings of Kala" }),
  ).toBeVisible();
  await expect(page.locator(".rooftop")).toHaveAttribute("data-ready", "true", {
    timeout: 30000,
  });
  await expect(
    page.getByRole("link", { name: "Explore Kalagos" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Development tools" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Development Sandbox" }),
  ).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Asset Library" })).toHaveCount(
    0,
  );
  await page.goto("http://127.0.0.1:4174/#world");
  await expect(
    page.getByRole("button", { name: "Settings", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "World Editor" })).toHaveCount(0);
  await page.goto("http://127.0.0.1:4174/#characters");
  await expect(
    page.getByRole("link", { name: "Charles & Reggie" }),
  ).toHaveCount(0);
  expect(sandboxRequests).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await page.screenshot({
    path: info.outputPath("player-narrow.png"),
    fullPage: true,
  });
});

test("the rooftop poster and navigation survive a missing 3D context", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (
        this: HTMLCanvasElement,
        id: string,
        ...args: unknown[]
      ) {
        return id === "webgl2"
          ? null
          : Reflect.apply(original, this, [id, ...args]);
      },
    });
  });
  await page.goto("http://127.0.0.1:4174/");
  await expect(page.locator(".rooftop")).toHaveAttribute(
    "data-ready",
    "fallback",
  );
  await expect(page.locator(".sky-window")).toHaveCSS(
    "background-image",
    /sunset/,
  );
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
});
