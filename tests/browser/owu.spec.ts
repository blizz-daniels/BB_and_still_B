import { test, expect } from '@playwright/test';
test.use({
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  viewport: { width: 844, height: 390 },
});
test('opens the fifth district and drives from Portside to Owunara without enabling free roam', async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.goto('/');
  await page.locator('a[href="#west-island"]').click();
  const hotel = page.locator('canvas[data-meters]');
  await expect(hotel).toHaveAttribute('data-meters', '0.00', { timeout: 45000 });
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  const atlas = page.frameLocator('iframe[title="Kalos Capital atlas"]');
  await atlas.locator('[data-n="5"]').click();
  await expect(atlas.locator('[data-n="5"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(atlas.locator('[data-n="5"]')).toHaveText('Owunara');
  await atlas.locator('#back').click();
  await page.getByRole('button', { name: 'Owunara', exact: true }).click();
  const frame = page.frameLocator('iframe[title="Owunara chauffeur drive"]');
  await expect(frame.locator('#world')).toBeAttached({ timeout: 60000 });
  await expect(frame.locator('#loading')).toBeHidden({ timeout: 60000 });
  await expect(frame.locator('#world')).toBeVisible();
  await expect(frame.locator('#brand')).toContainText('Owunara');
  await expect(frame.locator('#finish strong')).toContainText('The Cradle of Kalos');
  await frame.locator('#stops button').nth(1).click();
  await expect(frame.locator('#place')).toHaveText('Owunara Gateway', { timeout: 15000 });
  await frame.locator('#stops button').nth(6).click();
  await expect(frame.locator('#place')).toHaveText('Old Owu', { timeout: 15000 });
  await expect(frame.locator('#district')).toContainText('Sandy lane');
  await frame.locator('#mini').click();
  await expect(frame.locator('#mapview')).toBeVisible();
  await frame.locator('#exit').click();
  await expect(hotel).toHaveAttribute('data-meters', '0.00', { timeout: 45000 });
});
