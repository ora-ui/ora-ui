/*
 * One-shot codemod for ADR-0014: rewrites the old semantic colour roles and
 * the old 50 to 950 steps into twelve-step role scales. Rerunning it changes
 * nothing. Usage: node scripts/codemods/twelve-step.mjs [--dry]
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const wwwRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const THEMABLE = {
  'ui-subtle': 'a2',
  ui: 'a3',
  'interactive-subtle': 'a3',
  interactive: 'a4',
  'interactive-strong': 'a5',
  solid: '9',
  'solid-interactive': '10',
  'border-subtle': 'a6',
  border: 'a7',
  'border-strong': 'a8',
  ring: '8',
  primary: '12',
  secondary: '11',
  'on-solid': 'contrast',
};

const FIXED = {
  subtle: 'gray-2',
  overlay: 'panel',
  'surface-1': 'gray-a2',
  'surface-2': 'gray-a3',
  fill: 'gray-12',
  'on-fill': 'gray-1',
  hover: 'gray-a4',
  active: 'gray-a5',
  focus: 'gray-8',
  'focus-fill': 'gray-8',
  line: 'gray-a6',
  'line-subtle': 'gray-a6',
  'line-ui': 'gray-a7',
  separator: 'gray-a6',
  muted: 'gray-11',
  disabled: 'gray-a8',
};

const STEPS = {
  50: 2,
  100: 3,
  200: 4,
  300: 5,
  400: 6,
  500: 7,
  600: 8,
  700: 9,
  800: 10,
  900: 11,
  950: 12,
};

/*
 * Old data-theme sat on these components' roots, or on their popups. Parts
 * outside the themed element stayed gray, so they read gray scales now.
 */
const THEMED = {
  avatar: [],
  badge: [],
  button: [],
  checkbox: [],
  link: [],
  switch: [],
  toggle: [],
  select: ['Select', 'SelectValue', 'SelectTrigger', 'SelectIcon'],
  combobox: [
    'comboboxInputGroupVariants',
    'ComboboxInputGroup',
    'ComboboxInput',
    'ComboboxTrigger',
    'ComboboxIcon',
    'ComboboxClear',
    'ComboboxValue',
    'ComboboxChips',
    'ComboboxChip',
    'ComboboxChipRemove',
  ],
  autocomplete: [
    'autocompleteInputGroupVariants',
    'AutocompleteInputGroup',
    'AutocompleteInput',
    'AutocompleteTrigger',
    'AutocompleteIcon',
    'AutocompleteClear',
    'AutocompleteValue',
  ],
  'dropdown-menu': ['DropdownMenuTrigger'],
  'context-menu': ['ContextMenuTrigger'],
  menubar: ['Menubar'],
};

const THEMED_ARCHETYPES = ['action', 'group', 'list-popup', 'selection-control', 'status-display'];

function themedChunks(file) {
  if (file.startsWith('registry/ui/')) return THEMED[path.basename(file, '.tsx')];
  const archetype = file.match(/^templates\/archetypes\/([\w-]+)\/component\.tsx\.hbs$/)?.[1];
  return THEMED_ARCHETYPES.includes(archetype) ? [] : undefined;
}

const ROLE = (role, scale) =>
  role in THEMABLE
    ? `${scale}-${THEMABLE[role]}`
    : role === 'ui-label'
      ? scale === 'accent'
        ? 'accent-11'
        : 'gray-12'
      : FIXED[role];

const roleNames = [...Object.keys(THEMABLE), ...Object.keys(FIXED), 'ui-label']
  .sort((a, b) => b.length - a.length)
  .join('|');
const UTILITY = String.raw`bg|text|border(?:-[trblxyse])?|ring|outline|decoration|fill|stroke|divide|placeholder|caret|from|to|via|shadow|inset-ring`;
const roleClass = new RegExp(
  String.raw`(?<![\w-])(${UTILITY})-(${roleNames})(?=/\d+(?![\w-])|(?![\w/-]))`,
  'g'
);
const roleVar = new RegExp(String.raw`var\(--(${roleNames})\)`, 'g');
const stepClass = new RegExp(
  String.raw`(?<![\w-])(${UTILITY})-(gray|accent|success|warning|destructive)-(a?)(${Object.keys(STEPS).join('|')})(?![\w-])`,
  'g'
);

function rewrite(source, scale) {
  return source
    .replace(roleClass, (_, utility, role) => `${utility}-${ROLE(role, scale)}`)
    .replace(roleVar, (_, role) => `var(--${ROLE(role, scale)})`)
    .replace(
      stepClass,
      (_, utility, hue, alpha, step) => `${utility}-${hue}-${alpha}${STEPS[step]}`
    );
}

function rewriteThemed(source, grayChunks) {
  const starts = [...source.matchAll(/^(?:export )?(?:function|const) ([\w{}]+)/gm)];
  let out = source.slice(0, starts[0]?.index ?? source.length);
  starts.forEach((m, i) => {
    const chunk = source.slice(m.index, starts[i + 1]?.index ?? source.length);
    out += rewrite(chunk, grayChunks.includes(m[1]) ? 'gray' : 'accent');
  });
  return out;
}

const files = execSync("git ls-files '*.ts' '*.tsx' '*.mdx' '*.hbs'", {
  cwd: wwwRoot,
  encoding: 'utf-8',
})
  .trim()
  .split('\n')
  .filter((f) => !f.includes('.generated.') && !f.startsWith('scripts/'));

let changed = 0;
for (const file of files) {
  const abs = path.join(wwwRoot, file);
  const source = fs.readFileSync(abs, 'utf-8');
  const themed = themedChunks(file);
  const next = themed ? rewriteThemed(source, themed) : rewrite(source, 'gray');
  if (next === source) continue;
  changed++;
  if (!process.argv.includes('--dry')) fs.writeFileSync(abs, next);
}
console.log(
  `twelve-step: ${changed} files ${process.argv.includes('--dry') ? 'would change' : 'changed'}`
);
