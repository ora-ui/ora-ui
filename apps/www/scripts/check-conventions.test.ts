import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkConventions, formatFixed, formatViolation, violationKey } from './check-conventions';

let root: string;

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-conventions-'));
  for (const dir of ['registry/ui', 'docs/content/components', 'playground/entries', 'public/r']) {
    fs.mkdirSync(path.join(root, dir), { recursive: true });
  }
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

function write(rel: string, contents = '') {
  fs.writeFileSync(path.join(root, rel), contents);
}

function component(slug: string, source: string) {
  write(`registry/ui/${slug}.tsx`, source);
  write(`docs/content/components/${slug}.mdx`);
  write(`playground/entries/${slug}.tsx`);
  write(`public/r/${slug}.json`, '{}');
}

const conforming = `
function Chip(props: React.ComponentProps<'span'>) {
  return <span data-slot="chip" {...props} />;
}
function ChipProvider({ children }: { children: React.ReactNode }) {
  return <ChipContext.Provider value={{}}>{children}</ChipContext.Provider>;
}
export { Chip, ChipProvider };
`;

const keys = (baseline: string[] = []) => checkConventions(root, baseline).added.map(violationKey);

describe('check-conventions', () => {
  it('passes a component that follows every rule', () => {
    component('chip', conforming);
    expect(checkConventions(root, [])).toMatchObject({ added: [], fixed: [] });
  });

  it('flags an exported part that renders without a data-slot', () => {
    component('chip', `export function ChipText() { return <span />; }`);
    expect(keys()).toEqual(['chip:data-slot:ChipText']);
  });

  it('flags a missing docs page, playground entry and install file', () => {
    write('registry/ui/chip.tsx', conforming);
    expect(keys()).toEqual(['chip:docs-page', 'chip:playground-entry', 'chip:install-file']);
  });

  it('names the component, the rule, the fix and the archetypes.md section', () => {
    write('registry/ui/chip.tsx', `export function ChipText() { return <span />; }`);
    const messages = checkConventions(root, []).added.map(formatViolation);
    expect(messages[0]).toBe(
      [
        'chip: ChipText renders without a data-slot [chip:data-slot:ChipText]',
        '  fix: set data-slot="chip" (root) or "chip-<part>" on the element ChipText renders',
        '  see: docs/patterns/archetypes.md#data-attributes',
      ].join('\n')
    );
    expect(messages[1]).toContain('apps/www/docs/content/components/chip.mdx');
    expect(messages[1]).toContain(
      'docs/patterns/archetypes.md#docs-page-playground-entry-and-install-file'
    );
  });

  const chip = (classes: string) =>
    `export function Chip() { return <span data-slot="chip" className={cn('${classes}')} />; }`;

  it('flags old role names, old 50 to 950 steps and old step variables', () => {
    component(
      'chip',
      chip(
        'bg-solid hover:text-primary border-border-subtle bg-neutral-a200 bg-(--destructive-500) bg-(--scale-green-9)'
      )
    );
    expect(keys()).toEqual([
      'chip:old-colour:bg-solid',
      'chip:old-colour:text-primary',
      'chip:old-colour:border-border-subtle',
      'chip:old-colour:bg-neutral-a200',
      'chip:old-colour:bg-(--destructive-500)',
      'chip:old-colour:bg-(--scale-green-9)',
    ]);
  });

  it('flags hue names', () => {
    component('chip', chip('bg-blue-500 text-red-11/80 bg-(--green-9)'));
    expect(keys()).toEqual([
      'chip:hue-name:bg-blue-500',
      'chip:hue-name:text-red-11',
      'chip:hue-name:bg-(--green-9)',
    ]);
  });

  it('flags roles that the scales config can rename', () => {
    component('chip', chip('bg-accent-9 text-success-11 border-warning-a7'));
    expect(keys()).toEqual([
      'chip:renamable-role:bg-accent-9',
      'chip:renamable-role:text-success-11',
      'chip:renamable-role:border-warning-a7',
    ]);
  });

  it('flags text in steps 2 to 5 and alpha step 1', () => {
    component('chip', chip('text-neutral-3 text-destructive-a5 text-theme-4 text-neutral-a1'));
    expect(keys()).toEqual([
      'chip:faint-text:text-neutral-3',
      'chip:faint-text:text-destructive-a5',
      'chip:faint-text:text-theme-4',
      'chip:faint-text:text-neutral-a1',
    ]);
  });

  it('allows role scale steps, step 1 text on a fill, and non-colour utilities', () => {
    component(
      'chip',
      chip(
        'bg-neutral-12 text-neutral-1 bg-destructive-9 text-destructive-contrast bg-theme-9 text-theme-contrast border-neutral-a7 bg-panel text-sm border-solid outline-hidden shadow-md'
      )
    );
    expect(keys()).toEqual([]);
  });

  it('lets a baselined violation through', () => {
    component('chip', `export function ChipText() { return <span />; }`);
    expect(checkConventions(root, ['chip:data-slot:ChipText'])).toMatchObject({
      added: [],
      fixed: [],
    });
  });

  it('reports a baselined violation that has been fixed, so the baseline only shrinks', () => {
    component('chip', conforming);
    const { fixed } = checkConventions(root, ['chip:data-slot:ChipText']);
    expect(fixed).toEqual(['chip:data-slot:ChipText']);
    expect(formatFixed(fixed[0])).toContain('Delete that entry');
  });
});

describe('the registry', () => {
  it('passes with the checked-in baseline', () => {
    expect(checkConventions(path.resolve(__dirname, '..'))).toMatchObject({
      added: [],
      fixed: [],
    });
  });
});
