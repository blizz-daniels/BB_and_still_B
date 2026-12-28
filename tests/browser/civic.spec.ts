import { test, expect } from '@playwright/test';
test.use({
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  viewport: { width: 844, height: 390 },
});
test('opens the sixth district and drives from Old Town to Civic Heights without enabling free roam', async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.goto('/');
  await page.locator('a[href="#west-island"]').click();
  const hotel = page.locator('canvas[data-meters]');
  await expect(hotel).toHaveAttribute('data-meters', '0.00', { timeout: 45000 });
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  const atlas = page.frameLocator('iframe[title="Kalos Capital atlas"]');
  await atlas.locator('[data-n="6"]').click();
  await expect(atlas.locator('[data-n="6"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(atlas.locator('[data-n="6"]')).toHaveText('Civic Heights');
  await atlas.locator('#back').click();
  await page.getByRole('button', { name: 'Civic Heights', exact: true }).click();
  const frame = page.frameLocator('iframe[title="Civic Heights chauffeur drive"]');
  // A missing iframe also satisfies toBeHidden. Establish the destination first.
  await expect(frame.locator('#world')).toBeAttached({ timeout: 60000 });
  await expect(frame.locator('#loading')).toBeHidden({ timeout: 60000 });
  await expect(frame.locator('#world')).toBeVisible();
  await expect(frame.locator('#brand')).toContainText('Civic Heights');
  await expect(frame.locator('#finish strong')).toContainText('Grand Assembly');
  await frame.locator('#stops button').nth(5).click();
  await expect(frame.locator('#place')).toHaveText('High Court', { timeout: 30000 });
  await frame.locator('#stops button').nth(15).click();
  await expect(frame.locator('#place')).toHaveText('Grand Assembly', { timeout: 30000 });
  await expect(frame.locator('#district')).toContainText('Assembly Avenue');
  await frame.locator('#mini').click();
  await expect(frame.locator('#mapview')).toBeVisible();
  await frame.locator('#exit').click();
  await expect(hotel).toHaveAttribute('data-meters', '0.00', { timeout: 45000 });
});
