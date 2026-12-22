import { expect, test } from "@playwright/test";
import { glb, riggedTriangle } from "../fixtures/glb";

test.use({
  actionTimeout: 12_000,
  launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
});
test.describe.configure({ timeout: 60_000 });

test("creates and edits an asset, reloads it and restores a revision without changing its ID", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Asset Library" }).click();
  await expect(page.getByRole("heading", { name: "Asset Library" })).toBeVisible();
  await page.getByRole("button", { name: "New asset" }).click();
  const name = page.getByLabel("Asset name", { exact: true });
  const assetId = await page.getByLabel("Asset ID").inputValue();
  const save = page.getByRole("button", { name: "Save revision" });
  await name.fill("Test Market Sign");
  await page.getByRole("button", { name: "Add box" }).click();
  await page.getByLabel("Component name").fill("Round post");
  await page.getByRole("combobox", { name: "Shape", exact: true }).selectOption("Cylinder");
  await expect
    .poll(async () => Number((await page.getByTestId("asset-triangles").textContent())?.replaceAll(",", "")))
    .toBeGreaterThan(24);
  await save.click();
  await expect(page.getByText("Saved revision 1.", { exact: true })).toBeVisible();
  await name.fill("Test Market Sign Revised");
  await save.click();
  await expect(page.getByText("Saved revision 2.", { exact: true })).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: /Test Market Sign Revised/ }).click();
  await expect(page.getByLabel("Asset ID")).toHaveValue(assetId);
  await page.getByLabel("Selected component").selectOption({ label: "Round post" });
  await expect(page.getByRole("combobox", { name: "Shape", exact: true })).toHaveValue("Cylinder");
  await page.getByLabel("Version history").selectOption("1");
  await expect(name).toHaveValue("Test Market Sign");
  await page.getByRole("button", { name: "Restore as revision" }).click();
  await expect(page.getByText("Restored v1 as v3.", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Asset ID")).toHaveValue(assetId);
  await expect(page.getByRole("button", { name: /Test Market Sign/ })).toContainText("v3");
});

test("inspects the stall's LOD, collision and textures and previews the barrier animation", async ({ page }, info) => {
  await page.goto("/#assets");
  await expect(page.getByTestId("asset-triangles")).toHaveText("1,040");
  const canvas = page.getByLabel("3D asset preview");
  expect(await canvas.evaluate((element: HTMLCanvasElement) => element.getContext("webgl2") !== null)).toBe(true);
  await page.screenshot({ path: info.outputPath("asset-library.png"), fullPage: true });
  await page.getByRole("combobox", { name: "LOD", exact: true }).selectOption("Reduced");
  await expect(page.getByTestId("asset-triangles")).toHaveText("120");
  await page.getByLabel("Wireframe", { exact: true }).check();
  await page.getByLabel("Collision", { exact: true }).check();
  await page.getByText("Mesh hierarchy", { exact: true }).click();
  await expect(page.getByText("Timber counter mesh", { exact: true })).toBeVisible();
  await page.getByText("Texture details", { exact: true }).click();
  await expect(page.getByText(/Wood · 32 × 32 px/)).toBeVisible();
  await page.getByRole("button", { name: /Kala Works Swing Barrier/ }).click();
  const animation = page.getByRole("combobox", { name: "Animation", exact: true });
  await animation.selectOption({ label: "Swing test (2.30 s)" });
  await expect(animation.locator("option:checked")).toHaveText("Swing test (2.30 s)");
  await page.getByRole("button", { name: /Kala State Lion/ }).click();
  await expect(page.getByText("0 0 64 64", { exact: true })).toBeVisible();
});

test("round-trips a blueprint and a textured GLB and keeps the imported model after reload", async ({ page }, info) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith("http://127.0.0.1:") && !request.url().startsWith("blob:"))
      requests.push(request.url());
  });
  await page.goto("/#assets");
  const file = page.getByTestId("asset-import");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export blueprint" }).click();
  const blueprintPath = info.outputPath("stall.bbasset.json");
  await (await download).saveAs(blueprintPath);
  await file.setInputFiles(blueprintPath);
  await expect(page.getByText("Blueprint staged as a new draft revision.")).toBeVisible();
  await expect(page.getByLabel("Asset ID")).toHaveValue("BLD-KALAGOS-STALL-001");
  await page.getByRole("button", { name: "Save revision" }).click();
  await expect(page.getByText("Saved revision 2.")).toBeVisible();

  const modelDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export GLB", exact: true }).click();
  const modelPath = info.outputPath("round-trip-stall.glb");
  await (await modelDownload).saveAs(modelPath);
  await file.setInputFiles(modelPath);
  await expect(page.getByRole("heading", { name: "round-trip-stall" })).toBeVisible();
  await expect(page.getByTestId("asset-triangles")).toHaveText("1,040");
  await page.getByText("Texture details", { exact: true }).click();
  await expect(page.getByText(/Wood · 32 × 32 px/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Save revision" })).toBeDisabled();
  await page.getByLabel("License", { exact: true }).fill("Original project asset");
  await page.getByRole("button", { name: "Save revision" }).click();
  await expect(page.getByText("Saved revision 1.")).toBeVisible();
  const importedId = await page.getByLabel("Asset ID").inputValue();
  await page.reload();
  await page.getByRole("button", { name: /round-trip-stall/ }).click();
  await expect(page.getByLabel("Asset ID")).toHaveValue(importedId);
  await expect(page.getByTestId("asset-triangles")).toHaveText("1,040");
  expect(requests).toEqual([]);
});

