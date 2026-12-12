import { expect, test } from 'vitest';
import type { PreviewEntry } from '@/docs/previews/registry.generated';
import { toSection } from './examples';

const Noop = () => null;

function entry(component: string, slug: string, labels: string[]): PreviewEntry {
  const exports = labels.map((label) => ({
    name: label,
    value: label.toLowerCase(),
    label,
    component: Noop,
    snippet: '',
  }));
  return { slug, component, defaultExport: exports[0], exports, source: `// ${slug}` };
}

const buttonVariants = entry('button', 'button-variants', ['Solid', 'Ghost']);

test('toSection without a select lists every export', () => {
  const section = toSection(buttonVariants);
  expect(section.variants.map((s) => s.label)).toEqual(['Solid', 'Ghost']);
});

test('toSection applies a select in the order given', () => {
  const section = toSection(buttonVariants, ['ghost', 'solid']);
  expect(section.variants.map((s) => s.name)).toEqual(['Ghost', 'Solid']);
});

test('toSection relabels a selected export and skips an unknown one', () => {
  const section = toSection(buttonVariants, [{ value: 'solid', label: 'Primary' }, 'missing']);
  expect(section.variants.map((s) => s.label)).toEqual(['Primary']);
});

test('toSection labels a bare select string in sentence case', () => {
  const entryWithHyphen = entry('button', 'button-sizes', ['Extra small']);
  entryWithHyphen.exports[0].value = 'extra-small';
  expect(toSection(entryWithHyphen, ['extra-small']).variants[0].label).toBe('Extra small');
});

test('toSection captions variants only for components with no place for the label', () => {
  expect(toSection(entry('switch', 'switch-theme', ['Gray', 'Accent'])).captioned).toBe(true);
  expect(toSection(buttonVariants).captioned).toBe(false);
  expect(toSection(entry('switch', 'switch-hero', ['Default'])).captioned).toBe(false);
});
