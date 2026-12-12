import { expect, test } from 'vitest';
import type { PreviewEntry } from '@/docs/previews/registry.generated';
import { registry as realRegistry } from '@/docs/previews/registry.generated';
import { toCatalogue, toSection, toSheets } from './sheets';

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

const registry = {
  'button-icon-button': entry('button', 'button-icon-button', ['Icon Button']),
  'button-hero': entry('button', 'button-hero', ['Hero']),
  'button-variants': entry('button', 'button-variants', ['Solid', 'Ghost']),
  'button-with-icon': entry('button', 'button-with-icon', ['With Icon']),
  'button-group-default': entry('button-group', 'button-group-default', ['Default']),
};

test('groups sections under their component, default and variants first', () => {
  expect(toSheets(registry).map((s) => [s.title, s.sections.map((x) => x.title)])).toEqual([
    ['Button', ['Variants', 'Icon button', 'With icon']],
    ['Button group', ['Default']],
  ]);
});

test('lists each export of a section as a specimen', () => {
  const [button] = toSheets(registry);
  expect(button.sections[0].specimens.map((s) => s.label)).toEqual(['Solid', 'Ghost']);
  expect(button.sections[0].source).toBe('// button-variants');
});

test('pairs only the theme section with a high-contrast copy', () => {
  const [button] = toSheets({
    ...registry,
    'button-theme': entry('button', 'button-theme', ['Gray', 'Accent']),
  });
  expect(button.sections.filter((s) => s.contrast).map((s) => s.title)).toEqual(['Theme']);
});

test('sorts sheets into layout, typography and components', () => {
  const catalogue = toCatalogue({
    ...registry,
    'flex-default': entry('flex', 'flex-default', ['Default']),
    'typography-h2': entry('typography', 'typography-h2', ['H2']),
    'typography-p': entry('typography', 'typography-p', ['P']),
  });
  expect(catalogue.map((c) => [c.title, c.sheets.map((s) => s.title)])).toEqual([
    ['Layout', ['Flex']],
    ['Typography', ['Heading', 'Text']],
    ['Components', ['Button', 'Button group']],
  ]);
  expect(catalogue[1].sheets[0].sections.map((s) => s.title)).toEqual(['Heading 2']);
});

test('places every typography preview in the catalogue', () => {
  const placed = toCatalogue(realRegistry)
    .flatMap((c) => c.sheets)
    .flatMap((s) => s.sections.map((x) => x.slug));
  const typography = Object.values(realRegistry)
    .filter((e) => e.component === 'typography' && !e.slug.endsWith('-hero'))
    .map((e) => e.slug);
  expect(placed).toEqual(expect.arrayContaining(typography));
});

test('toSection without a select lists every export', () => {
  const section = toSection(registry['button-variants']);
  expect(section.specimens.map((s) => s.label)).toEqual(['Solid', 'Ghost']);
});

test('toSection applies a select in the order given', () => {
  const section = toSection(registry['button-variants'], ['ghost', 'solid']);
  expect(section.specimens.map((s) => s.name)).toEqual(['Ghost', 'Solid']);
});

test('toSection relabels a selected export and skips an unknown one', () => {
  const section = toSection(registry['button-variants'], [
    { value: 'solid', label: 'Primary' },
    'missing',
  ]);
  expect(section.specimens.map((s) => s.label)).toEqual(['Primary']);
});

test('toSection labels a bare select string in sentence case', () => {
  const entryWithHyphen = entry('button', 'button-sizes', ['Extra small']);
  entryWithHyphen.exports[0].value = 'extra-small';
  expect(toSection(entryWithHyphen, ['extra-small']).specimens[0].label).toBe('Extra small');
});

test('toSection marks only a theme entry for the high-contrast row', () => {
  expect(toSection(entry('button', 'button-theme', ['Gray'])).contrast).toBe(true);
  expect(toSection(registry['button-variants']).contrast).toBe(false);
});
