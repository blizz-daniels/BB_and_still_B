import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 1280, height: 720 }, launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } });
test.describe.configure({ timeout: 110_000 });

test("overhears neighbors, recalls a conversation after reload and reschedules citizens", async ({ page }, info) => {
  const errors: string[] = [];
  const remote: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (new URL(request.url()).origin !== "http://127.0.0.1:4174") remote.push(request.url());
  });
  await page.goto("http://127.0.0.1:4174/#kalagos");
  const game = page.getByLabel("Market Quarter viewport");
  const talk = page.getByRole("button", { name: /Talk to Tomi Adebayo/ });
  const conversation = page.getByRole("dialog", { name: "Tomi Adebayo" });
  const clock = async () => Number(await game.getAttribute("data-district-minute"));
  await expect(talk).toBeVisible({ timeout: 24_000 });
  await expect(page.getByText(/Tomi: The delivery|Halima: That’s enough time|Tomi: Take this one/)).toBeVisible({ timeout: 23_000 });
  await page.screenshot({ path: info.outputPath("market-avenue-residents.png") });

  await game.focus();
  await page.keyboard.press("KeyT");
  await expect(conversation).toBeVisible();
  await expect(conversation).toContainText("You dey find somewhere");
  await conversation.getByRole("button", { name: "Simplified English" }).click();
  await expect(conversation).toContainText("Are you looking for somewhere");
  await conversation.getByRole("button", { name: "Offer to lend a hand" }).click();
  await expect(conversation).toContainText("I’ll remember who asked");
  await page.screenshot({ path: info.outputPath("tomi-dialogue.png") });
  await page.keyboard.press("Escape");
  await expect(conversation).toHaveCount(0);

  await page.reload();
  await expect(talk).toBeVisible({ timeout: 24_000 });
  await talk.click();
  await expect(conversation).toContainText("Charles, I remember you offered");
  await conversation.getByRole("button", { name: "End conversation" }).click();
  await expect(game).toBeFocused();
  await page.keyboard.press("KeyQ");
  await expect(page.getByLabel("Active protagonist")).toHaveText("Reggie");
  await game.focus();
  await page.keyboard.press("KeyT");
  await expect(conversation).toContainText("You dey find somewhere");
  await conversation.getByRole("button", { name: "End conversation" }).click();

  const before = await clock();
  const originalLevels = await game.getAttribute("data-citizen-levels");
  expect(JSON.parse(originalLevels ?? "{}").distant).toBeGreaterThan(0);
  const wait = page.getByRole("button", { name: "Wait an hour" });
  await wait.click();
  await expect.poll(clock).toBeGreaterThanOrEqual(before + 60);
  await wait.click();
  await expect.poll(clock).toBeGreaterThanOrEqual(before + 120);
  await expect(talk).toHaveCount(0);
  await expect(game).not.toHaveAttribute("data-citizen-levels", originalLevels!);
  expect(errors).toEqual([]);
  expect(remote).toEqual([]);
});
