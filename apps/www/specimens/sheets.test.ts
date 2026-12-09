import { expect, test } from 'vitest';
import type { PreviewEntry } from '@/docs/previews/registry.generated';
import { toSheets } from './sheets';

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
