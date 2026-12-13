import path from 'path';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';
import { affectedPreviews, buildGraph, changedBaselineIds } from './affected-previews';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const graph = buildGraph(repoRoot);

function some(changed: string[], baselineIds: string[] = []): string[] {
  const result = affectedPreviews(changed, graph, baselineIds);
  if (result.kind !== 'some') throw new Error(`expected some, got ${result.reason}`);
  return result.previews;
}

describe('affectedPreviews', () => {
  it.each([
    'apps/www/registry/theme/scales.css',
    'apps/www/app/preview/[slug]/[variant]/page.tsx',
    'pnpm-lock.yaml',
    '.github/workflows/playwright.yml',
    'apps/www/registry/ui/tooltip.tsx',
    'apps/www/header/components/mode-switcher.tsx',
    'apps/www/scripts/gen-registry.cli.ts',
    'apps/www/public/ora-ui_logo.png',
  ])('selects every preview when %s changes', (file) => {
    expect(affectedPreviews([file], graph).kind).toBe('all');
  });

  it('selects every preview that imports a changed component', () => {
    const previews = some(['apps/www/registry/ui/button.tsx']);
    expect(previews).toContain('button-theme');
    const importers = Object.entries(graph)
      .filter(
        ([file, deps]) =>
          file.includes('/docs/previews/') && deps.includes('apps/www/registry/ui/button.tsx')
      )
      .map(([file]) => path.basename(file, '.tsx'));
    expect(importers.length).toBeGreaterThan(1);
    for (const slug of importers) expect(previews).toContain(slug);
  });

  it('leaves out previews that do not import the component', () => {
    const previews = some(['apps/www/registry/ui/badge.tsx']);
    expect(previews).toContain('badge-theme');
    expect(previews).not.toContain('accordion-theme');
  });

  it('selects a changed preview file by its slug', () => {
    expect(some(['apps/www/docs/previews/badge/badge-theme.tsx'])).toEqual(['badge-theme']);
  });

  it('selects the previews whose baseline entry changed', () => {
    expect(some(['apps/www/tests/previews.a11y-baseline.json'], ['badge-hero/hero'])).toEqual([
      'badge-hero',
    ]);
  });

  it('selects nothing for a file no preview imports', () => {
    expect(some(['apps/www/docs/content/docs/index.mdx', 'README.md'])).toEqual([]);
  });
});

describe('changedBaselineIds', () => {
  it('lists added, removed and changed entries', () => {
    const before = JSON.stringify({ 'a/x': ['r1'], 'b/y': ['r1'], 'c/z': ['r1'] });
    const after = JSON.stringify({ 'a/x': ['r1'], 'b/y': ['r2'], 'd/w': ['r1'] });
    expect(changedBaselineIds(before, after)).toEqual(['b/y', 'c/z', 'd/w']);
  });
});
