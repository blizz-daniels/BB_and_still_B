import { test, expect } from '@playwright/test';
test.use({
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  viewport: { width: 844, height: 390 },
  hasTouch: true,
});
test('drives the forest expressway from The Estates to the Road 8 compound and returns to the hotel', async ({
  page,
}) => {
  test.setTimeout(210000);
  await page.goto('/');
  await page.locator('a[href="#west-island"]').click();
  const hotel = page.locator('canvas[data-meters]');
  await expect(hotel).toHaveAttribute('data-meters', '0.00', { timeout: 45000 });
  await page.getByRole('button', { name: 'Kalagun Expressway', exact: true }).click();
  const frame = page.frameLocator('iframe[title="Kalagun Expressway chauffeur drive"]');
  await expect(frame.locator('#world')).toBeAttached({ timeout: 45000 });
  await expect(frame.locator('#loading')).toBeHidden({ timeout: 60000 });
  await expect(frame.locator('#world')).toBeVisible();
  await expect(frame.locator('#stops button')).toHaveCount(20);
  await frame.locator('#skipCity').click({ timeout: 30000 });
  await expect(frame.locator('#place')).toHaveText('Eastern Ring', { timeout: 25000 });
  await frame.locator('#stops button').nth(13).click();
  await expect(frame.locator('#place')).toHaveText('River Bridge', { timeout: 25000 });
  await frame.locator('#stops button').last().click();
  await expect(frame.locator('#place')).toHaveText('12 Road 8', { timeout: 25000 });
  await expect(frame.locator('#finish strong')).toContainText('Charles & Reggie');
  await frame.locator('#exit').click();
  await expect(hotel).toHaveAttribute('data-meters', '0.00', { timeout: 45000 });
});
