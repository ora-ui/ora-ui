import { expect, test } from '@playwright/test';

const sidebar = (page: import('@playwright/test').Page) =>
  page.getByRole('navigation').filter({ hasText: 'Layout' });

test('/components/button renders the Button page', async ({ page }) => {
  const response = await page.goto('/components/button');

  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1, name: 'Button' })).toBeVisible();
});

test('every sidebar link opens a /components/<name> page', async ({ page, request }) => {
  test.setTimeout(240_000);
  await page.goto('/components/button');

  const hrefs = await sidebar(page)
    .getByRole('link')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  expect(hrefs.length).toBeGreaterThan(20);
  for (const href of hrefs) {
    expect(href).toMatch(/^\/components\/[a-z-]+$/);
    expect((await request.get(href!)).status(), href!).toBe(200);
  }
});

test('the sidebar shows Layout, Typography and Components and marks the current page', async ({
  page,
}) => {
  await page.goto('/components/button');
  const nav = sidebar(page);

  for (const heading of ['Layout', 'Typography', 'Components']) {
    await expect(
      nav.locator('[data-slot="sidebar-group-label"]').filter({ hasText: heading })
    ).toHaveText(heading);
  }
  await expect(nav.locator('[aria-current="page"]')).toHaveText('Button');
  await expect(nav.getByRole('link', { name: 'Flex', exact: true })).not.toHaveAttribute(
    'aria-current',
    'page'
  );
});

test('/components redirects to the first sidebar page', async ({ page }) => {
  await page.goto('/components/button');
  const first = await sidebar(page).getByRole('link').first().getAttribute('href');

  await page.goto('/components');

  await expect(page).toHaveURL(first!);
});

test('/docs/components/dialog redirects to /components/dialog', async ({ page }) => {
  await page.goto('/docs/components/dialog');

  await expect(page).toHaveURL('/components/dialog');
});

for (const old of ['/docs', '/specimens']) {
  test(`${old} redirects to the first component page`, async ({ page }) => {
    await page.goto(old);

    await expect(page).toHaveURL(/\/components\/[a-z-]+$/);
  });
}

test('the header shows Components and no Documentation link', async ({ page }) => {
  await page.goto('/components/button');

  const primaryNav = page.getByRole('navigation', { name: 'Primary navigation' });
  await expect(primaryNav.getByRole('link', { name: 'Components' })).toHaveAttribute(
    'href',
    '/components'
  );
  await expect(primaryNav.getByRole('link', { name: 'Documentation' })).toHaveCount(0);
});

test('the mobile drawer shows Components and no Documentation link', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/components/button');

  await expect(async () => {
    await page.getByRole('button', { name: 'Open navigation menu' }).click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 2_000 });
  }).toPass();
  const drawer = page.getByRole('dialog');

  await expect(drawer.getByRole('link', { name: 'Components', exact: true })).toHaveAttribute(
    'href',
    '/components'
  );
  await expect(drawer.getByRole('link', { name: 'Documentation' })).toHaveCount(0);
});

// The header search is hidden until its trigger and dialog are restyled.
test.skip('searching "Button" from a component page opens /components/button', async ({ page }) => {
  await page.goto('/components/dialog');

  await page.getByRole('banner').getByRole('button', { name: 'Search' }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Button');
  const result = page.getByRole('dialog').locator('a[href="/components/button"]').first();
  await expect(result).toBeVisible();
  await result.click();

  await expect(page).toHaveURL('/components/button');
});
