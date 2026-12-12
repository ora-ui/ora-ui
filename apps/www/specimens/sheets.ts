import type { ComponentType } from 'react';
import type { PreviewEntry } from '@/docs/previews/registry.generated';

interface Specimen {
  name: string;
  label: string;
  Component: ComponentType;
}

export interface Section {
  slug: string;
  title: string;
  source: string;
  specimens: Specimen[];
  contrast: boolean;
}

export interface ComponentSheet {
  name: string;
  title: string;
  sections: Section[];
}

function sentenceCase(kebab: string): string {
  const words = kebab.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const LEADING_SECTIONS = ['default', 'variants'];

function leadRank(suffix: string): number {
  const rank = LEADING_SECTIONS.indexOf(suffix);
  return rank === -1 ? LEADING_SECTIONS.length : rank;
}

function suffixOf(entry: PreviewEntry): string {
  return entry.slug.slice(entry.component.length + 1);
}

export type SelectOption = string | { label: string; value: string };

function normalizeOption(opt: SelectOption): { label: string; value: string } {
  return typeof opt === 'string' ? { label: sentenceCase(opt), value: opt } : opt;
}

export function toSection(entry: PreviewEntry, select?: SelectOption[]): Section {
  const exports = select
    ? select.map(normalizeOption).flatMap(({ value, label }) => {
        const found = entry.exports.find((e) => e.value === value);
        return found ? [{ ...found, label }] : [];
      })
    : entry.exports;

  return {
    slug: entry.slug,
    title: sentenceCase(suffixOf(entry)),
    source: entry.source,
    contrast: suffixOf(entry) === 'theme',
    specimens: exports.map((e) => ({ name: e.name, label: e.label, Component: e.component })),
  };
}

/* Hero files are docs-page openers that repeat another section's content. */
export function toSheets(registry: Record<string, PreviewEntry>): ComponentSheet[] {
  const groups = new Map<string, PreviewEntry[]>();
  for (const entry of Object.values(registry)) {
    if (suffixOf(entry) === 'hero') continue;
    groups.set(entry.component, [...(groups.get(entry.component) ?? []), entry]);
  }

  return [...groups].map(([name, entries]) => ({
    name,
    title: sentenceCase(name),
    sections: entries
      .toSorted((a, b) => leadRank(suffixOf(a)) - leadRank(suffixOf(b)))
      .map((entry) => toSection(entry)),
  }));
}

export interface Category {
  title: string;
  sheets: ComponentSheet[];
}

const LAYOUT = new Set(['box', 'center', 'flex', 'grid']);

const TYPOGRAPHY = [
  {
    name: 'heading',
    title: 'Heading',
    sections: [
      ['h1', 'Heading 1'],
      ['h2', 'Heading 2'],
      ['h3', 'Heading 3'],
      ['h4', 'Heading 4'],
    ],
  },
  {
    name: 'text',
    title: 'Text',
    sections: [
      ['p', 'Paragraph'],
      ['lead', 'Lead'],
      ['large', 'Large'],
      ['small', 'Small'],
      ['muted', 'Muted'],
    ],
  },
  { name: 'blockquote', title: 'Blockquote', sections: [['blockquote', 'Blockquote']] },
  { name: 'list', title: 'List', sections: [['list', 'List']] },
  { name: 'inline-code', title: 'Inline code', sections: [['inline-code', 'Inline code']] },
];

export function toCatalogue(registry: Record<string, PreviewEntry>): Category[] {
  const sheets = toSheets(registry);
  const typography = new Map(
    sheets.find((s) => s.name === 'typography')?.sections.map((s) => [s.slug, s]) ?? []
  );

  return [
    { title: 'Layout', sheets: sheets.filter((s) => LAYOUT.has(s.name)) },
    {
      title: 'Typography',
      sheets: TYPOGRAPHY.map(({ name, title, sections }) => ({
        name,
        title,
        sections: sections.flatMap(([suffix, sectionTitle]) => {
          const section = typography.get(`typography-${suffix}`);
          return section ? [{ ...section, title: sectionTitle }] : [];
        }),
      })).filter((s) => s.sections.length > 0),
    },
    {
      title: 'Components',
      sheets: sheets.filter((s) => !LAYOUT.has(s.name) && s.name !== 'typography'),
    },
  ];
}