test("inspects an imported skeleton and flags an external GLB reference", async ({ page }) => {
  await page.goto("/#assets");
  await expect(page.getByLabel("Asset ID")).toBeVisible();
  const file = page.getByTestId("asset-import");
  await file.setInputFiles({
    name: "rig-fixture.glb",
    mimeType: "model/gltf-binary",
    buffer: Buffer.from(riggedTriangle()),
  });
  await expect(page.getByRole("heading", { name: "rig-fixture" })).toBeVisible();
  await expect(page.getByTestId("asset-triangles")).toHaveText("1");
  await page.getByLabel("Skeleton", { exact: true }).check();
  const skeletonSummary = page.getByText("Skeleton · 2 bones", { exact: true });
  await skeletonSummary.click();
  await expect(
    page.locator("details").filter({ has: skeletonSummary }).getByText("Tip", { exact: true }),
  ).toBeVisible();
  await page.getByRole("combobox", { name: "Animation", exact: true }).selectOption({ label: "Tip swing (1.00 s)" });
  await file.setInputFiles({
    name: "external-reference.glb",
    mimeType: "model/gltf-binary",
    buffer: Buffer.from(
      glb({ asset: { version: "2.0" }, scenes: [{}], buffers: [{ byteLength: 0, uri: "outside.bin" }] }),
    ),
  });
  await expect(page.getByRole("alert")).toContainText("GLB buffers must be embedded.");
  await expect(page.getByRole("heading", { name: "rig-fixture" })).toBeVisible();
});

test("inspects the playable characters and round-trips the articulated GLB", async ({ page }, info) => {
  await page.goto("/#assets");
  await page.getByRole("searchbox", { name: "Find assets" }).fill("Character");
  await page.getByRole("button", { name: /Charles/ }).click();
  await expect(page.getByLabel("Asset ID")).toHaveValue("CHR-CHARLES-001");
  const skeleton = page.locator("summary").filter({ hasText: /52 bones/ });
  await expect(skeleton).toBeVisible();
  await page.getByRole("button", { name: "Frame face" }).click();
  const outfit = page.getByRole("combobox", { name: "Outfit", exact: true });
  await outfit.selectOption({ label: "Palm Print" });
  await page.getByLabel("Watch", { exact: true }).uncheck();
  await page.getByLabel("Watch", { exact: true }).check();
  await outfit.selectOption({ label: "Onyx & Bone" });
  await page.getByRole("button", { name: "Frame model" }).click();
  await page.getByLabel("Skeleton", { exact: true }).check();
  const animation = page.getByRole("combobox", { name: "Animation", exact: true });
  await animation.selectOption({ label: "Hand articulation (3.20 s)" });
  await expect(animation.locator("option:checked")).toHaveText("Hand articulation (3.20 s)");

  await page.getByRole("button", { name: /Reggie/ }).click();
  await expect(page.getByLabel("Asset ID")).toHaveValue("CHR-REGGIE-001");
  await expect(skeleton).toBeVisible();
  await expect(page.getByLabel("Headphones", { exact: true })).toBeChecked();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export GLB", exact: true }).click();
  const path = info.outputPath("reggie-character.glb");
  await (await download).saveAs(path);
  await page.getByTestId("asset-import").setInputFiles(path);
  await expect(page.getByRole("heading", { name: "reggie-character" })).toBeVisible();
  await expect(skeleton).toBeVisible();
  await animation.selectOption({ label: "Walk (0.78 s)" });
  await animation.selectOption({ label: "Talk (2.93 s)" });
  await animation.selectOption({ label: "Sit (1.67 s)" });
  await animation.selectOption({ label: "Carry (0.78 s)" });
});

test("opens the new registered residents at both ends of the ID range", async ({ page }) => {
  await page.goto("/#assets");
  for (const [name, id] of [
    ["Ifeoma Okorie", "101"],
    ["Ijeoma Chukwu", "150"],
  ] as const) {
    await page.getByRole("button", { name: new RegExp(name) }).click();
    await expect(page.getByLabel("Asset ID")).toHaveValue("CHR-KALAGUN-" + id);
    await expect
      .poll(async () => Number((await page.getByTestId("asset-triangles").innerText()).replaceAll(",", "")))
      .toBeGreaterThan(100);
  }
});
