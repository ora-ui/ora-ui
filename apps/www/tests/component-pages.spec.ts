import { expect, test, type Locator, type Page } from '@playwright/test';

function example(page: Page, heading: string): Locator {
  return page
    .getByRole('heading', { level: 3, name: heading, exact: true })
    .locator('xpath=following-sibling::*[.//*[@data-example]][1]');
}

test('a component page opens with title, description, then the showcase preview', async ({
  page,
}) => {
  await page.goto('/docs/components/button');

  const title = page.getByRole('heading', { level: 1, name: 'Button' });
  const description = page.getByText('Triggers an action or event');
  const hero = page.locator('[data-example="button-hero"]');
  const installation = page.getByRole('heading', { name: 'Installation', exact: true });

  const [t, d, h, i] = await Promise.all(
    [title, description, hero, installation].map(async (l) => (await l.boundingBox())!.y)
  );
  expect(t).toBeLessThan(d);
  expect(d).toBeLessThan(h);
  expect(h).toBeLessThan(i);
});

test('Button Variants shows five captioned variants with code hidden until opened', async ({
  page,
}) => {
  await page.goto('/docs/components/button');

  const variants = example(page, 'Variants');
  const captions = variants.locator('figcaption');
  await expect(captions).toHaveText(['Solid', 'Outline', 'Surface', 'Soft', 'Ghost']);
  await expect(variants.getByRole('button', { name: 'Sign up' })).toHaveCount(5);

  await expect(variants.locator('pre.shiki')).toBeHidden();
  await variants.getByRole('button', { name: 'Show code' }).click();
  await expect(variants.locator('pre.shiki')).toBeVisible();
  await expect(variants.locator('pre.shiki')).toContainText('ButtonSolid');
});

test('Button Theme shows the high-contrast row', async ({ page }) => {
  await page.goto('/docs/components/button');

  const theme = example(page, 'Theme');
  await expect(theme.locator('figcaption')).toHaveCount(6);
  const contrast = theme.locator('[data-contrast="high"]');
  await expect(contrast).toContainText('High contrast');
  await expect(contrast.locator('figcaption')).toHaveText(['Gray', 'Accent', 'Destructive']);

  await expect(example(page, 'Variants').getByText('High contrast')).toHaveCount(0);
});

test('Installation tabs switch and the copy button copies the command', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/docs/components/button');

  await page.getByRole('tab', { name: 'Manual' }).click();
  await expect(page.getByText('Copy the component')).toBeVisible();
  await page.getByRole('tab', { name: 'CLI' }).click();

  await page.getByRole('tab', { name: 'npm', exact: true }).click();
  await page.getByRole('button', { name: 'Copy', exact: true }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'npx shadcn@latest add button'
  );
});

test('an example heading has no divider under it', async ({ page }) => {
  await page.goto('/docs/components/button');

  const headings = page.locator('h3');
  const count = await headings.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const width = await headings
      .nth(i)
      .evaluate((el) => parseFloat(getComputedStyle(el).borderBottomWidth));
    expect(width).toBe(0);
  }
});

for (const name of ['button', 'dialog', 'grid']) {
  test(`the ${name} page scrolls as one page, with no inner scroll area`, async ({ page }) => {
    await page.goto(`/docs/components/${name}`);
    await page.getByRole('button', { name: 'Show code' }).first().click();

    const nested = await page.evaluate(() =>
      [...document.querySelectorAll('body *')]
        .filter((el) => !el.closest('nav[class*="sticky"]'))
        .filter((el) => {
          const { overflowY } = getComputedStyle(el);
          return (
            (overflowY === 'auto' || overflowY === 'scroll') &&
            el.scrollHeight > el.clientHeight + 1
          );
        })
        .map((el) => el.tagName)
    );
    expect(nested).toEqual([]);
  });
}
