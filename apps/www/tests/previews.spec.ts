import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { parsePreviewsDir } from '../scripts/gen-registry';

/*
 * Axe runs in light only. registry/theme/contrast.test.ts checks token
 * contrast in every theme, but nothing here checks colours a component sets
 * with dark: variants or opacity modifiers in dark. A preview passes only when
 * its axe rule ids match its entry exactly, so a fix fails the run until the
 * entry is removed.
 */
const baselinePath = path.join(__dirname, 'previews.a11y-baseline.json');
const baseline: Record<string, string[]> = JSON.parse(fs.readFileSync(baselinePath, 'utf-8'));

const previews = parsePreviewsDir(path.join(__dirname, '../docs/previews')).flatMap((entry) =>
  entry.exports.map((e) => `${entry.slug}/${e.value}`)
);

/*
 * ORA_PREVIEWS is a comma list of preview file slugs to check (the pull request
 * workflow sets it from scripts/affected-previews.cli.ts). Unset checks all,
 * empty checks none.
 */
const only = process.env.ORA_PREVIEWS?.split(',').filter(Boolean);
const selected = only ? previews.filter((id) => only.includes(id.split('/')[0])) : previews;

/* An axe result does not change between runs, so a retry only repeats a failure. */
test.describe.configure({ retries: 0 });

test('every baseline entry names an existing preview', () => {
  const stale = Object.keys(baseline).filter((id) => !previews.includes(id));
  expect(stale, 'remove these entries from previews.a11y-baseline.json').toEqual([]);
});

for (const id of selected) {
  test(`preview ${id} renders without errors and meets its a11y baseline`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
    });

    /* Remote images load on some runs and not others, so axe always checks the fallback. */
    await page.route(
      (url) => url.hostname !== 'localhost',
      (route) => route.fulfill({ status: 200, body: '' })
    );
    await page.addInitScript(() => localStorage.setItem('theme', 'light'));
    const response = await page.goto(`/preview/${id}`);
    expect(response?.status(), `GET /preview/${id}`).toBe(200);
    await expect(page.locator('html')).toHaveClass(/\blight\b/);
    await expect(page.locator('[data-preview-root]')).toBeAttached();

    /* Heading structure belongs to the page a component sits in, not the component. */
    const { violations } = await new AxeBuilder({ page })
      .exclude('header')
      .disableRules(['heading-order', 'page-has-heading-one'])
      .analyze();
    const actual = violations.map((v) => v.id).sort();
    test.info().annotations.push({ type: 'axe', description: JSON.stringify(actual) });

    expect(errors, `errors while rendering ${id}`).toEqual([]);
    expect(
      actual,
      `axe violations for ${id} differ from previews.a11y-baseline.json:\n${violations
        .map((v) => `  ${v.id}: ${v.help} (${v.nodes.length} nodes)`)
        .join('\n')}`
    ).toEqual([...(baseline[id] ?? [])].sort());
  });
}
