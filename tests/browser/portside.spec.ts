import { test, expect } from '@playwright/test';

test.use({
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  viewport: { width: 844, height: 390 },
});
test('opens the port sheet and the independent waterfront ride, then returns to the hotel', async ({
  page,
}) => {
  test.setTimeout(180000);
  await page.goto('/');
  await page.locator('a[href="#west-island"]').click();
  await expect(page.locator('canvas[data-meters]')).toHaveAttribute('data-meters', '0.00', {
    timeout: 45000,
  });
  await page.getByRole('button', { name: 'Map', exact: true }).click();
  const atlas = page.frameLocator('iframe[title="Kalos Capital atlas"]');
  await atlas.locator('[data-n="4"]').click();
  await expect(atlas.locator('#mag')).toHaveText('2.7×');
  await atlas.locator('[data-n="0"]').click();
  await expect(atlas.locator('#mag')).toHaveText('1×');
  await atlas.locator('#port-sheet').click();
  await page.getByRole('button', { name: 'All districts' }).click();
  await page.getByRole('button', { name: '‹ Atlas' }).click();
  await atlas.locator('#back').click();
  await page.getByRole('button', { name: 'Portside', exact: true }).click();
  const drive = page.frameLocator('iframe[title="Portside chauffeur drive"]');
  await expect(drive.locator('#world')).toBeAttached({ timeout: 45000 });
  await expect(drive.locator('#loading')).toBeHidden({ timeout: 45000 });
  await expect(drive.locator('#world')).toBeVisible();
  await drive.locator('#stops button').nth(5).click();
  await expect(drive.locator('#place')).toHaveText('Container Quay', { timeout: 20000 });
  await drive.locator('#play').click();
  await drive.locator('#camera').selectOption('route');
  await expect(drive.locator('#mapview')).toBeVisible();
  await drive.locator('#exit').click();
  await expect(page.locator('canvas[data-meters]')).toHaveAttribute('data-meters', '0.00', {
    timeout: 45000,
  });
});
