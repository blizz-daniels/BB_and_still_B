import { test, expect } from '@playwright/test';
test.use({
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  viewport: { width: 844, height: 390 },
});
test('opens the seventh district and drives from Civic Heights to Financial District without enabling free roam', async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.goto('/');
  await page.locator('a[href="#west-island"]').click();
  const hotel = page.locator('canvas[data-meters]');
  await expect(hotel).toHaveAttribute('data-meters', '0.00', { timeout: 45000 });
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  const atlas = page.frameLocator('iframe[title="Kalos Capital atlas"]');
  await atlas.locator('#services').click();
  const services = page.frameLocator('iframe[title="Emergency services"]');
  await expect(services.locator('#list option')).toHaveCount(29);
  await services.locator('#filter').selectOption('watch');
  await expect(services.locator('h1')).toHaveText('Owu Vigilante HQ');
  await services.locator('#district').selectOption('9');
  await expect(services.locator('#list option')).toHaveCount(4);
  await services.locator('#back').click();
  await atlas.locator('[data-n="7"]').click();
  await expect(atlas.locator('[data-n="7"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(atlas.locator('[data-n="7"]')).toHaveText('Financial District');
  await atlas.locator('#back').click();
  await page.getByRole('button', { name: 'Financial District', exact: true }).click();
  const frame = page.frameLocator('iframe[title="Financial District chauffeur drive"]');
  await expect(frame.locator('#world')).toBeAttached({ timeout: 60000 });
  await expect(frame.locator('#loading')).toBeHidden({ timeout: 60000 });
  await expect(frame.locator('#world')).toBeVisible();
  await expect(frame.locator('#brand')).toContainText('Financial District');
  await expect(frame.locator('#finish strong')).toContainText('Mega Park');
  await frame.locator('#stops button').nth(4).click();
  await expect(frame.locator('#place')).toHaveText('Kalos Stock Exchange', { timeout: 30000 });
  await frame.locator('#stops button').nth(15).click();
  await expect(frame.locator('#place')).toHaveText('Mega Park', { timeout: 30000 });
  await expect(frame.locator('#district')).toContainText('Mega Park Approach');
  await frame.locator('#mini').click();
  await expect(frame.locator('#mapview')).toBeVisible();
  await frame.locator('#exit').click();
  await expect(hotel).toHaveAttribute('data-meters', '0.00', { timeout: 45000 });
});
