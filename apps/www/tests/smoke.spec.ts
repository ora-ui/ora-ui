import { expect, test } from '@playwright/test';

test('clicking on "Components" in primary nav opens the first component page', async ({ page }) => {
  await page.goto('/playground');

  const primaryNav = page.getByRole('navigation', { name: 'Primary navigation' });
  await primaryNav.getByRole('link', { name: 'Components' }).click();

  await expect(page).toHaveURL(/\/components\/[a-z-]+$/);
});

test('clicking on "Playground" in primary nav navigates to the playground', async ({ page }) => {
  await page.goto('/components');

  const primaryNav = page.getByRole('navigation', { name: 'Primary navigation' });
  await primaryNav.getByRole('link', { name: 'Playground' }).click();

  await expect(page).toHaveURL('/playground');
});

test('a component docs page has no "Open in Playground" link', async ({ page }) => {
  await page.goto('/components/button');

  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open in Playground' })).toHaveCount(0);
});

test('the mobile navigation drawer links to the playground', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/components');

  await expect(async () => {
    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 2_000 });
  }).toPass();
  await page.getByRole('dialog').getByRole('link', { name: 'Playground' }).click();

  await expect(page).toHaveURL('/playground');
});
