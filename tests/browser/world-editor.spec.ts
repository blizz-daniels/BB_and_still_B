import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { compileWorld } from "../../src/world/compile-world";
import { readWorldBlueprint } from "../../src/world/world-blueprint";

test.use({ actionTimeout: 12_000, launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } });
test.describe.configure({ timeout: 60_000 });

test("edits terrain, constructs a road with the pointer and reloads the saved district", async ({ page }, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("link", { name: "World Editor" }).click();
  await expect(page.getByRole("heading", { name: "World Editor" })).toBeVisible();
  const viewport = page.getByLabel("World viewport", { exact: true });
  const fingerprint = page.getByLabel("Blueprint fingerprint");
  const initial = await fingerprint.textContent();
  await page.getByRole("button", { name: "Terrain", exact: true }).click();
  await page.getByLabel("Node height (m)", { exact: true }).fill("1.75");
  await page.getByRole("button", { name: "Apply height", exact: true }).click();
  await expect(page.getByText("Terrain node 0, 0 set to 1.75 m.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Plan view", exact: true }).click();
  await page.getByRole("button", { name: "Road", exact: true }).click();
  const box = await viewport.boundingBox();
  if (!box) throw new Error("World viewport is not visible");
  await page.mouse.click(box.x + box.width * 0.43, box.y + box.height * 0.55);
  await expect(page.getByRole("button", { name: "Cancel first point" })).toBeVisible();
  await page.mouse.click(box.x + box.width * 0.48, box.y + box.height * 0.58);
  await expect(page.getByText("Road added.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "District", exact: true }).click();
  await page.getByRole("combobox", { name: "Land use", exact: true }).selectOption("Residential");
  await page.getByRole("button", { name: "Add district", exact: true }).click();
  await expect(page.getByText("District added.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Marker", exact: true }).click();
  await page.getByRole("combobox", { name: "Marker type", exact: true }).selectOption("Utility node");
  await page.getByRole("button", { name: "Add marker", exact: true }).click();
  await expect(page.getByRole("checkbox", { name: "Planning overlays" })).toBeChecked();
  await page.getByRole("button", { name: "Save world", exact: true }).click();
  await expect(page.getByText("World saved as revision 1.")).toBeVisible();
  const saved = await fingerprint.textContent();
  expect(saved).not.toBe(initial);
  await page.reload();
  await expect(page.getByText("Saved · v1", { exact: true })).toBeVisible();
  await expect(fingerprint).toHaveText(saved ?? "");
  await expect(page.getByRole("button", { name: "Residential district", exact: true })).toBeVisible();
  expect(await viewport.evaluate((canvas: HTMLCanvasElement) => !!canvas.getContext("webgl2"))).toBe(true);
  await page.screenshot({ path: info.outputPath("world-editor.png"), fullPage: true });
  expect(errors).toEqual([]);
});

test("overrides an individual seeded placement and imports its blueprint in a fresh profile", async ({ page, browser, baseURL }, info) => {
  await page.goto("/#world");
  const search = page.getByRole("searchbox", { name: "Find a feature" });
  await search.fill("Market stall 1.1");
  await page.getByRole("button", { name: "Market stall 1.1", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Generated placement" })).toBeVisible();
  await page.getByLabel("Rotation (°)", { exact: true }).fill("65");
  await page.getByRole("button", { name: "Apply changes", exact: true }).click();
  await expect(page.getByText("Generated placement override applied.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Blueprint", exact: true }).click();
  await page.getByLabel("World seed", { exact: true }).fill("99907");
  await page.getByRole("button", { name: "Apply blueprint settings", exact: true }).click();
  await expect(page.getByText("Blueprint settings applied.", { exact: true })).toBeVisible();
  const fingerprint = await page.getByLabel("Blueprint fingerprint").textContent();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export blueprint", exact: true }).click();
  const path = info.outputPath("market-quarter.bbworld.json");
  await (await download).saveAs(path);
  const blueprint = readWorldBlueprint(JSON.parse(await readFile(path, "utf8")));
  expect(compileWorld(blueprint).fingerprint).toBe(fingerprint);
  expect(blueprint.overrides[0]?.transform?.yaw).toBe(65);

  const context = await browser.newContext({ baseURL });
  try {
    const rebuilt = await context.newPage();
    await rebuilt.goto("/#world");
    await expect(rebuilt.getByRole("button", { name: "Import blueprint" })).toBeEnabled();
    await rebuilt.getByTestId("world-import").setInputFiles(path);
    await expect(rebuilt.getByText(/Blueprint imported as a draft/)).toBeVisible();
    await expect(rebuilt.getByLabel("Blueprint fingerprint")).toHaveText(fingerprint ?? "");
    await rebuilt.getByRole("searchbox", { name: "Find a feature" }).fill("Market stall 1.1");
    await rebuilt.getByRole("button", { name: /Market stall 1.1/ }).click();
    await expect(rebuilt.getByLabel("Rotation (°)", { exact: true })).toHaveValue("65");
    await rebuilt.getByRole("button", { name: "Reset generated placement", exact: true }).click();
    await expect(rebuilt.getByText("Generated placement reset.", { exact: true })).toBeVisible();
    await expect(rebuilt.getByLabel("Rotation (°)", { exact: true })).not.toHaveValue("65");
  } finally {
    await context.close();
  }
});

test("pins an edited Asset Library asset into the world export and rejects an invalid import", async ({ page }, info) => {
  await page.goto("/#assets");
  await page.getByRole("button", { name: "New asset", exact: true }).click();
  await page.getByLabel("Asset name", { exact: true }).fill("Workshop Noticeboard");
  const id = await page.getByLabel("Asset ID").inputValue();
  await page.getByRole("button", { name: "Save revision", exact: true }).click();
  await expect(page.getByText("Saved revision 1.", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: /Back to menu/ }).click();
  await page.getByRole("link", { name: "World Editor" }).click();
  await page.getByRole("button", { name: "Place", exact: true }).click();
  await page.getByRole("combobox", { name: "Asset revision", exact: true }).selectOption(`${id}@1`);
  await page.getByRole("button", { name: "Add placement" }).click();
  await expect(page.getByText("Placement added.", { exact: true })).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export blueprint" }).click();
  const path = info.outputPath("pinned-world.bbworld.json");
  await (await download).saveAs(path);
  const exported = readWorldBlueprint(JSON.parse(await readFile(path, "utf8")));
  expect(exported.assets.find((asset) => asset.id === id)?.data.name).toBe("Workshop Noticeboard");
  expect(exported.placements.some((placement) => placement.asset === `${id}@1`)).toBe(true);
  const expected = compileWorld(exported).fingerprint;

  await page.getByTestId("world-import").setInputFiles({
    name: "broken.bbworld.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ ...exported, assets: [] })),
  });
  await expect(page.getByRole("alert")).toContainText("asset revision missing");
  await expect(page.getByLabel("Blueprint fingerprint")).toHaveText(expected);
});
