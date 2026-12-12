import type { ComponentType } from 'react';
import type { PreviewEntry } from '@/docs/previews/registry.generated';

interface ExampleVariant {
  name: string;
  label: string;
  Component: ComponentType;
}

export interface Section {
  slug: string;
  title: string;
  source: string;
  variants: ExampleVariant[];
  contrast: boolean;
}

function sentenceCase(kebab: string): string {
  const words = kebab.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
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
    variants: exports.map((e) => ({ name: e.name, label: e.label, Component: e.component })),
  };
}
