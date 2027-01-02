import { expect, test } from '@playwright/test';
import { RADIUS_STORAGE_KEY } from '../playground/lib/radius';

const MARKER_RADIUS = { none: '0px', sm: '1px', md: '1.5px', lg: '3px', full: '4px' };

for (const [step, radius] of Object.entries(MARKER_RADIUS)) {
  test(`rail markers take a ${radius} radius at the ${step} radius step`, async ({ page }) => {
    await page.addInitScript(
      ([key, value]) => localStorage.setItem(key, value),
      [RADIUS_STORAGE_KEY, step]
    );
    await page.goto('/playground/button');

    const markers = page.locator('[data-slot="rail-marker"]');
    await expect(markers).toHaveCount(3);
    for (const marker of await markers.all()) {
      await expect(marker).toHaveCSS('border-top-left-radius', radius);
    }
  });
}

for (const path of ['/components/box', '/playground/button']) {
  test(`the sidebar rail sits on the sidebar edge on ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(path);

    const nav = await page
      .locator('nav', { has: page.getByRole('link', { name: 'Accordion' }) })
      .boundingBox();
    const rails = await page
      .locator('[data-slot="rail"]')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().x));

    expect(nav).not.toBeNull();
    expect(rails).toContain(nav!.x + nav!.width);
  });
}
