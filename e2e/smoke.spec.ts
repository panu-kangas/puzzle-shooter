import { expect, test } from '@playwright/test';

test('game boots on a landscape phone without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.goto('/');
  await expect(page.locator('#game canvas')).toBeVisible();
  await page.waitForFunction(() => window.__PUZZLE_SHOOTER__?.ready === true);
  await expect(page.locator('#rotate')).toBeHidden();

  expect(errors).toEqual([]);
});
