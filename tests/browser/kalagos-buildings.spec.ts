import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 720 }, launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } });
test.describe.configure({ timeout: 215_000 });

function district(page: Page) {
  const viewport = page.getByLabel("Market Quarter viewport");
  const map = page.getByRole("img", { name: /North-up minimap/ });
  const details = page.getByRole("complementary", { name: "Building details" });
  const button = (name: string) => page.getByRole("button", { name, exact: true });

  async function turn(pixels: number, heading: string) {
    await page.mouse.move(500, 345);
    await page.mouse.down();
    await page.mouse.move(500 + pixels, 345);
    await page.mouse.up();
    await expect(page.getByLabel(`View heading ${heading}`, { exact: true })).toBeVisible({ timeout: 12_000 });
  }

  async function walk(key: string, axis: "x" | "z", bound: number, fast = false) {
    const position = async () => Number(await map.getAttribute(`data-player-${axis}`));
    const increasing = bound > await position();
    await viewport.focus();
    if (fast) await page.keyboard.down("ShiftLeft");
    await page.keyboard.down(key);
    try {
      const current = expect.poll(position, { timeout: 29_000, intervals: [70, 140, 250] });
      if (increasing) await current.toBeGreaterThan(bound);
      else await current.toBeLessThan(bound);
    } finally {
      await page.keyboard.up(key);
      if (fast) await page.keyboard.up("ShiftLeft");
    }
  }

  async function ready() {
    await expect(page.getByRole("combobox", { name: "Destination" })).toBeEnabled({ timeout: 24_000 });
    await expect(viewport).toHaveAttribute("data-loaded-interiors", "0");
  }

  async function approachFlat() {
    await turn(75, "E");
    await walk("KeyW", "x", -21.0, true);
    await walk("KeyW", "x", -19.81);
    await turn(262, "S");
    await walk("KeyW", "z", 10.78, true);
  }

  async function openDoor() {
    await expect(button("Open door")).toBeEnabled();
    await viewport.focus();
    await page.keyboard.press("KeyE");
    await expect(viewport).toHaveAttribute("data-loaded-interiors", "1", { timeout: 20_000 });
  }

  return { viewport, details, button, turn, walk, ready, approachFlat, openDoor };
}

test("keeps tenancy, the light and the chair after leaving the flat and reloading", async ({ page }, info) => {
  const game = district(page);
  const { details, button, walk, viewport } = game;
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/#kalagos");
  await game.ready();
  await game.approachFlat();
  await expect(details).toContainText("Residence available");
  await button("Register as resident").click();
  await expect(details).toContainText("Residency saved.");
  await game.openDoor();
  await walk("KeyW", "z", 13.02);
  await expect(details).toHaveAttribute("data-indoors", "true");

  await walk("KeyD", "x", -20.45);
  await button("Switch light off").click();
  await expect(page.getByLabel("Room utilities")).toContainText("Light off");
  await walk("KeyA", "x", -19.30);
  await walk("KeyW", "z", 15.20);
  await button("Move chair by the window").click();
  await expect(details).toContainText("Chair position saved.");
  await page.screenshot({ path: info.outputPath("clockmaker-flat.png") });

  await walk("KeyD", "x", -19.62);
  await walk("KeyS", "z", 9.15, true);
  await expect(viewport).toHaveAttribute("data-loaded-interiors", "0");
  await page.reload();
  await game.ready();
  await game.approachFlat();
  await expect(details).toContainText("Charles");
  await game.openDoor();
  await walk("KeyW", "z", 13.05);
  await expect(page.getByLabel("Room utilities")).toContainText("Light off");
  await walk("KeyA", "x", -18.10);
  await expect(button("Return chair to the rug")).toBeVisible();
  expect(errors).toEqual([]);
});

test("streams the public shop on demand in the player build", async ({ page }, info) => {
  const game = district(page);
  const roomRequests: string[] = [];
  const external: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.pathname.includes("room-scene")) roomRequests.push(url.pathname);
    if (url.origin !== "http://127.0.0.1:4174") external.push(request.url());
  });
  await page.goto("http://127.0.0.1:4174/#kalagos");
  await game.ready();
  await game.turn(75, "E");
  await game.walk("KeyW", "x", -21.4, true);
  await game.walk("KeyW", "x", -20.23);
  await game.turn(-262, "N");
  await game.walk("KeyW", "z", -6.55, true);
  await expect(game.details).toContainText("Ade Provisions");
  await expect(game.details).toContainText("Public shop");
  expect(roomRequests).toHaveLength(0);
  await game.openDoor();
  await game.walk("KeyW", "z", -9.10);
  await expect(game.details).toHaveAttribute("data-indoors", "true");
  await expect(page.getByLabel("Room utilities")).toContainText("Light on");
  await page.screenshot({ path: info.outputPath("ade-provisions.png") });
  await game.walk("KeyS", "z", -3.75, true);
  await expect(game.viewport).toHaveAttribute("data-loaded-interiors", "0");
  expect(roomRequests).toHaveLength(1);
  expect(external).toEqual([]);
});
